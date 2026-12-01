"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Users,
  Building2,
  MapPin,
  Coins,
  TrendingUp,
  Monitor,
  Info,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/hooks/useRedux";
import {
  fetchActiveEmployeesThunk,
  fetchOfficeCountsThunk,
} from "@/redux/features/activeEmployees/activeEmployeesSlice";
import type {
  IActiveDepartment,
  IActiveSubDepartment,
  IActiveEmployee,
  IOfficeCountSummary,
} from "@/redux/features/activeEmployees/activeEmployeesApi";

const ALL = "all";
const PAGE_SIZE = 5; // ek page par kitne departments

// Department ke naam ke hisaab se icon + color
const getDeptIcon = (name: string) => {
  const n = (name || "").toLowerCase();
  if (n.includes("finance") || n.includes("account"))
    return <Coins className="h-5 w-5 text-orange-500" />;
  if (n.includes("hr") || n.includes("human"))
    return <Users className="h-5 w-5 text-purple-500" />;
  if (n.includes("sales") || n.includes("marketing"))
    return <TrendingUp className="h-5 w-5 text-green-600" />;
  if (n.includes("it") || n.includes("tech"))
    return <Monitor className="h-5 w-5 text-blue-500" />;
  return <Building2 className="h-5 w-5 text-slate-500" />;
};

export default function ActiveEmployeesTable() {
  const dispatch = useAppDispatch();

  const {
    departments = [],
    officeCounts = { total: 0, offices: [] },
    loading = false,
    error = null,
  } = useAppSelector((state: any) => state.activeEmployees || {}) as {
    departments: IActiveDepartment[];
    officeCounts: IOfficeCountSummary;
    loading: boolean;
    error: string | null;
  };

  const [activeTab, setActiveTab] = useState<string>(ALL);
  const [page, setPage] = useState(1);

  useEffect(() => {
    dispatch(fetchActiveEmployeesThunk(undefined));
    dispatch(fetchOfficeCountsThunk());
  }, [dispatch]);

  // Tab badalne par page 1 par wapas
  useEffect(() => {
    setPage(1);
  }, [activeTab]);

  const offices = useMemo(
    () =>
      officeCounts.offices.map((o) => ({
        id: o.branch_id,
        name: o.branch_name,
        total: o.total,
      })),
    [officeCounts],
  );

  // Selected tab ke hisaab se filter
  const filteredDepartments = useMemo(() => {
    if (activeTab === ALL) return departments;

    return departments
      .map((dept) => ({
        ...dept,
        subDepartments: dept.subDepartments
          .map((sub) => ({
            ...sub,
            employees: sub.employees.filter(
              (e) => String(e.branchOffice_id) === activeTab,
            ),
          }))
          .filter((sub) => sub.employees.length > 0),
      }))
      .filter((dept) => dept.subDepartments.length > 0);
  }, [departments, activeTab]);

  const countEmployees = (list: IActiveDepartment[]) =>
    list.reduce(
      (sum, d) =>
        sum + d.subDepartments.reduce((s, sub) => s + sub.employees.length, 0),
      0,
    );

  const selectedCount =
    activeTab === ALL
      ? officeCounts.total
      : offices.find((o) => String(o.id) === activeTab)?.total || 0;

  // Pagination
  const totalPages = Math.max(
    1,
    Math.ceil(filteredDepartments.length / PAGE_SIZE),
  );
  const currentPage = Math.min(page, totalPages);
  const pagedDepartments = filteredDepartments.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const totalShown = countEmployees(filteredDepartments);
  const beforeCount = countEmployees(
    filteredDepartments.slice(0, (currentPage - 1) * PAGE_SIZE),
  );
  const pageCount = countEmployees(pagedDepartments);
  const showFrom = pageCount === 0 ? 0 : beforeCount + 1;
  const showTo = beforeCount + pageCount;

  const getOfficeNames = (employees: IActiveEmployee[]) => {
    const names = new Set<string>();
    employees.forEach((e) => {
      if (e.branch_name) names.add(e.branch_name);
    });
    return Array.from(names).join(", ");
  };

  const tabClass = (isActive: boolean) =>
    `flex items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-semibold shadow-sm transition ${
      isActive
        ? "border-green-800 bg-green-800 text-white"
        : "border-slate-200 bg-white text-slate-800 hover:bg-green-50"
    }`;

  const tabIconClass = (isActive: boolean) =>
    `h-4 w-4 ${isActive ? "text-white" : "text-blue-600"}`;

  return (
    <div className="bg-gradient-to-b from-green-50/60 to-white p-4 md:p-6">
      {/* ===== STICKY SECTION (Header + Summary + Tabs) ===== */}
      <div className="sticky top-0 z-20 -mx-4 space-y-5 bg-green-50 px-4 pb-4 pt-2 shadow-sm md:-mx-6 md:px-6">
        {/* ===== Header ===== */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-green-600 shadow-md">
              <Users className="h-8 w-8 text-white" />
            </div>
            <div>
              <h2 className="text-3xl font-bold text-slate-900">
                Active Employees
              </h2>
              <p className="text-sm text-slate-600">
                Manage and view all active employees
              </p>
            </div>
          </div>

          {/* Summary card */}
          <div className="flex items-center gap-6 rounded-2xl border bg-white px-6 py-4 shadow-sm">
            <div className="flex items-center gap-3">
              <Users className="h-10 w-10 text-green-600" />
              <div>
                <p className="text-xs text-slate-600">Total Active Employees</p>
                <p className="text-3xl font-bold text-slate-900">
                  {selectedCount}
                </p>
              </div>
            </div>
            <div className="h-12 w-px bg-slate-200" />
            <div className="flex items-center gap-3">
              <Building2 className="h-10 w-10 text-green-600" />
              <div>
                <p className="text-xs text-slate-600">Departments</p>
                <p className="text-3xl font-bold text-slate-900">
                  {filteredDepartments.length}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* ===== Office Tabs ===== */}
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setActiveTab(ALL)}
            className={tabClass(activeTab === ALL)}
          >
            <Building2 className={tabIconClass(activeTab === ALL)} />
            All Offices ({officeCounts.total})
          </button>

          {offices.map((office) => {
            const isActive = activeTab === String(office.id);
            const isDelhi = office.name?.toLowerCase().includes("delhi");
            return (
              <button
                key={office.id}
                type="button"
                onClick={() => setActiveTab(String(office.id))}
                className={tabClass(isActive)}
              >
                {isDelhi ? (
                  <MapPin
                    className={`h-4 w-4 ${isActive ? "text-white" : "text-green-600"}`}
                  />
                ) : (
                  <Building2 className={tabIconClass(isActive)} />
                )}
                {office.name} ({office.total})
              </button>
            );
          })}
        </div>
      </div>

      {/* ===== Table + Footer ===== */}
      <div className="mt-5 space-y-5">
        {/* ===== Table ===== */}
        <div className="overflow-x-auto rounded-2xl border bg-white shadow-sm">
          <table className="w-full min-w-[900px] border-collapse text-sm">
            <thead className="bg-green-50">
              <tr>
                {["Department", "Sub Department", "Office", "Employees"].map(
                  (h) => (
                    <th
                      key={h}
                      className="border-b px-4 py-3.5 text-left font-semibold text-slate-900"
                    >
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-4 py-10 text-center text-slate-500"
                  >
                    Loading...
                  </td>
                </tr>
              ) : pagedDepartments.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-4 py-10 text-center text-slate-500"
                  >
                    {error || "No active employees found"}
                  </td>
                </tr>
              ) : (
                pagedDepartments.map((dept: IActiveDepartment) =>
                  dept.subDepartments.map(
                    (sub: IActiveSubDepartment, idx: number) => {
                      const compact = sub.employees.length > 8;
                      return (
                        <tr
                          key={`${dept.department_id}-${sub.subDepartment_id}`}
                          className="hover:bg-green-50/30"
                        >
                          {idx === 0 && (
                            <td
                              rowSpan={dept.subDepartments.length}
                              className="border-b border-r px-4 py-3 align-middle"
                            >
                              <div className="flex items-center gap-3 font-semibold text-slate-900">
                                {getDeptIcon(dept.department_name)}
                                {dept.department_name}
                              </div>
                            </td>
                          )}

                          <td className="border-b border-r px-4 py-3 align-middle font-medium text-slate-800">
                            {sub.subDepartment_name}{" "}
                            <span className="text-slate-600">
                              ({sub.employees.length})
                            </span>
                          </td>

                          <td className="border-b border-r px-4 py-3 text-center align-middle text-slate-700">
                            {getOfficeNames(sub.employees) || "—"}
                          </td>

                          <td className="border-b px-4 py-3">
                            <div className="flex flex-wrap gap-2">
                              {sub.employees.map((emp: IActiveEmployee) => (
                                <span
                                  key={emp.id}
                                  className={`rounded-full border border-blue-200 bg-blue-50 font-semibold text-blue-800 ${
                                    compact
                                      ? "px-3 py-1 text-[11px]"
                                      : "px-4 py-1.5 text-xs"
                                  }`}
                                >
                                  {emp.full_name}
                                  {emp.role_name ? ` (${emp.role_name})` : ""}
                                </span>
                              ))}
                            </div>
                          </td>
                        </tr>
                      );
                    },
                  ),
                )
              )}
            </tbody>
          </table>
        </div>

        {/* ===== Footer: showing + pagination ===== */}
        <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border bg-white px-4 py-3 shadow-sm sm:flex-row">
          <div className="flex items-center gap-2 text-sm text-slate-700">
            <Info className="h-5 w-5 text-green-600" />
            Showing {showFrom}–{showTo} of {totalShown} Active Employees
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="flex items-center gap-1 rounded-full border bg-white px-4 py-1.5 text-sm text-slate-700 hover:bg-green-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPage(p)}
                className={`h-9 w-9 rounded-full text-sm font-semibold ${
                  p === currentPage
                    ? "bg-green-700 text-white"
                    : "border bg-white text-slate-700 hover:bg-green-50"
                }`}
              >
                {p}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="flex items-center gap-1 rounded-full border bg-white px-4 py-1.5 text-sm text-slate-700 hover:bg-green-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
