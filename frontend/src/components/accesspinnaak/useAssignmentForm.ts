import { useMemo, useState } from "react";
import { toast } from "sonner";
import { useAppDispatch } from "@/hooks/useRedux";
import {
  fetchDepartmentRoles,
  fetchSubDepartmentRoles,
} from "@/redux/features/department/departmentSlice";
import { fetchRegionsByCountryId } from "@/redux/features/Region/regionSlice";
import {
  createAccessControlThunk,
  updateAccessControlThunk,
} from "@/redux/features/Accesscontrol/accesscontrolSlice";
import type { EmployeeAssignmentForm } from "@/redux/features/Accesscontrol/accesscontrolApi";
import type { EmployeeAssignmentEntry, SelectOption } from "./types";
import {
  allowsDuplicateCity,
  getLocationVisibility,
} from "./roleLocationRules";
import {
  fetchCitiesForZones,
  fetchZonesForRegions,
  unwrapList,
} from "./locationApi";
import {
  resolveManagerLocationAccess,
  type ManagerLocationResult,
} from "./managerLocationAccess";

export const defaultForm: EmployeeAssignmentForm = {
  employee_id: null,
  department_id: null,
  subDepartment_id: null,
  role_id: null,
  region_ids: [],
  zone_ids: [],
  city_ids: [],
  manager_id: null,
  manager_name: "",
  country_id: null,
};

type Params = {
  employees: any[];
  countries: any[];
  accessControlList: any[];
};

type LoadArgs = {
  departmentId: number;
  subDepartmentId: number;
  roleId: number;
  managerId: number | null;
  countryId: number | null;
  hasManager: boolean;
  prefilled?: { regionIds?: number[]; zoneIds?: number[] };
};

export function useAssignmentForm({
  employees,
  countries,
  accessControlList,
}: Params) {
  const dispatch = useAppDispatch();

  const [openFormDialog, setOpenFormDialog] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  const [form, setForm] = useState<EmployeeAssignmentForm>(defaultForm);
  const [showCountryDropdown, setShowCountryDropdown] = useState(false);

  const [subDepartments, setSubDepartments] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [regions, setRegions] = useState<any[]>([]);
  const [zones, setZones] = useState<any[]>([]);
  const [cities, setCities] = useState<any[]>([]);

  const [currentSubDeptName, setCurrentSubDeptName] = useState("");
  const [currentRoleName, setCurrentRoleName] = useState("");

  // ---------- Derived ----------
  const countryOptions: SelectOption[] = useMemo(() => {
    if (countries.length > 0) {
      return countries.map((c: any) => ({
        id: c.id,
        name: c.country_name || c.name,
      }));
    }
    const map = new Map<number, string>();
    employees.forEach((emp: any) => {
      const cid = Number(emp.country_id ?? emp.countryId ?? 0);
      if (cid) map.set(cid, cid === 1 ? "India" : `Country ${cid}`);
    });
    if (!map.has(1)) map.set(1, "India");
    return Array.from(map, ([id, name]) => ({ id, name }));
  }, [countries, employees]);

  const locationVisibility = useMemo(
    () => getLocationVisibility(currentSubDeptName, currentRoleName),
    [currentSubDeptName, currentRoleName],
  );

  // Same sub-department + role ko pehle se assign ho chuke ids disable honge
  const alreadyAssignedIds = useMemo(() => {
    const regionIds = new Set<number>();
    const zoneIds = new Set<number>();
    const cityIds = new Set<number>();

    if (!form.subDepartment_id || !form.role_id) {
      return { regionIds, zoneIds, cityIds };
    }
    if (allowsDuplicateCity(currentRoleName)) {
      return { regionIds, zoneIds, cityIds };
    }

    accessControlList.forEach((item: any) => {
      if (editId !== null && item.id === editId) return;

      const sameSubDept =
        Number(item.subdepartment_id || item.subDepartment_id) ===
        Number(form.subDepartment_id);
      const sameRole = Number(item.role_id) === Number(form.role_id);

      if (sameSubDept && sameRole) {
        (item.region_ids || []).forEach((id: number) => regionIds.add(id));
        (item.zone_ids || []).forEach((id: number) => zoneIds.add(id));
        (item.city_ids || []).forEach((id: number) => cityIds.add(id));
      }
    });

    return { regionIds, zoneIds, cityIds };
  }, [
    accessControlList,
    editId,
    form.subDepartment_id,
    form.role_id,
    currentRoleName,
  ]);

  const errors = useMemo(() => {
    const obj: Record<string, boolean> = {};
    if (!form.employee_id) obj.employee_id = true;
    if (!form.department_id) obj.department_id = true;
    if (!form.subDepartment_id) obj.subDepartment_id = true;
    if (!form.role_id) obj.role_id = true;
    if (locationVisibility.showRegion && form.region_ids.length === 0)
      obj.region_ids = true;
    if (locationVisibility.showZone && form.zone_ids.length === 0)
      obj.zone_ids = true;
    if (locationVisibility.showCity && form.city_ids.length === 0)
      obj.city_ids = true;
    return obj;
  }, [form, locationVisibility]);

  const hasErrors = Object.keys(errors).length > 0;

  // ---------- Helpers ----------
  const clearLocationLists = () => {
    setRegions([]);
    setZones([]);
    setCities([]);
  };

  const resetForm = () => {
    setForm(defaultForm);
    setEditId(null);
    setShowErrors(false);
    setShowCountryDropdown(false);
    setSubDepartments([]);
    setRoles([]);
    clearLocationLists();
    setCurrentSubDeptName("");
    setCurrentRoleName("");
  };

  const loadRegionsByCountry = async (countryId: number) => {
    try {
      const res = await dispatch(fetchRegionsByCountryId(countryId)).unwrap();
      setRegions(unwrapList(res));
    } catch (err) {
      console.error("Error loading regions:", err);
      setRegions([]);
    }
  };

  const applyLocationResult = (result: ManagerLocationResult | null) => {
    if (!result) return;
    if (result.zones !== undefined) setZones(result.zones);
    if (result.cities !== undefined) setCities(result.cities);
    if (result.resetFields?.length) {
      const patch: Partial<EmployeeAssignmentForm> = {};
      result.resetFields.forEach((f) => {
        patch[f] = [];
      });
      setForm((prev) => ({ ...prev, ...patch }));
    }
  };

  const loadEmployeeDeptRoleLocation = async ({
    departmentId,
    subDepartmentId,
    roleId,
    managerId,
    countryId,
    hasManager,
    prefilled,
  }: LoadArgs) => {
    let fetchedSubDepts: any[] = [];
    let fetchedRoles: any[] = [];

    if (departmentId) {
      const deptRes: any = await dispatch(
        fetchDepartmentRoles(departmentId),
      ).unwrap();
      fetchedSubDepts =
        deptRes?.sub_department ||
        deptRes?.subDepartments ||
        deptRes?.data ||
        [];
      setSubDepartments(fetchedSubDepts);
    }

    if (subDepartmentId) {
      const roleRes: any = await dispatch(
        fetchSubDepartmentRoles(subDepartmentId),
      ).unwrap();
      fetchedRoles = roleRes?.roles || roleRes?.data || [];
      setRoles(fetchedRoles);
    }

    const subDept = fetchedSubDepts.find(
      (s: any) => Number(s.id) === subDepartmentId,
    );
    const subDeptName =
      subDept?.subDepartment_name ||
      subDept?.sub_department_name ||
      subDept?.name ||
      "";

    const role = fetchedRoles.find((r: any) => Number(r.id) === roleId);
    const roleName = role?.role_name || role?.name || "";

    setCurrentSubDeptName(subDeptName);
    setCurrentRoleName(roleName);

    const hasPrefilledRegions = !!prefilled?.regionIds?.length;
    const hasPrefilledZones = !!prefilled?.zoneIds?.length;

    if (hasPrefilledRegions) {
      setZones(await fetchZonesForRegions(dispatch, prefilled!.regionIds!));
    }
    if (hasPrefilledZones) {
      setCities(await fetchCitiesForZones(dispatch, prefilled!.zoneIds!));
    }

    if (
      managerId &&
      roleName &&
      subDeptName &&
      !hasPrefilledRegions &&
      !hasPrefilledZones
    ) {
      applyLocationResult(
        await resolveManagerLocationAccess({
          dispatch,
          accessControlList,
          managerId,
          roleName,
          subDeptName,
        }),
      );
    }

    if (!hasManager && countryId) {
      await loadRegionsByCountry(countryId);
    }
  };

  // ---------- Handlers ----------
  const handleEmployeeChange = async (value: string) => {
    const employeeId = Number(value);
    const emp = employees.find((e: any) => Number(e.id) === employeeId);

    if (!emp) {
      setForm(defaultForm);
      setShowCountryDropdown(false);
      setSubDepartments([]);
      setRoles([]);
      clearLocationLists();
      setCurrentSubDeptName("");
      setCurrentRoleName("");
      return;
    }

    const departmentId = Number(emp.department_id ?? emp.departmentId ?? 0);
    const subDepartmentId = Number(
      emp.subDepartment_id ?? emp.sub_department_id ?? emp.subDepartmentId ?? 0,
    );
    const roleId = Number(emp.role_id ?? emp.roleId ?? 0);
    const managerId = Number(emp.manager_id ?? emp.managerId ?? 0) || null;
    const managerName =
      emp.manager_name || emp.managerName || emp.reporting_manager || "";
    const hasManager = !!managerId || !!managerName;
    const countryId = Number(emp.country_id ?? emp.countryId ?? 0) || null;

    setForm((prev) => ({
      ...prev,
      employee_id: employeeId,
      department_id: departmentId || null,
      subDepartment_id: subDepartmentId || null,
      role_id: roleId || null,
      manager_id: managerId,
      manager_name: managerName,
      country_id: countryId,
      region_ids: [],
      zone_ids: [],
      city_ids: [],
    }));

    setShowCountryDropdown(!hasManager);
    clearLocationLists();
    setCurrentSubDeptName("");
    setCurrentRoleName("");

    try {
      await loadEmployeeDeptRoleLocation({
        departmentId,
        subDepartmentId,
        roleId,
        managerId,
        countryId,
        hasManager,
      });
    } catch (error) {
      console.error("Employee change error:", error);
      setSubDepartments([]);
      setRoles([]);
    }
  };

  const handleCountryChange = async (value: string) => {
    const countryId = Number(value);
    setForm((prev) => ({
      ...prev,
      country_id: countryId,
      region_ids: [],
      zone_ids: [],
      city_ids: [],
    }));
    setZones([]);
    setCities([]);
    await loadRegionsByCountry(countryId);
  };

  const handleRegionChange = async (ids: number[]) => {
    setForm((prev) => ({
      ...prev,
      region_ids: ids,
      zone_ids: [],
      city_ids: [],
    }));
    setZones([]);
    setCities([]);

    if (ids.length === 0) return;
    try {
      setZones(await fetchZonesForRegions(dispatch, ids));
    } catch (err) {
      console.error("Error fetching zones:", err);
      setZones([]);
    }
  };

  const handleZoneChange = async (ids: number[]) => {
    setForm((prev) => ({ ...prev, zone_ids: ids, city_ids: [] }));
    setCities([]);

    if (ids.length === 0) return;
    setCities(await fetchCitiesForZones(dispatch, ids));
  };

  const handleCityChange = (ids: number[]) =>
    setForm((prev) => ({ ...prev, city_ids: ids }));

  // ---------- Dialog open / close ----------
  const openAddDialog = () => {
    resetForm();
    setOpenFormDialog(true);
  };

  const openEditDialog = async (item: EmployeeAssignmentEntry) => {
    resetForm();
    setEditId(item.id);

    const hasManager = !!item.manager_id || !!item.manager_name;
    setShowCountryDropdown(!hasManager);

    setForm({
      employee_id: item.employee_id,
      department_id: item.department_id,
      subDepartment_id: item.subDepartment_id,
      role_id: item.role_id,
      manager_id: item.manager_id,
      manager_name: item.manager_name,
      country_id: item.country_id,
      region_ids: item.region_ids || [],
      zone_ids: item.zone_ids || [],
      city_ids: item.city_ids || [],
    });

    try {
      if (item.country_id) await loadRegionsByCountry(item.country_id);

      await loadEmployeeDeptRoleLocation({
        departmentId: item.department_id,
        subDepartmentId: item.subDepartment_id,
        roleId: item.role_id,
        managerId: item.manager_id,
        countryId: item.country_id,
        hasManager,
        prefilled: { regionIds: item.region_ids, zoneIds: item.zone_ids },
      });
    } catch (error) {
      console.error("Edit dialog load error:", error);
    }

    setOpenFormDialog(true);
  };

  const closeDialog = () => {
    setOpenFormDialog(false);
    resetForm();
  };

  const handleDialogOpenChange = (open: boolean) => {
    setOpenFormDialog(open);
    if (!open) resetForm();
  };

  // ---------- Submit (Create + Update) ----------
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setShowErrors(true);

    if (hasErrors) {
      toast.error("Please fill all required fields");
      return;
    }

    const payload: EmployeeAssignmentForm = {
      employee_id: form.employee_id,
      department_id: form.department_id,
      subDepartment_id: form.subDepartment_id,
      role_id: form.role_id,
      manager_id: form.manager_id,
      manager_name: form.manager_name,
      country_id: form.country_id,
      region_ids: locationVisibility.showRegion ? form.region_ids : [],
      zone_ids: locationVisibility.showZone ? form.zone_ids : [],
      city_ids: locationVisibility.showCity ? form.city_ids : [],
    };

    try {
      if (editId !== null) {
        await dispatch(
          updateAccessControlThunk({ id: editId, payload }),
        ).unwrap();
      } else {
        await dispatch(createAccessControlThunk(payload)).unwrap();
      }
      // list refresh EmployeeManager khud karta hai (page/limit/filters ke saath)
      toast.success(
        editId !== null
          ? "Assignment updated successfully"
          : "Assignment saved successfully",
      );

      closeDialog();
    } catch (error: any) {
      console.error("Submit error:", error);
      toast.error(error?.message || "Something went wrong");
    }
  };

  return {
    // state
    openFormDialog,
    editId,
    form,
    showErrors,
    errors,
    showCountryDropdown,
    subDepartments,
    roles,
    regions,
    zones,
    cities,
    countryOptions,
    locationVisibility,
    alreadyAssignedIds,
    // actions
    openAddDialog,
    openEditDialog,
    closeDialog,
    handleDialogOpenChange,
    handleEmployeeChange,
    handleCountryChange,
    handleRegionChange,
    handleZoneChange,
    handleCityChange,
    handleSubmit,
  };
}

export type AssignmentFormController = ReturnType<typeof useAssignmentForm>;
