import { pool } from "../../config/mySqlDB.js";
import { v4 as generateUUID } from "uuid";

export const BATCH_TABLE = "training_uc_batches";
export const BATCH_EMPLOYEE_TABLE = "training_uc_batch_employees";

// Employees yaha se aate hain (access_control wale code jaisa: uc_staff_profile)
export const STAFF_TABLE = "uc_staff_profile";
const STAFF_ID_COL = "id";
// uc_staff_profile me naam firstName + lastName me hai
// COALESCE: firstName/lastName NULL ho to poora naam NULL na ho jaye
const STAFF_NAME_EXPR =
  "TRIM(CONCAT(COALESCE(firstName, ''), ' ', COALESCE(lastName, '')))";

// 1 -> UC-Batch-01, 9 -> UC-Batch-09, 10 -> UC-Batch-10, 100 -> UC-Batch-100
const formatBatchId = (n) => `UC-Batch-${String(n).padStart(2, "0")}`;

const placeholders = (arr) => arr.map(() => "?").join(", ");

// ✅ Dropdown ke liye uc_staff_profile list
export const getStaffOptions = async () => {
  const [rows] = await pool.execute(
    `SELECT ${STAFF_ID_COL} AS id, ${STAFF_NAME_EXPR} AS name
     FROM ${STAFF_TABLE}
     ORDER BY name ASC`,
  );
  return rows;
};

// ✅ Batch + employees ek transaction me
export const createBatchWithEmployees = async ({
  department,
  subDepartment,
  batchName,
  staffIds,
}) => {
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    // Saare staff ids sach me uc_staff_profile me hain?
    const [found] = await conn.execute(
      `SELECT COUNT(*) AS total FROM ${STAFF_TABLE}
       WHERE ${STAFF_ID_COL} IN (${placeholders(staffIds)})`,
      staffIds,
    );
    if (found[0].total !== staffIds.length) {
      const err = new Error("INVALID_STAFF");
      err.code = "INVALID_STAFF";
      throw err;
    }

    // Step 1: row insert -> AUTO_INCREMENT id milti hai
    const [result] = await conn.execute(
      `INSERT INTO ${BATCH_TABLE} (uuid, batch_name, department, sub_department)
       VALUES (?, ?, ?, ?)`,
      [generateUUID(), batchName, department, subDepartment],
    );
    const batchPk = result.insertId;

    // Step 2: usi id se UC-Batch-01, 02, 03... banao
    // (id DB deta hai, isliye 2 log ek saath batch banayein to bhi duplicate nahi hoga)
    const batchId = formatBatchId(batchPk);
    await conn.execute(`UPDATE ${BATCH_TABLE} SET batch_id = ? WHERE id = ?`, [
      batchId,
      batchPk,
    ]);

    // Step 3: employees map karo
    const values = staffIds.map(() => "(?, ?)").join(", ");
    const params = staffIds.flatMap((staffId) => [batchPk, staffId]);
    await conn.execute(
      `INSERT INTO ${BATCH_EMPLOYEE_TABLE} (batch_pk, staff_id) VALUES ${values}`,
      params,
    );

    await conn.commit();
    return batchPk;
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
};

// ✅ Get by id (response format)
export const getBatchById = async (id) => {
  const [rows] = await pool.execute(
    `SELECT
       b.id,
       b.uuid,
       b.batch_id AS batchId,
       b.batch_name AS batchName,
       b.department,
       b.sub_department AS subDepartment,
       b.created_at AS createdAt,
       COUNT(be.id) AS employeesCount
     FROM ${BATCH_TABLE} b
     LEFT JOIN ${BATCH_EMPLOYEE_TABLE} be ON be.batch_pk = b.id
     WHERE b.id = ?
     GROUP BY b.id`,
    [id],
  );
  return rows[0] || null;
};

// ✅ Saare batches (optional filter: department, subDepartment)
export const getAllBatches = async ({ department, subDepartment }) => {
  const conditions = [];
  const params = [];

  if (department) {
    conditions.push("b.department = ?");
    params.push(department);
  }
  if (subDepartment) {
    conditions.push("b.sub_department = ?");
    params.push(subDepartment);
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  const [rows] = await pool.execute(
    `SELECT
       b.id,
       b.batch_id AS batchId,
       b.batch_name AS batchName,
       b.department,
       b.sub_department AS subDepartment,
       b.created_at AS createdAt,
       COUNT(be.id) AS employeesCount
     FROM ${BATCH_TABLE} b
     LEFT JOIN ${BATCH_EMPLOYEE_TABLE} be ON be.batch_pk = b.id
     ${where}
     GROUP BY b.id
     ORDER BY b.id DESC`,
    params,
  );
  return rows;
};

// ✅ Login user ka batch + start date
export const getBatchByStaffId = async (
  staffId,
  { department, subDepartment } = {},
) => {
  const conditions = ["be.staff_id = ?"];
  const params = [staffId];

  if (department) {
    conditions.push("b.department = ?");
    params.push(department);
  }
  if (subDepartment) {
    conditions.push("b.sub_department = ?");
    params.push(subDepartment);
  }

  const [rows] = await pool.execute(
    `SELECT
       b.id,
       b.uuid,
       b.batch_id AS batchId,
       b.batch_name AS batchName,
       b.department,
       b.sub_department AS subDepartment,
       b.created_at AS createdAt,
       DATE_FORMAT(sd.start_date, '%Y-%m-%d') AS startDate
     FROM ${BATCH_EMPLOYEE_TABLE} be
     JOIN ${BATCH_TABLE} b ON b.id = be.batch_pk
     LEFT JOIN training_start_dates sd
       ON sd.batch_id COLLATE utf8mb4_unicode_ci = b.batch_id COLLATE utf8mb4_unicode_ci
      AND sd.department COLLATE utf8mb4_unicode_ci = b.department COLLATE utf8mb4_unicode_ci
      AND sd.sub_department COLLATE utf8mb4_unicode_ci = b.sub_department COLLATE utf8mb4_unicode_ci
     WHERE ${conditions.join(" AND ")}
     ORDER BY b.id DESC
     LIMIT 1`,
    params,
  );
  return rows[0] || null;
};
// ✅ Us batch ke sirf wahi employees jo batch me assign hain
export const getBatchEmployees = async (batchPk) => {
  const [rows] = await pool.execute(
    `SELECT
       s.${STAFF_ID_COL} AS id,
       TRIM(CONCAT(COALESCE(s.firstName, ''), ' ', COALESCE(s.lastName, ''))) AS name
     FROM ${BATCH_EMPLOYEE_TABLE} be
     JOIN ${STAFF_TABLE} s ON s.${STAFF_ID_COL} = be.staff_id
     WHERE be.batch_pk = ?
     ORDER BY name ASC`,
    [batchPk],
  );
  return rows;
};

// ✅ Batch update: fields + employees add/remove (ek transaction me)// ✅ Batch update: fields + employees add/remove (ek transaction me)
export const updateBatchWithEmployees = async ({
  id,
  department,
  subDepartment,
  batchName,
  staffIds,
}) => {
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    // Batch exist karta hai?
    const [batchRows] = await conn.execute(
      `SELECT id, batch_id FROM ${BATCH_TABLE} WHERE id = ?`,
      [id],
    );
    if (batchRows.length === 0) {
      const err = new Error("BATCH_NOT_FOUND");
      err.code = "BATCH_NOT_FOUND";
      throw err;
    }
    const batchCode = batchRows[0].batch_id;

    // Saare staff ids valid hain?
    const [found] = await conn.execute(
      `SELECT COUNT(*) AS total FROM ${STAFF_TABLE}
       WHERE ${STAFF_ID_COL} IN (${placeholders(staffIds)})`,
      staffIds,
    );
    if (found[0].total !== staffIds.length) {
      const err = new Error("INVALID_STAFF");
      err.code = "INVALID_STAFF";
      throw err;
    }

    // Step 1: batch ki fields update
    await conn.execute(
      `UPDATE ${BATCH_TABLE}
       SET batch_name = ?, department = ?, sub_department = ?
       WHERE id = ?`,
      [batchName, department, subDepartment, id],
    );

    // Step 2: start date table ko sync rakho (ek batch = ek hi date row)
    const sameBatch =
      "batch_id COLLATE utf8mb4_unicode_ci = ? COLLATE utf8mb4_unicode_ci";

    // naye department / sub department ki row pehle se hai?
    const [target] = await conn.execute(
      `SELECT 1 FROM training_start_dates
       WHERE ${sameBatch} AND department = ? AND sub_department = ?
       FOR UPDATE`,
      [batchCode, department, subDepartment],
    );

    if (target.length > 0) {
      // hai -> isi batch ki baaki purani rows hata do
      await conn.execute(
        `DELETE FROM training_start_dates
         WHERE ${sameBatch} AND NOT (department = ? AND sub_department = ?)`,
        [batchCode, department, subDepartment],
      );
    } else {
      // nahi hai -> purani row ko naye department me shift karo
      await conn.execute(
        `UPDATE training_start_dates
         SET department = ?, sub_department = ?
         WHERE ${sameBatch}`,
        [department, subDepartment, batchCode],
      );
    }

    // Step 3: employees diff -> jo nikale gaye wo delete, jo naye hain wo insert
    const [existingRows] = await conn.execute(
      `SELECT staff_id FROM ${BATCH_EMPLOYEE_TABLE} WHERE batch_pk = ?`,
      [id],
    );
    const existing = existingRows.map((r) => Number(r.staff_id));

    const toRemove = existing.filter((sid) => !staffIds.includes(sid));
    const toAdd = staffIds.filter((sid) => !existing.includes(sid));

    if (toRemove.length > 0) {
      await conn.execute(
        `DELETE FROM ${BATCH_EMPLOYEE_TABLE}
         WHERE batch_pk = ? AND staff_id IN (${placeholders(toRemove)})`,
        [id, ...toRemove],
      );
    }

    if (toAdd.length > 0) {
      const values = toAdd.map(() => "(?, ?)").join(", ");
      const params = toAdd.flatMap((staffId) => [id, staffId]);
      await conn.execute(
        `INSERT INTO ${BATCH_EMPLOYEE_TABLE} (batch_pk, staff_id) VALUES ${values}`,
        params,
      );
    }

    await conn.commit();
    return id;
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
};
