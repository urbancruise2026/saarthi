import { ApiError } from "../../utils/ApiError.js";
import { ApiResponse } from "../../utils/ApiResponse.js";
import { applyRoleBasedFilters } from "../../utils/applyRoleBasedFilters.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { carryForwardLeave } from "./leaveBalance.model.js"; // pehle se bana hua
import {
  getBalancesByYear,
  getCompOffBalances,
  getMonthlyCompOffTaken,
  getMonthlyLeaveTaken,
  getReportEmployees,
} from "./leaveReport.model.js";

const emptyMonths = () => Array(12).fill(0); // index 0 = JAN ... 11 = DEC

const toMonthMap = (rows) => {
  const map = new Map();
  for (const r of rows) {
    if (!map.has(r.employee_id)) map.set(r.employee_id, emptyMonths());
    map.get(r.employee_id)[Number(r.month) - 1] = Number(r.taken);
  }
  return map;
};

const getLeaveReportController = asyncHandler(async (req, res) => {
  const { year, branchId, departmentId, managerId, employeeId, search } =
    req.query;

  const filters = {
    branchId: branchId ? Number(branchId) : undefined,
    departmentId: departmentId ? Number(departmentId) : undefined,
    managerId: managerId ? Number(managerId) : undefined,
    employeeId: employeeId ? Number(employeeId) : undefined,
  };

  // Role ke hisaab se filters override
  applyRoleBasedFilters(filters, req);

  const reportYear = year ? Number(year) : new Date().getFullYear();
  if (Number.isNaN(reportYear)) {
    throw new ApiError(400, "year must be a valid number");
  }

  const employees = await getReportEmployees({
    branchId: filters.branchId || null,
    departmentId: filters.departmentId || null,
    managerId: filters.managerId || null,
    employeeId: filters.employeeId || null,
    search: search || null,
  });

  const ids = employees.map((e) => e.id);

  const [leaveMonthly, compMonthly, balances, compBalances] = await Promise.all(
    [
      getMonthlyLeaveTaken(ids, reportYear),
      getMonthlyCompOffTaken(ids, reportYear),
      getBalancesByYear(ids, reportYear),
      getCompOffBalances(ids),
    ],
  );

  const leaveMap = toMonthMap(leaveMonthly);
  const compMap = toMonthMap(compMonthly);
  const balMap = new Map(balances.map((b) => [b.employee_id, b]));
  const compBalMap = new Map(compBalances.map((c) => [c.employee_id, c]));

  const rows = employees.map((emp) => {
    const b = balMap.get(emp.id);
    const carryForward = Number(b?.carry_forward || 0); // pichle saal se aaya
    const credit = Number(b?.credit || 0);
    const used = Number(b?.used || 0);
    const total = carryForward + credit;
    const compMonths = compMap.get(emp.id) || emptyMonths();

    return {
      employeeId: emp.id,
      employeeCode: emp.employee_code,
      employeeName: emp.employeeName,
      department: emp.department,
      branch: emp.branch_name,
      doj: emp.doj,
      dol: emp.dol,
      months: leaveMap.get(emp.id) || emptyMonths(), // JAN..DEC leave liya
      carryForward,
      credit,
      total,
      used,
      balance: total - used,
      compOff: {
        months: compMonths,
        taken: compMonths.reduce((s, n) => s + n, 0),
        balance: Number(compBalMap.get(emp.id)?.balance || 0),
      },
    };
  });

  // Department-wise grouping (UI me HO / SALES / ADMIN)
  const grouped = rows.reduce((acc, r) => {
    const key = r.department || "OTHERS";
    (acc[key] ||= []).push(r);
    return acc;
  }, {});

  const sum = (key) => rows.reduce((s, r) => s + r[key], 0);

  const result = {
    year: reportYear,
    summary: {
      employees: rows.length,
      carryForward: sum("carryForward"),
      totalCredit: sum("total"),
      leavesUsed: sum("used"),
      balance: sum("balance"),
      compOffBalance: rows.reduce((s, r) => s + r.compOff.balance, 0),
    },
    departments: Object.entries(grouped).map(([name, list]) => ({
      name,
      count: list.length,
      employees: list,
    })),
  };

  return res
    .status(200)
    .json(new ApiResponse(200, result, "Leave report fetched successfully"));
});

// Year end: fromYear ka bacha balance -> fromYear+1 ka opening
const carryForwardController = asyncHandler(async (req, res) => {
  const { year } = req.body;

  if (!year || Number.isNaN(Number(year))) {
    throw new ApiError(400, "year is required");
  }

  const result = await carryForwardLeave(Number(year));

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        result,
        `Leave carried forward to ${result.to_year} successfully`,
      ),
    );
});

export { getLeaveReportController, carryForwardController };
