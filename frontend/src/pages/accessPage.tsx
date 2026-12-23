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
import { getAllAccessControls } from "@/redux/features/Accesscontrol/accesscontrolApi";
import type { IAccessControl } from "@/redux/features/Accesscontrol/accesscontrolApi";
import { getAllRegions } from "@/redux/features/Region/regionApi";
import { getAllZones } from "@/redux/features/Zone/zoneApi";
import { getAllCities } from "@/redux/features/ZoneCity/zoneCityApi";

import { unwrapList } from "@/components/accesspinnaak/locationApi";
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

type Option = { id: number; name: string };

// har id ke liye API call karke saare results jodta hai
const loadAll = async (ids: number[], api: (id: number) => any) => {
  const results = await Promise.all(
    ids.map(async (id) => {
      try {
        return unwrapList(await api(id));
      } catch (e) {
        console.error("Filter options load error:", id, e);
        return [];
      }
    }),
  );
  return results.flat();
};

const toOptions = (list: any[], nameKey: string): Option[] =>
  Array.from(
    new Map<number, string>(
      list.map((x) => [Number(x.id), x[nameKey] || x.name || ""]),
    ),
    ([id, name]) => ({ id, name }),
  )
    .filter((o) => o.id && o.name)
    .sort((a, b) => a.name.localeCompare(b.name));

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

  // ---------- Region / zone / city dropdown options ----------
  const [locationOptions, setLocationOptions] = useState<{
    regions: Option[];
    zones: Option[];
    cities: Option[];
  }>({ regions: [], zones: [], cities: [] });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const countryIds = unwrapList(countries).map((c) => Number(c.id));
      const regions = await loadAll(
        countryIds.length ? countryIds : [1], // 1 = India
        getAllRegions,
      );
      const zones = await loadAll(
        regions.map((r) => Number(r.id)),
        getAllZones,
      );
      const cities = await loadAll(
        zones.map((z) => Number(z.id)),
        getAllCities,
      );

      if (!cancelled) {
        setLocationOptions({
          regions: toOptions(regions, "region_name"),
          zones: toOptions(zones, "zone_name"),
          cities: toOptions(cities, "city_name"),
        });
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

  const filterOptions = useMemo(() => {
    const employeeOpts = (employees as any[])
      .map((e) => ({
        id: Number(e.id),
        name: `${e.firstName ?? ""} ${e.lastName ?? ""}`.trim(),
      }))
      .filter((o) => o.id && o.name)
      .sort((a, b) => a.name.localeCompare(b.name));

    return { employees: employeeOpts, ...locationOptions };
  }, [employees, locationOptions]);

  // ---------- Debounce filters (search me har keypress pe API na jaye) ----------
  const filtersKey = JSON.stringify(filtersCtrl.filters ?? {});
  const [debouncedKey, setDebouncedKey] = useState(filtersKey);

  useEffect(() => {
    if (filtersKey === debouncedKey) return;

    const t = setTimeout(() => {
      setDebouncedKey(filtersKey);
      setCurrentPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [filtersKey, debouncedKey]);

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

  // Form ke logic ke liye saari assignments (sirf current page nahi)
  const [allAccess, setAllAccess] = useState<IAccessControl[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const first = await getAllAccessControls({ page: 1, limit: 200 });
        let rows = first.data;
        const totalPages = first.pagination?.totalPages ?? 1;

        for (let page = 2; page <= totalPages; page++) {
          const next = await getAllAccessControls({ page, limit: 200 });
          rows = rows.concat(next.data);
        }
        if (!cancelled) setAllAccess(rows);
      } catch (e) {
        console.error("Form ka access data load nahi hua", e);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [accessControlList]); // create/update/delete ke baad bhi refresh

  const formCtrl = useAssignmentForm({
    employees,
    countries,
    accessControlList: allAccess,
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
