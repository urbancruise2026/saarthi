import { pool } from "../../config/mySqlDB.js";
import { ApiError } from "../../utils/ApiError.js";

// Current holder = asset_assignments ki wo row jisme returned_date NULL hai.
// NOTE: departments table aur department_name column apne DB se match kar lena.
const ASSET_FROM = `
  FROM assets a
  LEFT JOIN asset_assignments aa
    ON aa.asset_id = a.id AND aa.returned_date IS NULL
  LEFT JOIN uc_staff_profile u ON u.id = aa.employee_id
  LEFT JOIN departments d ON d.id = u.department_id
  LEFT JOIN branches b ON b.id = a.branch_id
`;

// DATE columns ko string me nikalte hain, taaki timezone se date 1 din peeche na ho
const ASSET_SELECT = `
  SELECT
    a.id,
    a.asset_code,
    a.name,
    a.category,
    a.serial_no,
    a.status,
    a.item_condition,
    a.branch_id,
    b.branch_name,
    a.warehouse,
    u.department_id,
    d.department_name AS department,
    aa.employee_id AS assigned_to,
    TRIM(CONCAT(COALESCE(u.firstName,''), ' ', COALESCE(u.lastName,''))) AS assigned_to_name,
    DATE_FORMAT(aa.assigned_date, '%Y-%m-%d') AS assigned_date,
    DATE_FORMAT(a.purchase_date, '%Y-%m-%d') AS purchase_date,
    a.value,
    a.seller,
    a.invoice_no,
    DATE_FORMAT(a.warranty_till, '%Y-%m-%d') AS warranty_till,
    a.remarks,
    a.created_at,
    a.updated_at
  ${ASSET_FROM}
`;

// Sirf ye columns update ho sakte hain.
// status sirf assign, return aur status API se badlega.
export const EDITABLE_COLUMNS = {
  name: "name",
  category: "category",
  serialNo: "serial_no",
  itemCondition: "item_condition",
  branchId: "branch_id",
  warehouse: "warehouse",
  purchaseDate: "purchase_date",
  value: "value",
  seller: "seller",
  invoiceNo: "invoice_no",
  warrantyTill: "warranty_till",
  remarks: "remarks",
};

// Unknown keys (jaise purana department) SQL me na jaayein
const editableKeys = (data) =>
  Object.keys(data).filter((key) => Object.hasOwn(EDITABLE_COLUMNS, key));

// Khali branch / warehouse ko NULL save karte hain
const columnValue = (data, key) => {
  if (key !== "branchId" && key !== "warehouse") return data[key];

  const value = typeof data[key] === "string" ? data[key].trim() : data[key];
  return value || null;
};

// Branch zaroori hai aur branches table me honi chahiye
const assertBranch = async (db, branchId) => {
  if (!branchId) throw new ApiError(400, "Branch is required");

  const [rows] = await db.execute("SELECT id FROM branches WHERE id = ?", [
    branchId,
  ]);

  if (!rows.length) throw new ApiError(404, "Branch not found");
};

const buildConditions = (filters) => {
  const {
    id,
    search,
    category,
    department,
    branchId,
    warehouse,
    departmentId,
    employeeId,
    managerId,
    hodId,
    zonalHeadId,
  } = filters;

  const conditions = ["1 = 1"];
  const params = [];

  const add = (sql, ...values) => {
    conditions.push(sql);
    params.push(...values);
  };

  if (id) add("a.id = ?", id);
  if (category) add("a.category = ?", category);
  // department / departmentId = assigned employee ka department
  if (department) add("d.department_name = ?", department);
  if (branchId) add("a.branch_id = ?", branchId);
  if (warehouse) add("a.warehouse = ?", warehouse);
  if (departmentId) add("u.department_id = ?", departmentId);
  if (employeeId) add("aa.employee_id = ?", employeeId);
  if (managerId) add("(u.manager_id = ? OR u.id = ?)", managerId, managerId);
  if (hodId) add("(u.hod_id = ? OR u.id = ?)", hodId, hodId);
  if (zonalHeadId) {
    add("(u.zonal_head_id = ? OR u.id = ?)", zonalHeadId, zonalHeadId);
  }
  if (search) {
    const like = `%${search}%`;
    add(
      "(a.name LIKE ? OR a.asset_code LIKE ? OR a.serial_no LIKE ? OR a.invoice_no LIKE ? OR a.warehouse LIKE ?)",
      like,
      like,
      like,
      like,
      like,
    );
  }

  return { conditions, params };
};

// Transaction helper
const withTransaction = async (work) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();
    const result = await work(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

// Row lock: do log ek hi asset ek saath assign na kar paayein
const lockAsset = async (connection, id) => {
  const [rows] = await connection.execute(
    "SELECT id, status FROM assets WHERE id = ? FOR UPDATE",
    [id],
  );

  if (!rows.length) throw new ApiError(404, "Asset not found");
  return rows[0];
};

export const createAsset = async (data) =>
  withTransaction(async (connection) => {
    await assertBranch(connection, data.branchId);

    const keys = editableKeys(data);
    const columns = keys.map((key) => EDITABLE_COLUMNS[key]);
    const values = keys.map((key) => columnValue(data, key));

    // Naya asset sirf available ya maintenance ho sakta hai
    columns.push("status");
    values.push(data.status === "maintenance" ? "maintenance" : "available");

    const [result] = await connection.execute(
      `INSERT INTO assets (${columns.join(", ")})
       VALUES (${columns.map(() => "?").join(", ")})`,
      values,
    );

    const assetCode = `AST-${String(result.insertId).padStart(4, "0")}`;

    await connection.execute("UPDATE assets SET asset_code = ? WHERE id = ?", [
      assetCode,
      result.insertId,
    ]);

    return { id: result.insertId, asset_code: assetCode };
  });

export const getAssets = async (filters = {}) => {
  const { status, page = 1, limit = 50 } = filters;
  const { conditions, params } = buildConditions(filters);

  // Summary me status filter nahi lagta, taaki saare tabs ke count dikhein
  const [summaryRows] = await pool.execute(
    `SELECT
       COUNT(*) AS total,
       COALESCE(SUM(a.status = 'available'), 0) AS available,
       COALESCE(SUM(a.status = 'assigned'), 0) AS assigned,
       COALESCE(SUM(a.status = 'maintenance'), 0) AS maintenance,
       COALESCE(SUM(a.value), 0) AS totalValue
     ${ASSET_FROM}
     WHERE ${conditions.join(" AND ")}`,
    params,
  );

  if (status) {
    conditions.push("a.status = ?");
    params.push(status);
  }

  // LIMIT/OFFSET me ? se mysql2 execute error de sakta hai,
  // isliye validated integers directly lagaye hain
  const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 50, 1), 500);
  const safePage = Math.max(parseInt(page, 10) || 1, 1);

  const [rows] = await pool.execute(
    `${ASSET_SELECT}
     WHERE ${conditions.join(" AND ")}
     ORDER BY a.id DESC
     LIMIT ${safeLimit} OFFSET ${(safePage - 1) * safeLimit}`,
    params,
  );

  const summary = Object.fromEntries(
    Object.entries(summaryRows[0]).map(([key, val]) => [key, Number(val)]),
  );

  return {
    data: rows,
    summary,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total: status ? summary[status] : summary.total,
    },
  };
};

export const getAssetById = async (filters) => {
  const { conditions, params } = buildConditions(filters);

  const [rows] = await pool.execute(
    `${ASSET_SELECT} WHERE ${conditions.join(" AND ")}`,
    params,
  );

  return rows[0] || null;
};

export const updateAsset = async (id, data) => {
  const keys = editableKeys(data);
  if (!keys.length) throw new ApiError(400, "Nothing to update");

  if (keys.includes("branchId")) await assertBranch(pool, data.branchId);

  const setClause = keys.map((key) => `${EDITABLE_COLUMNS[key]} = ?`);

  const [result] = await pool.execute(
    `UPDATE assets SET ${setClause.join(", ")} WHERE id = ?`,
    [...keys.map((key) => columnValue(data, key)), id],
  );

  return result;
};

export const updateAssetStatus = async ({ id, status, remarks }) =>
  withTransaction(async (connection) => {
    const asset = await lockAsset(connection, id);

    if (asset.status === "assigned") {
      throw new ApiError(409, "Asset is assigned. Return it first");
    }

    await connection.execute(
      "UPDATE assets SET status = ?, remarks = COALESCE(?, remarks) WHERE id = ?",
      [status, remarks, id],
    );

    return { id: asset.id, status };
  });

export const assignAsset = async ({ id, employeeId, assignedDate, remarks }) =>
  withTransaction(async (connection) => {
    const asset = await lockAsset(connection, id);

    if (asset.status !== "available") {
      throw new ApiError(409, `Asset is currently ${asset.status}`);
    }

    const [employees] = await connection.execute(
      "SELECT id FROM uc_staff_profile WHERE id = ? AND is_active = 1",
      [employeeId],
    );

    if (!employees.length) {
      throw new ApiError(404, "Active employee not found");
    }

    await connection.execute(
      "UPDATE assets SET status = 'assigned', warehouse = NULL WHERE id = ?",
      [id],
    );

    const [history] = await connection.execute(
      `INSERT INTO asset_assignments
         (asset_id, employee_id, assigned_date, remarks)
       VALUES (?, ?, ?, ?)`,
      [id, employeeId, assignedDate, remarks],
    );

    return { assignmentId: history.insertId, assetId: asset.id, employeeId };
  });

export const returnAsset = async ({
  id,
  returnedDate,
  status,
  itemCondition,
  remarks,
}) =>
  withTransaction(async (connection) => {
    const asset = await lockAsset(connection, id);

    if (asset.status !== "assigned") {
      throw new ApiError(409, "Asset is not assigned to anyone");
    }

    const [open] = await connection.execute(
      `SELECT employee_id,
              DATE_FORMAT(assigned_date, '%Y-%m-%d') AS assigned_date
       FROM asset_assignments
       WHERE asset_id = ? AND returned_date IS NULL
       FOR UPDATE`,
      [id],
    );
    const current = open[0];

    if (current?.assigned_date && returnedDate < current.assigned_date) {
      throw new ApiError(400, "returnedDate cannot be before assigned date");
    }

    await connection.execute(
      `UPDATE asset_assignments
       SET returned_date = ?,
           remarks = CONCAT_WS(' | ', remarks, ?)
       WHERE asset_id = ? AND returned_date IS NULL`,
      [returnedDate, remarks, id],
    );

    await connection.execute(
      `UPDATE assets
       SET status = ?,
           item_condition = COALESCE(?, item_condition)
       WHERE id = ?`,
      [status, itemCondition, id],
    );

    return {
      assetId: asset.id,
      returnedFrom: current?.employee_id ?? null,
      status,
    };
  });

export const getAssignmentHistory = async ({ assetId, employeeId }) => {
  const conditions = [];
  const params = [];

  if (assetId) {
    conditions.push("h.asset_id = ?");
    params.push(assetId);
  }
  if (employeeId) {
    conditions.push("h.employee_id = ?");
    params.push(employeeId);
  }

  const [rows] = await pool.execute(
    `SELECT
       h.id,
       h.asset_id,
       a.asset_code,
       a.name AS asset_name,
       h.employee_id,
       TRIM(CONCAT(COALESCE(u.firstName,''), ' ', COALESCE(u.lastName,''))) AS employee_name,
       DATE_FORMAT(h.assigned_date, '%Y-%m-%d') AS assigned_date,
       DATE_FORMAT(h.returned_date, '%Y-%m-%d') AS returned_date,
       h.remarks
     FROM asset_assignments h
     JOIN assets a ON a.id = h.asset_id
     LEFT JOIN uc_staff_profile u ON u.id = h.employee_id
     ${conditions.length ? `WHERE ${conditions.join(" AND ")}` : ""}
     ORDER BY h.assigned_date DESC, h.id DESC`,
    params,
  );

  return rows;
};

export const deleteAsset = async (id) =>
  withTransaction(async (connection) => {
    const asset = await lockAsset(connection, id);

    if (asset.status === "assigned") {
      throw new ApiError(409, "Assigned asset cannot be deleted");
    }

    // ON DELETE CASCADE: is asset ki history bhi delete ho jayegi
    await connection.execute("DELETE FROM assets WHERE id = ?", [id]);

    return { id: asset.id };
  });
