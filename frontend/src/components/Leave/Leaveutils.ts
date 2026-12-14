export type LeaveStatus = "Pending" | "Approved" | "Rejected";

export interface LeaveRequest {
  id: number;
  uuid: string;
  employee_id: number;
  employeeName: string;
  leave_type: string;
  department: string;
  from_date: string;
  to_date: string;
  total_days: number;
  reason: string | null;
  status: LeaveStatus;
  applied_at: string;
  approved_by: number | null;
  approved_at: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface LeaveFilters {
  employeeId?: number;
  status?: LeaveStatus;
  leaveType?: string;
  fromDate?: string;
  toDate?: string;
  page?: number;
  limit?: number;
}

export interface ApplyLeavePayload {
  leaveType: string;
  fromDate: string;
  toDate: string;
  totalDays: number;
  reason?: string;
}

export interface UpdateLeaveStatusPayload {
  leaveId: number;
  status: "Approved" | "Rejected";
  rejectionReason?: string;
}

export interface Holiday {
  id: string;
  branchId: string;
  name: string;
  date: string;
}

// ---------- Leave Management report ----------
export interface LeaveReportCompOff {
  months: number[]; // index 0 = JAN ... 11 = DEC
  taken: number;
  balance: number;
}

export interface LeaveReportEmployee {
  employeeId: number;
  employeeCode: string | null;
  employeeName: string;
  department: string | null;
  branch: string | null;
  doj: string | null;
  dol: string | null;
  months: number[]; // index 0 = JAN ... 11 = DEC (leave liya)
  carryForward: number;
  credit: number;
  total: number;
  used: number;
  balance: number;
  compOff: LeaveReportCompOff;
}

export interface LeaveReportDepartment {
  name: string;
  count: number;
  employees: LeaveReportEmployee[];
}

export interface LeaveReportSummary {
  employees: number;
  carryForward: number;
  totalCredit: number;
  leavesUsed: number;
  balance: number;
  compOffBalance: number;
}

export interface LeaveReport {
  year: number;
  summary: LeaveReportSummary;
  departments: LeaveReportDepartment[];
}

export interface LeaveReportFilters {
  year?: number;
  branchId?: number | string;
  departmentId?: number | string;
  managerId?: number | string;
  employeeId?: number | string;
  search?: string;
}

// Table ke month headers (index 0 = JAN)
export const MONTH_LABELS = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MAY",
  "JUN",
  "JUL",
  "AUG",
  "SEP",
  "OCT",
  "NOV",
  "DEC",
];

export const LEAVE_TYPES = [
  "Holiday Leaves (HL)",
  "Personal Leaves (PL)",
  "Emergency Leaves (EL)",
  "Comp Off",
  "Annual Leave (AL)",
  "Marriage Leave (ML)",
  "Maternity Leave (MTL)",
  "Paternity Leave (PTL)",
  "Unpaid Leave",
];

export const STATUS_STYLES: Record<LeaveStatus, { bg: string; color: string }> =
  {
    Pending: { bg: "#FEF3C7", color: "#B45309" },
    Approved: { bg: "#DCFCE7", color: "#166534" },
    Rejected: { bg: "#FEE2E2", color: "#B91C1C" },
  };

export const DEFAULT_STATUS_STYLE = { bg: "#E5E7EB", color: "#374151" };

export function normalizeLeaveStatus(raw: unknown): LeaveStatus | null {
  if (typeof raw !== "string") return null;
  const cleaned = raw.trim().toLowerCase();
  switch (cleaned) {
    case "pending":
      return "Pending";
    case "approved":
      return "Approved";
    case "rejected":
      return "Rejected";
    default:
      return null;
  }
}

// Placeholder branches — backend ready hone tak local list.
export const MOCK_BRANCHES = [
  { id: "1", name: "Head Office" },
  { id: "2", name: "Delhi Branch" },
  { id: "3", name: "Mumbai Branch" },
];

// Placeholder company holiday list — backend ready hone tak local mock data.
export const INITIAL_HOLIDAYS: Holiday[] = [
  { id: "H-1", branchId: "1", name: "Republic Day", date: "2026-01-26" },
  { id: "H-2", branchId: "1", name: "Holi", date: "2026-03-04" },
  { id: "H-3", branchId: "1", name: "Independence Day", date: "2026-08-15" },
  { id: "H-4", branchId: "2", name: "Gandhi Jayanti", date: "2026-10-02" },
  { id: "H-5", branchId: "2", name: "Diwali", date: "2026-11-08" },
  { id: "H-6", branchId: "3", name: "Christmas", date: "2026-12-25" },
];

// Tab-wise header content.
export const TAB_CONTENT: Record<string, { title: string; subtitle: string }> =
  {
    leave: {
      title: "Leave Management",
      subtitle: "Apply for leave and track request status",
    },
    assign: {
      title: "Leave Assignment",
      subtitle: "Assign leave directly to an employee",
    },
    holiday: {
      title: "Company Holidays",
      subtitle: "List of official company holidays",
    },
  };
