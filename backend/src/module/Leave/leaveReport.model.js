import { pool } from "../../config/mySqlDB.js";
import { COMP_OFF_CODE } from "./leave.service.js";

const placeholders = (arr) => arr.map(() => "?").join(",");

/* 1) Employees (filters ke saath) */
export const getReportEmployees = async ({
  branchId = null,
  departmentId = null,
  managerId = null,
  employeeId = null,
  search = null,
} = {}) => {
  try {
    const where = ["e.is_active = 1"];
    const params = [];

    if (branchId) {
      where.push("se.branch_id = ?");
      params.push(branchId);
    }
    if (departmentId) {
      where.push("e.department_id = ?");
      params.push(departmentId);
    }
    if (managerId) {
      where.push("(e.manager_id = ? OR e.id = ?)");
      params.push(managerId, managerId);
    }
    if (employeeId) {
      where.push("e.id = ?");
      params.push(employeeId);
    }
    if (search) {
      where.push("CONCAT_WS(' ', e.first_name, e.last_name) LIKE ?");
      params.push(`%${search}%`);
    }

    // NOTE: leaving date ka column (se.leaving_date) apne table ke hisaab se check kar lena
    const [rows] = await pool.execute(
      `SELECT e.id,
              e.employee_id AS employee_code,
              CONCAT_WS(' ', e.first_name, e.last_name) AS employeeName,
              d.department_name AS department,
              b.branch_name,
              se.joining_date AS doj,
              NULL AS dol
         FROM uc_staff e
         LEFT JOIN uc_staff_employment se ON se.staff_id = e.id
         LEFT JOIN branches b ON b.id = se.branch_id
         LEFT JOIN departments d ON d.id = e.department_id
        WHERE ${where.join(" AND ")}
        ORDER BY d.department_name, e.first_name`,
      params,
    );
    return rows;
  } catch (error) {
    console.error("getReportEmployees error:", error);
    throw error;
  }
};

/* 2) Paid leave month-wise: approved applications, leave ke from_date ke mahine me
      (comp off alag, niche) */
export const getMonthlyLeaveTaken = async (employeeIds, year) => {
  if (!employeeIds.length) return [];
  try {
    const [rows] = await pool.execute(
      `SELECT a.employee_id, MONTH(a.from_date) AS month, SUM(a.total_days) AS taken
         FROM leave_applications a
         JOIN leave_types lt ON lt.id = a.leave_type_id
        WHERE a.status = 'APPROVED'
          AND lt.leave_code <> ?
          AND YEAR(a.from_date) = ?
          AND a.employee_id IN (${placeholders(employeeIds)})
        GROUP BY a.employee_id, MONTH(a.from_date)`,
      [COMP_OFF_CODE, year, ...employeeIds],
    );
    return rows;
  } catch (error) {
    console.error("getMonthlyLeaveTaken error:", error);
    throw error;
  }
};

/* 3) Comp off liya hua month-wise */
export const getMonthlyCompOffTaken = async (employeeIds, year) => {
  if (!employeeIds.length) return [];
  try {
    const [rows] = await pool.execute(
      `SELECT a.employee_id, MONTH(a.from_date) AS month, SUM(a.total_days) AS taken
         FROM leave_applications a
         JOIN leave_types lt ON lt.id = a.leave_type_id
        WHERE a.status = 'APPROVED'
          AND lt.leave_code = ?
          AND YEAR(a.from_date) = ?
          AND a.employee_id IN (${placeholders(employeeIds)})
        GROUP BY a.employee_id, MONTH(a.from_date)`,
      [COMP_OFF_CODE, year, ...employeeIds],
    );
    return rows;
  } catch (error) {
    console.error("getMonthlyCompOffTaken error:", error);
    throw error;
  }
};

/* 4) Balances: carry forward (opening) / credit / used (leave_balances) */
export const getBalancesByYear = async (employeeIds, year) => {
  if (!employeeIds.length) return [];
  try {
    const [rows] = await pool.execute(
      `SELECT employee_id,
              SUM(opening_balance) AS carry_forward,
              SUM(credited)        AS credit,
              SUM(used)            AS used
         FROM leave_balances
        WHERE year = ?
          AND employee_id IN (${placeholders(employeeIds)})
        GROUP BY employee_id`,
      [year, ...employeeIds],
    );
    return rows;
  } catch (error) {
    console.error("getBalancesByYear error:", error);
    throw error;
  }
};

/* 5) Comp off balance (comp_offs table, status = Available) */
export const getCompOffBalances = async (employeeIds) => {
  if (!employeeIds.length) return [];
  try {
    const [rows] = await pool.execute(
      `SELECT employee_id, SUM(days) AS balance
         FROM comp_offs
        WHERE status = 'Available'
          AND employee_id IN (${placeholders(employeeIds)})
        GROUP BY employee_id`,
      employeeIds,
    );
    return rows;
  } catch (error) {
    console.error("getCompOffBalances error:", error);
    throw error;
  }
};
