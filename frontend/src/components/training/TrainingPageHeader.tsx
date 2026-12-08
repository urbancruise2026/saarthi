import {
  Building2,
  CalendarDays,
  ChevronDown,
  GraduationCap,
  HelpCircle,
  Plus,
  UserPlus,
  Users,
} from "lucide-react";
import type { Department, SubDepartment } from "./types";

type Props = {
  department: Department;
  subDepartment: SubDepartment;
  onDepartmentChange: (v: Department) => void;
  onSubDepartmentChange: (v: SubDepartment) => void;
  onAdd: () => void;
  onAddDate?: () => void;
  onAddMapQuery?: () => void;
  onAddBatchEmployee?: () => void;
  showAdd?: boolean;
  showAddDate?: boolean;
  showAddMapQuery?: boolean;
  showAddBatchEmployee?: boolean;
  showTrack?: boolean;
  onTrack?: () => void;
  onAddTest?: () => void;
  showAddTest?: boolean;
  onTestTrack?: () => void;
  showTestTrack?: boolean;
};

const btnBase =
  "flex h-[56px] w-[108px] items-center justify-center gap-1.5 rounded-lg px-2 text-left text-xs font-bold leading-tight text-white shadow-sm transition";

export default function TrainingPageHeader({
  department,
  subDepartment,
  onDepartmentChange,
  onSubDepartmentChange,
  onAdd,
  onAddDate,
  onAddMapQuery,
  onAddBatchEmployee,
  showAdd = false,
  showAddDate = false,
  showAddMapQuery = false,
  showAddBatchEmployee = false,
  showTrack = false,
  onTrack,
  onAddTest,
  showAddTest = false,
  onTestTrack,
  showTestTrack = false,
}: Props) {
  return (
    <div className="flex flex-col justify-between gap-2 rounded-xl bg-gradient-to-r from-sky-50 via-blue-50 to-sky-100 p-4 lg:flex-row lg:items-center">
      {/* LEFT: TITLE */}
      <div className="flex items-center gap-3.5">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-sky-200">
          <GraduationCap size={28} className="text-blue-800" />
        </div>
        <div>
          <div className="text-xs font-semibold text-blue-500">
            Employee Development
          </div>
          <h1 className="text-2xl font-extrabold leading-tight tracking-tight text-slate-900">
            Training Manager
          </h1>
          <p className="text-xs text-slate-600">
            Manage employee training programs and learning schedules.
          </p>
        </div>
      </div>

      {/* RIGHT: FILTERS + BUTTONS */}
      <div className="flex flex-wrap items-end gap-2">
        {/* DEPARTMENT */}
        <div className="rounded-lg bg-white p-2.5 shadow-sm">
          <label className="mb-1 flex items-center gap-1.5 text-[13px] font-bold text-slate-800">
            <Building2 size={14} className="text-blue-800" />
            Department
          </label>
          <div className="relative">
            <select
              value={department}
              onChange={(e) => onDepartmentChange(e.target.value as Department)}
              className="h-8 w-36 appearance-none rounded-md border border-slate-200 bg-white px-2.5 pr-7 text-xs font-semibold text-slate-800 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
            >
              <option value="">Select Department</option>
              <option value="sales">Sales</option>
            </select>
            <ChevronDown
              size={13}
              className="pointer-events-none absolute right-2 top-2.5 text-slate-500"
            />
          </div>
        </div>

        {/* SUB DEPARTMENT */}
        <div className="rounded-lg bg-white p-2.5 shadow-sm">
          <label className="mb-1 flex items-center gap-1.5 text-[13px] font-bold text-slate-800">
            <Users size={14} className="text-blue-800" />
            Sub Department
          </label>
          <div className="relative">
            <select
              value={subDepartment}
              disabled={!department}
              onChange={(e) =>
                onSubDepartmentChange(e.target.value as SubDepartment)
              }
              className="h-8 w-36 appearance-none rounded-md border border-slate-200 bg-white px-2.5 pr-7 text-xs font-semibold text-slate-800 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100 disabled:cursor-not-allowed disabled:bg-slate-100"
            >
              <option value="">Select Sub Department</option>
              {department === "sales" && (
                <>
                  <option value="presales">Pre-Sales</option>
                  <option value="telesales">Tele-Sales</option>
                </>
              )}
            </select>
            <ChevronDown
              size={13}
              className="pointer-events-none absolute right-2 top-2.5 text-slate-500"
            />
          </div>
        </div>

        {/* ADD BATCH EMPLOYEE */}
        {showAddBatchEmployee && (
          <button
            type="button"
            onClick={onAddBatchEmployee}
            className={`${btnBase} bg-indigo-600 hover:bg-indigo-700`}
          >
            <UserPlus size={16} className="shrink-0" />
            <span>Add Batch Employee</span>
          </button>
        )}

        {/* ADD TRAINING DATE */}
        {showAddDate && (
          <button
            type="button"
            onClick={onAddDate}
            className={`${btnBase} bg-amber-500 hover:bg-amber-600`}
          >
            <CalendarDays size={16} className="shrink-0" />
            <span>Add Training Date</span>
          </button>
        )}

        {/* ADD MAP QUERY */}
        {showAddMapQuery && (
          <button
            type="button"
            onClick={onAddMapQuery}
            className={`${btnBase} bg-purple-600 hover:bg-purple-700`}
          >
            <HelpCircle size={16} className="shrink-0" />
            <span>Add Map Query</span>
          </button>
        )}

        {/* ADD TEST QUESTIONS */}
        {showAddTest && (
          <button
            type="button"
            onClick={onAddTest}
            className={`${btnBase} bg-fuchsia-600 hover:bg-fuchsia-700`}
          >
            <HelpCircle size={16} className="shrink-0" />
            <span>Add Test Questions</span>
          </button>
        )}

        {/* ADD MODULE */}
        {showAdd && (
          <button
            type="button"
            onClick={onAdd}
            className={`${btnBase} bg-green-600 hover:bg-green-700`}
          >
            <Plus size={16} className="shrink-0" />
            <span>Add Training Module</span>
          </button>
        )}

        {/* TRAINING TABLE */}
        {showTrack && (
          <button
            type="button"
            onClick={onTrack}
            className={`${btnBase} bg-blue-600 hover:bg-blue-700`}
          >
            <span>Training Table</span>
          </button>
        )}

        {/* TRAINING TEST (results) */}
        {showTestTrack && (
          <button
            type="button"
            onClick={onTestTrack}
            className={`${btnBase} bg-purple-700 hover:bg-purple-800`}
          >
            <span>Training Test</span>
          </button>
        )}
      </div>
    </div>
  );
}
