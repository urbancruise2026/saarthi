"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAppDispatch, useAppSelector } from "@/hooks/useRedux";
import { fetchEmployeesThunk } from "@/redux/features/userSlice";
import { fetchDepartments } from "@/redux/features/department/departmentSlice";
import { fetchCountries } from "@/redux/features/Country/countrySlice";
import {
  deleteAccessControlThunk,
  fetchAccessControlListThunk,
} from "@/redux/features/Accesscontrol/accesscontrolSlice";
import { getHierarchy } from "@/redux/features/Accesscontrol/accesscontrolApi";
import type { IHierarchyCountry } from "@/redux/features/Accesscontrol/accesscontrolApi";

import { mapAssignments } from "@/components/accesspinnaak/mapAssignments";
import { useAssignmentFilters } from "@/components/accesspinnaak/useAssignmentFilters";
import { useAssignmentForm } from "@/components/accesspinnaak/useAssignmentForm";
import AssignmentFilters from "@/components/accesspinnaak/AssignmentFilters";
import AssignmentTable from "@/components/accesspinnaak/AssignmentTable";
import AssignmentFormDialog from "@/components/accesspinnaak/AssignmentFormDialog";
import DeleteAssignmentDialog from "@/components/accesspinnaak/DeleteAssignmentDialog";
import HierarchyDialog from "@/components/Hierarchy/HierarchyDialog";
import { Pagination } from "@/components/Pagination/Pagination";

// ------------------------------------------------------------------
// UI filter state -> backend query params
// ⚠️ Left side = backend param names (fixed).
// Right side (f.xxx) = tumhare useAssignmentFilters ki keys.
// Agar tumhari keys alag hain to sirf yahan badalna hai.
// ------------------------------------------------------------------
const buildApiFilters = (f: any = {}) => ({
  search: f.search,
  employee_ids: f.employee_ids,
  region_ids: f.region_ids,
  zone_ids: f.zone_ids,
  city_ids: f.city_ids,
});

export default function EmployeeManager() {
  const dispatch = useAppDispatch();

  const { employees = [] } = useAppSelector((state: any) => state.user || {});
  const { departments = [] } = useAppSelector(
    (state: any) => state.department || {},
  );
  const { countries = [] } = useAppSelector(
    (state: any) => state.country || {},
  );
  const {
    accessControlList = [],
    pagination = null,
    loading: listLoading = false,
    createLoading = false,
    updateLoading = false,
    deleteLoading = false,
  } = useAppSelector((state: any) => state.accessControl || {});

  const [openHierarchyDialog, setOpenHierarchyDialog] = useState(false);
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<number | null>(null);

  // ---------- Backend pagination state ----------
  const [currentPage, setCurrentPage] = useState(1);
  const [limit, setLimit] = useState(10);

  // Dropdown data (ek baar)
  useEffect(() => {
    dispatch(fetchEmployeesThunk());
    dispatch(fetchDepartments());
    dispatch(fetchCountries());
  }, [dispatch]);

  // Region / zone / city dropdown options ke liye hierarchy.
  // Slice wali hierarchy HierarchyDialog ke saath share hoti hai, isliye
  // yahan alag local state me laate hain (har country ke liye + bina country ke).
  const [hierarchyData, setHierarchyData] = useState<IHierarchyCountry[]>([]);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        // countries kabhi array, kabhi { data: [...] } ho sakta hai
        const countryList: any[] = Array.isArray(countries)
          ? countries
          : Array.isArray((countries as any)?.data)
            ? (countries as any).data
            : [];
        const ids = countryList.map((c) => Number(c?.id)).filter((n) => n > 0);
        const results = await Promise.all([
          getHierarchy().catch(() => [] as IHierarchyCountry[]),
          ...ids.map((id) =>
            getHierarchy(id).catch(() => [] as IHierarchyCountry[]),
          ),
        ]);
        if (!cancelled)
          setHierarchyData(results.flat().filter((c) => c && c.id));
      } catch (e) {
        console.error("Hierarchy options load failed", e);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [countries]);

  const assignments = useMemo(
    () => mapAssignments(accessControlList, employees, departments),
    [accessControlList, employees, departments],
  );

  // Ab ye hook sirf filter STATE sambhalta hai.
  // Data filter backend karega, isliye `filtersCtrl.filtered` use nahi hoga.
  const filtersCtrl = useAssignmentFilters();

  // Dropdown options poori lists se (sirf current page se nahi)
  const filterOptions = useMemo(() => {
    const employeeOpts = (employees as any[])
      .map((e) => ({
        id: Number(e.id),
        name: `${e.firstName ?? ""} ${e.lastName ?? ""}`.trim(),
      }))
      .filter((o) => o.id && o.name)
      .sort((a, b) => a.name.localeCompare(b.name));

    const regionMap = new Map<number, string>();
    const zoneMap = new Map<number, string>();
    const cityMap = new Map<number, string>();
    hierarchyData.forEach((country) =>
      country.regions?.forEach((region: any) => {
        regionMap.set(region.id, region.region_name);
        region.zones?.forEach((zone: any) => {
          zoneMap.set(zone.id, zone.zone_name);
          zone.cities?.forEach((city: any) =>
            cityMap.set(city.id, city.city_name),
          );
        });
      }),
    );

    // Fallback: current page ke rows se bhi options jod do (kabhi khali na rahe)
    (accessControlList as any[]).forEach((row) => {
      (row.region_ids ?? []).forEach((id: number, i: number) => {
        if (!regionMap.has(id)) regionMap.set(id, row.region_names?.[i]);
      });
      (row.zone_ids ?? []).forEach((id: number, i: number) => {
        if (!zoneMap.has(id)) zoneMap.set(id, row.zone_names?.[i]);
      });
      (row.city_ids ?? []).forEach((id: number, i: number) => {
        if (!cityMap.has(id)) cityMap.set(id, row.city_names?.[i]);
      });
    });

    const toOpts = (m: Map<number, string>) =>
      Array.from(m, ([id, name]) => ({ id, name: name ?? "" }))
        .filter((o) => o.name)
        .sort((a, b) => a.name.localeCompare(b.name));

    return {
      employees: employeeOpts,
      regions: toOpts(regionMap),
      zones: toOpts(zoneMap),
      cities: toOpts(cityMap),
    };
  }, [employees, hierarchyData, accessControlList]);

  // ---------- Debounce filters (search me har keypress pe API na jaye) ----------
  const filtersKey = JSON.stringify(filtersCtrl.filters ?? {});
  const [debouncedKey, setDebouncedKey] = useState(filtersKey);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedKey((prev) => {
        if (prev !== filtersKey) setCurrentPage(1); // filter badla -> page 1
        return filtersKey;
      });
    }, 400);
    return () => clearTimeout(t);
  }, [filtersKey]);

  // ---------- Fetch list (page / limit / filters) ----------
  const loadList = useCallback(() => {
    dispatch(
      fetchAccessControlListThunk({
        page: currentPage,
        limit,
        filters: buildApiFilters(JSON.parse(debouncedKey)),
      }),
    );
  }, [dispatch, currentPage, limit, debouncedKey]);

  useEffect(() => {
    loadList();
  }, [loadList]);

  const formCtrl = useAssignmentForm({
    employees,
    countries,
    accessControlList,
  });

  const isSubmitLoading =
    formCtrl.editId !== null ? updateLoading : createLoading;

  // Create / Update khatam hone par list dobara fetch (loading true -> false)
  const submitting = createLoading || updateLoading;
  const prevSubmitting = useRef(false);
  useEffect(() => {
    if (prevSubmitting.current && !submitting) loadList();
    prevSubmitting.current = submitting;
  }, [submitting, loadList]);

  // ---------- Pagination handlers ----------
  const handlePageChange = (page: number) => setCurrentPage(page);

  const handleLimitChange = (newLimit: number) => {
    setLimit(newLimit);
    setCurrentPage(1);
  };

  // ---------- Delete ----------
  const handleDeleteOpenChange = (open: boolean) => {
    setOpenDeleteDialog(open);
    if (!open) setDeleteTargetId(null);
  };

  const openDeleteConfirm = (id: number) => {
    setDeleteTargetId(id);
    setOpenDeleteDialog(true);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTargetId) return;
    try {
      await dispatch(deleteAccessControlThunk(deleteTargetId)).unwrap();
      toast.success("Assignment deleted successfully");

      // page ka last row delete hua ho to ek page peeche jao
      // (page change hone se effect khud refetch karega)
      if (accessControlList.length === 1 && currentPage > 1) {
        setCurrentPage((p) => p - 1);
      } else {
        loadList();
      }
    } catch (error: any) {
      toast.error(error?.message || "Delete failed");
    } finally {
      handleDeleteOpenChange(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Employee Manager</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {pagination?.total ?? 0} assignments found
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => setOpenHierarchyDialog(true)}
          >
            View Hierarchy
          </Button>
          <Button onClick={formCtrl.openAddDialog}>
            + Add Employee Assignment
          </Button>
        </div>
      </div>

      <AssignmentFilters
        filters={filtersCtrl.filters}
        options={filterOptions}
        onChange={filtersCtrl.setFilter}
        onSearchChange={filtersCtrl.setSearch}
        onClear={filtersCtrl.clearFilters}
        isFiltered={filtersCtrl.isFiltered}
        total={pagination?.total ?? 0}
      />

      <AssignmentTable
        rows={assignments}
        loading={listLoading}
        deleteLoading={deleteLoading}
        isFiltered={filtersCtrl.isFiltered}
        onEdit={formCtrl.openEditDialog}
        onDelete={openDeleteConfirm}
        footer={
          !listLoading && pagination ? (
            <Pagination
              currentPage={currentPage}
              totalPages={pagination.totalPages}
              total={pagination.total}
              limit={limit}
              hasPrevPage={pagination.hasPrevPage}
              hasNextPage={pagination.hasNextPage}
              onPageChange={handlePageChange}
              onLimitChange={handleLimitChange}
            />
          ) : null
        }
      />

      <AssignmentFormDialog
        ctrl={formCtrl}
        employees={employees}
        departments={departments}
        isSubmitLoading={isSubmitLoading}
      />

      <DeleteAssignmentDialog
        open={openDeleteDialog}
        onOpenChange={handleDeleteOpenChange}
        onConfirm={handleDeleteConfirm}
        loading={deleteLoading}
      />

      <HierarchyDialog
        open={openHierarchyDialog}
        onOpenChange={setOpenHierarchyDialog}
      />
    </div>
  );
}
