import { useEffect, useState, useRef } from "react";
import { useAppDispatch } from "@/hooks/useRedux";
import { StatusBadge } from "@/components/StatusBadge";

import {
  Search,
  Eye,
  Pencil,
  FileEdit,
  MoreVertical,
  UserCheck,
  UserX,
  MoreHorizontal,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { format } from "date-fns";
import { EmployeeStatus } from "@/types";
import { EmployeeDetailModal } from "@/components/EmployeeDetailModal";
import { EmploymentDetails } from "@/components/EmploymentDetails";
import { useSelector } from "react-redux";
import { RootState } from "@/redux/store";
import {
  fetchEmployeesByStatusThunk,
  fetchEmployeesThunk,
  toggleEmployeeActiveThunk,
} from "@/redux/features/userSlice";
import { toast } from "sonner";
import { fetchDepartments } from "@/redux/features/department/departmentSlice";
import { ApprovalPopup } from "@/components/ApprovalPopup";
import AddEmployee from "@/pages/AddEmployee";
import { SkeletonLoader } from "@/components/Loading";
import { Pagination } from "@/components/Pagination/Pagination";
import BranchFilter from "@/components/FilterComponent/BranchFilter";
import DepartmentFilter from "@/components/FilterComponent/DepartmentFilter";
import EmployeeFilter from "@/components/FilterComponent/EmployeeFilter";
import ExpireAllPasswordsButton from "@/components/expireAllPasswords/ExpireAllPasswordsButton";

const formatDate = (date?: string | null) => {
  if (!date) return "-";
  const d = new Date(date);
  if (isNaN(d.getTime())) return "-";
  return format(d, "MMM d, yyyy");
};

export default function Employees() {
  const dispatch = useAppDispatch();

  // ✅ pagination object from Redux (updated slice ke saath)
  const { employees, pagination, loading } = useSelector(
    (state: RootState) => state.user,
  );
  const { departments } = useSelector((state: RootState) => state.department);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [branchFilter, setBranchFilter] = useState("all");
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [employeeFilter, setEmployeeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<EmployeeStatus | "all">(
    "all",
  );

  // ✅ Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [selectedViewId, setSelectedViewId] = useState<number | null>(null);
  const [selectedEmploymentId, setSelectedEmploymentId] = useState<
    number | null
  >(null);
  const [editOnboardingId, setEditOnboardingId] = useState<number | null>(null);

  const [showApprovePopup, setShowApprovePopup] = useState(false);
  const [approvedEmployee, setApprovedEmployee] = useState<any>(null);

  const prevEmployeesRef = useRef(employees);

  const selectedEmployee = selectedViewId
    ? employees.find((e) => e.id === selectedViewId)
    : null;

  // Search debounce: har keypress pe API call na ho
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setCurrentPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [search]);

  // Ek hi fetch, saare filters ke saath
  useEffect(() => {
    dispatch(
      fetchEmployeesThunk({
        page: currentPage,
        limit,
        filters: {
          search: debouncedSearch,
          branchId: branchFilter,
          departmentId: departmentFilter,
          employeeId: employeeFilter,
          status: statusFilter,
        },
      }),
    );
  }, [
    dispatch,
    currentPage,
    limit,
    debouncedSearch,
    branchFilter,
    departmentFilter,
    employeeFilter,
    statusFilter,
  ]);

  const handleBranchChange = (v: string) => {
    setBranchFilter(v);
    setEmployeeFilter("all"); // branch badli to purana employee invalid
    setCurrentPage(1);
  };
  const handleDepartmentChange = (v: string) => {
    setDepartmentFilter(v);
    setCurrentPage(1);
  };
  const handleEmployeeChange = (v: string) => {
    setEmployeeFilter(v);
    setCurrentPage(1);
  };
  const handleStatusChange = (v: EmployeeStatus | "all") => {
    setStatusFilter(v);
    setCurrentPage(1);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handleLimitChange = (newLimit: number) => {
    setLimit(newLimit);
    setCurrentPage(1); // limit change hone par page reset
  };
  const clearFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setBranchFilter("all");
    setDepartmentFilter("all");
    setEmployeeFilter("all");
    setStatusFilter("all");
    setCurrentPage(1);
  };
  useEffect(() => {
    const prevEmployees = prevEmployeesRef.current;
    employees.forEach((emp) => {
      const prevEmp = prevEmployees.find((e) => e.id === emp.id);
      if (
        prevEmp &&
        prevEmp.status !== "approved" &&
        emp.status === "approved"
      ) {
        setApprovedEmployee(emp);
        setShowApprovePopup(true);
        toast.success(`${emp.firstName} ${emp.lastName} approved successfully`);
      }
    });
    prevEmployeesRef.current = employees;
  }, [employees]);

  const handleToggleActive = async (emp: any) => {
    const next: 0 | 1 = Number(emp.is_active) === 1 ? 0 : 1;
    const name = `${emp.firstName ?? ""} ${emp.lastName ?? ""}`.trim();

    if (!window.confirm(`${next ? "Activate" : "Deactivate"} ${name}?`)) return;

    try {
      await dispatch(
        toggleEmployeeActiveThunk({ userId: emp.id, is_active: next }),
      ).unwrap();
      toast.success(`${name} ${next ? "activated" : "deactivated"}`);
    } catch (err: any) {
      toast.error(typeof err === "string" ? err : "Failed to update");
    }
  };
  const filterCls =
    "border-2 border-purple-200 bg-white text-purple-700 hover:bg-purple-50 hover:border-purple-300 focus:ring-2 focus:ring-purple-300";
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Employees</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {pagination?.total ?? employees.length} employees found
          </p>
        </div>
      </div>

      {/* Filters */}
      {/* Filters */}
      <div className="stat-card">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[220px]">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, ID, email..."
              className="w-full pl-9 pr-4 py-2 text-sm rounded-lg border-2 border-border border-purple-200 bg-white focus:outline-none focus:ring-2 focus:ring-ring placeholder:text-purple-700"
            />
          </div>
          <BranchFilter
            value={branchFilter}
            onChange={handleBranchChange}
            className={filterCls}
          />
          <DepartmentFilter
            value={departmentFilter}
            onChange={handleDepartmentChange}
            className={filterCls}
          />
          <EmployeeFilter
            value={employeeFilter}
            onChange={handleEmployeeChange}
            branchId={branchFilter}
            className={filterCls}
          />
          <Select
            value={statusFilter}
            onValueChange={(v) =>
              handleStatusChange(v as EmployeeStatus | "all")
            }
          >
            <SelectTrigger
              className={`w-full sm:w-36 h-10 rounded-xl shadow-sm transition-all ${filterCls}`}
            >
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
              <SelectItem value="resubmitted">Re-Submitted</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
            </SelectContent>
          </Select>
          <button
            onClick={clearFilters}
            className="h-10 px-3 text-sm rounded-xl border-2 border-purple-200 text-purple-600 hover:bg-purple-50 hover:border-purple-300 transition-colors"
          >
            Clear
          </button>
          <ExpireAllPasswordsButton /> {/* 👈 ye line */}
        </div>
      </div>
      {/* Table */}
      <div className="stat-card overflow-hidden p-0">
        <div className="overflow-x-auto overflow-y-auto max-h-[580px]">
          <table className="w-full text-sm">
            <thead className="sticky top-0 z-10">
              <tr className="border-b border-border bg-white shadow-sm">
                <th className="text-left px-4 py-3 text-sm uppercase">
                  Employee
                </th>
                <th className="text-left px-4 py-3 text-sm uppercase hidden md:table-cell">
                  Department
                </th>
                <th className="text-left px-4 py-3 text-sm uppercase hidden lg:table-cell">
                  Designation
                </th>
                <th className="text-left px-4 py-3 text-sm uppercase hidden xl:table-cell">
                  Joining Date
                </th>
                <th className="text-left px-4 py-3 text-sm uppercase">
                  Active
                </th>
                <th className="text-left px-4 py-3 text-sm uppercase">
                  Status
                </th>
                <th className="text-left px-4 py-3 text-sm uppercase">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-4">
                    <SkeletonLoader type="table" />
                  </td>
                </tr>
              ) : employees.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-12 text-center text-muted-foreground"
                  >
                    No employees found.
                  </td>
                </tr>
              ) : (
                employees.map((emp) => (
                  <tr
                    key={emp.id}
                    className="border-b hover:bg-muted/30 cursor-pointer"
                    onClick={() => setSelectedViewId(emp.id)}
                  >
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold text-white"
                          style={{ background: "var(--gradient-primary)" }}
                        >
                          {(emp.firstName?.charAt(0) || "") +
                            (emp.lastName?.charAt(0) || "") || "NA"}
                        </div>
                        <div>
                          <p className="font-medium">
                            {emp.firstName} {emp.lastName}
                          </p>
                          {emp.employeeId && (
                            <p className="text-sm text-muted-foreground">
                              {emp.employeeId}
                            </p>
                          )}
                          {emp.tempId && (
                            <p
                              className={`text-sm text-muted-foreground ${emp.employeeId ? "opacity-50" : "opacity-100"}`}
                            >
                              {emp.tempId}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 hidden md:table-cell">
                      {emp.department_name}
                    </td>
                    <td className="px-4 py-3.5 hidden lg:table-cell">
                      {emp.designation}
                    </td>
                    <td className="px-4 py-3.5 text-sm hidden xl:table-cell">
                      {formatDate(emp.joiningDate)}
                    </td>
                    <td className="px-4 py-3.5">
                      {Number(emp.is_active) === 1 ? (
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700 border border-green-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-green-600" />
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700 border border-red-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-red-600" />
                          Inactive
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={emp.status} />
                    </td>
                    {/* <td
                      className="px-4 py-3"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center gap-2">
                        <button
                          title="View Profile"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedViewId(emp.id);
                          }}
                          className="p-1.5 rounded border bg-green-600 text-white hover:bg-green-700 transition-colors"
                        >
                          <Eye size={15} />
                        </button>
                        <button
                          title="Edit Onboarding Form"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditOnboardingId(emp.id);
                          }}
                          className="p-1.5 rounded border bg-blue-500 text-white hover:bg-blue-600 transition-colors"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          title="Edit Employment Details (HR)"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedEmploymentId(emp.id);
                          }}
                          className="p-1.5 rounded border bg-orange-500 text-white hover:bg-orange-600 transition-colors"
                        >
                          <FileEdit size={15} />
                        </button>
                      </div>
                    </td> */}

                    <td
                      className="px-4 py-3"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            title="Actions"
                            className="w-9 h-9 flex items-center justify-center rounded-lg bg-purple-400 text-white hover:bg-purple-600 transition-colors focus:outline-none"
                          >
                            <MoreHorizontal size={18} />
                          </button>
                        </DropdownMenuTrigger>

                        <DropdownMenuContent
                          align="end"
                          className="w-56 p-1 bg-white border border-gray-100 shadow-lg rounded-xl"
                        >
                          <DropdownMenuItem
                            onClick={() => setSelectedViewId(emp.id)}
                            className="cursor-pointer rounded-lg py-2 gap-2 focus:bg-green-50 focus:text-green-700"
                          >
                            <Eye size={15} className="text-green-600" />
                            View Profile
                          </DropdownMenuItem>

                          <DropdownMenuItem
                            onClick={() => setEditOnboardingId(emp.id)}
                            className="cursor-pointer rounded-lg py-2 gap-2 focus:bg-blue-50 focus:text-blue-700"
                          >
                            <Pencil size={15} className="text-blue-500" />
                            Edit Onboarding Form
                          </DropdownMenuItem>

                          <DropdownMenuItem
                            onClick={() => setSelectedEmploymentId(emp.id)}
                            className="cursor-pointer rounded-lg py-2 gap-2 focus:bg-orange-50 focus:text-orange-700"
                          >
                            <FileEdit size={15} className="text-orange-500" />
                            Edit Employment Details
                          </DropdownMenuItem>

                          <DropdownMenuSeparator className="my-1 bg-gray-100" />

                          {Number(emp.is_active) === 1 ? (
                            <DropdownMenuItem
                              onClick={() => handleToggleActive(emp)}
                              className="cursor-pointer rounded-lg py-2 gap-2 text-red-600 focus:bg-red-50 focus:text-red-700"
                            >
                              <UserX size={15} />
                              Deactivate
                            </DropdownMenuItem>
                          ) : (
                            <DropdownMenuItem
                              onClick={() => handleToggleActive(emp)}
                              className="cursor-pointer rounded-lg py-2 gap-2 text-green-600 focus:bg-green-50 focus:text-green-700"
                            >
                              <UserCheck size={15} />
                              Activate
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* ✅ Tumhara Pagination component — purana wala hata diya */}
        {pagination && (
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
        )}
      </div>

      {selectedEmployee && (
        <EmployeeDetailModal
          employee={selectedEmployee}
          onClose={() => setSelectedViewId(null)}
        />
      )}

      {selectedEmploymentId && (
        <EmploymentDetails
          employeeId={selectedEmploymentId}
          open={true}
          onClose={() => setSelectedEmploymentId(null)}
        />
      )}

      {editOnboardingId && (
        <AddEmployee
          editEmployeeId={editOnboardingId}
          isModal={true}
          onClose={() => setEditOnboardingId(null)}
        />
      )}

      <ApprovalPopup
        open={showApprovePopup}
        employeeName={`${approvedEmployee?.firstName || ""} ${approvedEmployee?.lastName || ""}`}
        onClose={() => setShowApprovePopup(false)}
      />
    </div>
  );
}
