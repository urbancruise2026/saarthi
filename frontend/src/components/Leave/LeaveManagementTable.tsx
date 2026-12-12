"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  Download,
  Plus,
  Search,
  Users,
  Wallet,
  CalendarMinus,
  CalendarCheck,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  LeaveReportEmployee,
  MONTH_LABELS,
} from "@/components/Leave/Leaveutils";
import { getLeaveReportThunk } from "@/redux/features/Leave/leaveSlice";
import BranchFilter from "@/components/FilterComponent/BranchFilter";
import DepartmentFilter from "@/components/FilterComponent/DepartmentFilter";
import EmployeeFilter from "@/components/FilterComponent/EmployeeFilter";
import { useAccessControl } from "@/utils/Accesscontrol";

const months = MONTH_LABELS;

// sticky left columns ki width (px). left offset inme se calculate hota hai
const COL = { name: 190, doj: 96, dol: 96, tenure: 78 };
const LEFT = {
  name: 0,
  doj: COL.name,
  dol: COL.name + COL.doj,
  tenure: COL.name + COL.doj + COL.dol,
};

// Total columns: 4 (employment) + 12 (months) + 5 (annual) + 2 (comp off)
const TOTAL_COLS = 4 + 12 + 5 + 2;

const NA_STRIPES: React.CSSProperties = {
  backgroundImage:
    "repeating-linear-gradient(45deg, #E5E7EB 0, #E5E7EB 4px, #F3F4F6 4px, #F3F4F6 8px)",
};

// ---------- Helpers ----------
const toDate = (value?: string | null): Date | null => {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

// -> "17-Apr-25"
const formatDate = (value?: string | null) => {
  const d = toDate(value);
  if (!d) return "";
  const mon = months[d.getMonth()];
  return `${String(d.getDate()).padStart(2, "0")}-${mon[0]}${mon
    .slice(1)
    .toLowerCase()}-${String(d.getFullYear()).slice(2)}`;
};

function getTenure(doj?: string | null, dol?: string | null) {
  const start = toDate(doj);
  if (!start) return "—";
  const end = toDate(dol) ?? new Date();
  let totalMonths =
    (end.getFullYear() - start.getFullYear()) * 12 +
    (end.getMonth() - start.getMonth());
  if (end.getDate() < start.getDate()) totalMonths -= 1;
  if (totalMonths < 0) return "—";
  const y = Math.floor(totalMonths / 12);
  const m = totalMonths % 12;
  if (y && m) return `${y}y ${m}m`;
  if (y) return `${y}y`;
  return `${m}m`;
}

// Selected year me joining se pehle / leaving ke baad ka month
const isNotApplicable = (
  e: LeaveReportEmployee,
  monthIdx: number,
  year: number,
) => {
  const joined = toDate(e.doj);
  const left = toDate(e.dol);

  if (joined) {
    const jy = joined.getFullYear();
    if (jy > year) return true;
    if (jy === year && monthIdx < joined.getMonth()) return true;
  }
  if (left) {
    const ly = left.getFullYear();
    if (ly < year) return true;
    if (ly === year && monthIdx > left.getMonth()) return true;
  }
  return false;
};

// Aane wale months (abhi tak hue hi nahi) ko blank dikhane ke liye
const isFutureMonth = (monthIdx: number, year: number) => {
  const now = new Date();
  return (
    year > now.getFullYear() ||
    (year === now.getFullYear() && monthIdx > now.getMonth())
  );
};

// ---------- Small components ----------
function StatCard({
  label,
  value,
  icon: Icon,
  bg,
}: {
  label: string;
  value: number | string;
  icon: React.ElementType;
  bg: string;
}) {
  return (
    <div
      className="flex items-center gap-4 rounded-2xl px-4 py-4 shadow-md"
      style={{ background: bg }}
    >
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/60 text-gray-800">
        <Icon size={22} />
      </div>
      <div>
        <p className="text-sm font-medium text-gray-700">{label}</p>
        <p className="text-xl font-bold leading-tight text-gray-900">{value}</p>
      </div>
    </div>
  );
}

function EmployeeRow({
  employee,
  year,
}: {
  employee: LeaveReportEmployee;
  year: number;
}) {
  const initial = (employee.employeeName || "?").charAt(0).toUpperCase();

  return (
    <tr className="group h-11">
      <td
        className="sticky z-10 border-b border-r bg-white px-3 group-hover:bg-green-50"
        style={{ left: LEFT.name, minWidth: COL.name, width: COL.name }}
      >
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-green-100 text-xs font-bold text-green-800">
            {initial}
          </span>
          <span className="truncate text-sm font-semibold text-gray-900">
            {employee.employeeName}
          </span>
        </div>
      </td>

      <td
        className="sticky z-10 border-b border-r bg-white px-3 text-xs text-gray-600 group-hover:bg-green-50"
        style={{ left: LEFT.doj, minWidth: COL.doj, width: COL.doj }}
      >
        {formatDate(employee.doj) || "—"}
      </td>

      <td
        className="sticky z-10 border-b border-r bg-white px-3 text-xs text-gray-600 group-hover:bg-green-50"
        style={{ left: LEFT.dol, minWidth: COL.dol, width: COL.dol }}
      >
        {formatDate(employee.dol) || "—"}
      </td>

      <td
        className="sticky z-10 border-b border-r bg-white px-3 text-xs font-medium text-gray-700 group-hover:bg-green-50"
        style={{ left: LEFT.tenure, minWidth: COL.tenure, width: COL.tenure }}
      >
        {getTenure(employee.doj, employee.dol)}
      </td>

      {months.map((month, idx) => {
        if (isNotApplicable(employee, idx, year)) {
          return (
            <td
              key={month}
              className="border-b border-r"
              style={NA_STRIPES}
              title="Not applicable"
            />
          );
        }

        const value = employee.months?.[idx] ?? 0;

        // Aage ke month jinme koi leave nahi -> blank green
        if (value === 0 && isFutureMonth(idx, year)) {
          return <td key={month} className="border-b border-r bg-green-50" />;
        }

        return (
          <td key={month} className="border-b border-r bg-white text-center">
            {value > 0 ? (
              <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-orange-100 px-1.5 text-xs font-bold text-orange-700">
                {value}
              </span>
            ) : (
              <span className="text-xs font-medium text-gray-400">0</span>
            )}
          </td>
        );
      })}

      {/* Annual */}
      <td className="border-b border-r bg-amber-50/60 text-center text-sm text-gray-500">
        {employee.carryForward}
      </td>
      <td className="border-b border-r bg-amber-50/60 text-center text-sm text-gray-700">
        {employee.credit}
      </td>
      <td className="border-b border-r bg-amber-50/60 text-center text-sm font-bold text-gray-900">
        {employee.total}
      </td>
      <td className="border-b border-r bg-yellow-50 text-center">
        <span
          className={`inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-xs font-bold ${
            employee.used > 0 ? "bg-red-100 text-red-600" : "text-gray-400"
          }`}
        >
          {employee.used}
        </span>
      </td>
      <td className="border-b border-r bg-green-50 text-center">
        <span
          className={`inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-xs font-bold ${
            employee.balance > 0
              ? "bg-green-200 text-green-800"
              : "text-gray-400"
          }`}
        >
          {employee.balance}
        </span>
      </td>

      {/* Comp off */}
      <td className="border-b border-r bg-violet-50/60 text-center text-sm text-gray-700">
        {employee.compOff?.taken ?? 0}
      </td>
      <td className="border-b bg-violet-50 text-center">
        <span
          className={`inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-xs font-bold ${
            (employee.compOff?.balance ?? 0) > 0
              ? "bg-violet-200 text-violet-800"
              : "text-gray-400"
          }`}
        >
          {employee.compOff?.balance ?? 0}
        </span>
      </td>
    </tr>
  );
}

function DepartmentRow({ name, count }: { name: string; count: number }) {
  return (
    <tr>
      <td colSpan={TOTAL_COLS} className="border-b bg-green-100/70 px-3 py-1.5">
        <div className="sticky left-3 flex w-fit items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wide text-green-900">
            {name}
          </span>
          <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-green-800">
            {count}
          </span>
        </div>
      </td>
    </tr>
  );
}

// ---------- Main ----------
export default function LeaveManagementTable() {
  const dispatch = useDispatch<any>();
  const { report, reportLoading, error } = useSelector((s: any) => s.leave);

  const { can } = useAccessControl();
  const canSeeFilters = can("ATTENDANCE_FILTERS"); // Leave ke liye alag permission ho to yahan badlo

  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(String(currentYear));
  const [branch, setBranch] = useState("all");
  const [department, setDepartment] = useState("all");
  const [employee, setEmployee] = useState("all");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  // Branch badalne par purana employee selection reset ho jaye
  const handleBranchChange = (value: string) => {
    setBranch(value);
    setEmployee("all");
  };

  // Search par har key pe API na chale
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 400);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    dispatch(
      getLeaveReportThunk({
        year: Number(year),
        branchId: branch === "all" ? undefined : branch,
        departmentId: department === "all" ? undefined : department,
        employeeId: employee === "all" ? undefined : employee,
        search: debouncedSearch || undefined,
      }),
    );
  }, [dispatch, year, branch, department, employee, debouncedSearch]);

  const departments = report?.departments ?? [];
  const summary = report?.summary;
  const prevYear = Number(year) - 1;
  const yearOptions = [currentYear - 2, currentYear - 1, currentYear];

  const allEmployees: LeaveReportEmployee[] = useMemo(
    () => departments.flatMap((d: any) => d.employees),
    [departments],
  );

  // CSV export (jo table me dikh raha hai wahi)
  const handleExport = () => {
    const header = [
      "Department",
      "Staff Name",
      "DOJ",
      "DOL",
      "Tenure",
      ...months,
      `C/F ${prevYear}`,
      "Credit",
      "Total",
      "Used",
      "Balance",
      "Comp Off Taken",
      "Comp Off Balance",
    ];
    const lines = departments.flatMap((d: any) =>
      d.employees.map((e: LeaveReportEmployee) =>
        [
          d.name,
          e.employeeName,
          formatDate(e.doj),
          formatDate(e.dol),
          getTenure(e.doj, e.dol),
          ...e.months,
          e.carryForward,
          e.credit,
          e.total,
          e.used,
          e.balance,
          e.compOff?.taken ?? 0,
          e.compOff?.balance ?? 0,
        ]
          .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
          .join(","),
      ),
    );
    const csv = [header.join(","), ...lines].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `leave-report-${year}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="w-full space-y-4">
      {/* ---------- Summary cards ---------- */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Employees"
          value={summary?.employees ?? 0}
          icon={Users}
          bg="#B8E6FE"
        />
        <StatCard
          label="Total Credit"
          value={summary?.totalCredit ?? 0}
          icon={Wallet}
          bg="#DDD6FE"
        />
        <StatCard
          label="Leaves Used"
          value={summary?.leavesUsed ?? 0}
          icon={CalendarMinus}
          bg="#FFD8A8"
        />
        <StatCard
          label="Balance"
          value={summary?.balance ?? 0}
          icon={CalendarCheck}
          bg="#B9F5D0"
        />
      </div>

      {/* ---------- Main card ---------- */}
      <div
        className="w-full overflow-hidden rounded-xl border-2 bg-white shadow-sm"
        style={{ borderColor: "#BBF7D0" }}
      >
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-gray-50/70 p-3">
          <div className="flex flex-wrap items-center gap-2">
            {canSeeFilters && (
              <>
                <BranchFilter value={branch} onChange={handleBranchChange} />
                <DepartmentFilter value={department} onChange={setDepartment} />
                <EmployeeFilter
                  value={employee}
                  onChange={setEmployee}
                  branchId={branch}
                />
              </>
            )}

            <Select value={year} onValueChange={setYear}>
              <SelectTrigger className="h-9 w-[110px] bg-white font-semibold">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {yearOptions.map((y) => (
                  <SelectItem key={y} value={String(y)}>
                    {y}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="relative w-[240px]">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <Input
                placeholder="Search employee..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-9 bg-white pl-9"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              className="h-9 gap-2 bg-white"
              onClick={handleExport}
              disabled={!allEmployees.length}
            >
              <Download size={16} />
              Export
            </Button>
            <Button className="h-9 gap-2 bg-green-600 hover:bg-green-700">
              <Plus size={16} />
              Add Employee
            </Button>
          </div>
        </div>

        {/* Table */}
        <div
          className={`max-h-[68vh] w-full overflow-auto transition-opacity ${
            reportLoading ? "opacity-60" : "opacity-100"
          }`}
        >
          <table className="w-full min-w-[1400px] border-separate border-spacing-0">
            <thead>
              {/* Group header */}
              <tr className="h-9">
                <th
                  colSpan={4}
                  className="sticky left-0 top-0 z-30 border-b border-r bg-orange-100 text-xs font-extrabold uppercase tracking-wide text-orange-900"
                >
                  Employment details
                </th>
                <th
                  colSpan={12}
                  className="sticky top-0 z-20 border-b border-r bg-pink-100 text-xs font-extrabold uppercase tracking-wide text-pink-900"
                >
                  Paid leaves (monthly)
                </th>
                <th
                  colSpan={5}
                  className="sticky top-0 z-20 border-b border-r bg-amber-100 text-xs font-extrabold uppercase tracking-wide text-amber-900"
                >
                  Paid leaves (annual)
                </th>
                <th
                  colSpan={2}
                  className="sticky top-0 z-20 border-b bg-violet-100 text-xs font-extrabold uppercase tracking-wide text-violet-900"
                >
                  Comp off
                </th>
              </tr>

              {/* Column header */}
              <tr className="h-10">
                <th
                  className="sticky top-9 z-30 border-b border-r bg-orange-50 px-3 text-left text-[11px] font-bold uppercase text-orange-900"
                  style={{
                    left: LEFT.name,
                    minWidth: COL.name,
                    width: COL.name,
                  }}
                >
                  Staff name
                </th>
                <th
                  className="sticky top-9 z-30 border-b border-r bg-orange-50 px-3 text-left text-[11px] font-bold uppercase text-orange-900"
                  style={{ left: LEFT.doj, minWidth: COL.doj, width: COL.doj }}
                >
                  DOJ
                </th>
                <th
                  className="sticky top-9 z-30 border-b border-r bg-orange-50 px-3 text-left text-[11px] font-bold uppercase text-orange-900"
                  style={{ left: LEFT.dol, minWidth: COL.dol, width: COL.dol }}
                >
                  DOL
                </th>
                <th
                  className="sticky top-9 z-30 border-b border-r bg-orange-50 px-3 text-left text-[11px] font-bold uppercase text-orange-900"
                  style={{
                    left: LEFT.tenure,
                    minWidth: COL.tenure,
                    width: COL.tenure,
                  }}
                >
                  Tenure
                </th>

                {months.map((month) => (
                  <th
                    key={month}
                    className="sticky top-9 z-20 min-w-[52px] border-b border-r bg-pink-50 text-[11px] font-bold text-pink-900"
                  >
                    {month}
                  </th>
                ))}

                <th className="sticky top-9 z-20 min-w-[56px] border-b border-r bg-amber-50 text-[10px] font-bold leading-tight text-amber-900">
                  C/F
                  <br />
                  {prevYear}
                </th>
                <th className="sticky top-9 z-20 min-w-[56px] border-b border-r bg-amber-50 text-[10px] font-bold uppercase text-amber-900">
                  Credit
                </th>
                <th className="sticky top-9 z-20 min-w-[56px] border-b border-r bg-amber-50 text-[10px] font-bold uppercase text-amber-900">
                  Total
                </th>
                <th className="sticky top-9 z-20 min-w-[72px] border-b border-r bg-yellow-100 text-[10px] font-bold uppercase text-yellow-900">
                  Available
                </th>
                <th className="sticky top-9 z-20 min-w-[72px] border-b border-r bg-green-100 text-[10px] font-bold uppercase text-green-900">
                  Balance
                </th>
                <th className="sticky top-9 z-20 min-w-[64px] border-b border-r bg-violet-50 text-[10px] font-bold uppercase text-violet-900">
                  Taken
                </th>
                <th className="sticky top-9 z-20 min-w-[72px] border-b bg-violet-100 text-[10px] font-bold uppercase text-violet-900">
                  Balance
                </th>
              </tr>
            </thead>

            <tbody>
              {reportLoading && !report && (
                <tr>
                  <td
                    colSpan={TOTAL_COLS}
                    className="px-4 py-12 text-center text-sm text-muted-foreground"
                  >
                    Loading...
                  </td>
                </tr>
              )}

              {!reportLoading && error && !report && (
                <tr>
                  <td
                    colSpan={TOTAL_COLS}
                    className="px-4 py-12 text-center text-sm text-red-600"
                  >
                    {error}
                  </td>
                </tr>
              )}

              {report && allEmployees.length === 0 && (
                <tr>
                  <td
                    colSpan={TOTAL_COLS}
                    className="px-4 py-12 text-center text-sm text-muted-foreground"
                  >
                    No employees found.
                  </td>
                </tr>
              )}

              {departments.map((group: any) => (
                <React.Fragment key={group.name}>
                  <DepartmentRow name={group.name} count={group.count} />
                  {group.employees.map((emp: LeaveReportEmployee) => (
                    <EmployeeRow
                      key={emp.employeeId}
                      employee={emp}
                      year={Number(year)}
                    />
                  ))}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer: legend + count */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t bg-gray-50/70 px-4 py-2.5 text-xs text-gray-600">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3.5 w-3.5 rounded border" style={NA_STRIPES} />
              Not applicable
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3.5 w-3.5 rounded border bg-green-50" />
              No leave recorded
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3.5 w-3.5 rounded-full bg-orange-100" />
              Leave taken
            </span>
          </div>

          <div className="flex items-center gap-4">
            <span>Total employees: {summary?.employees ?? 0}</span>
            <span>Year: {year}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
