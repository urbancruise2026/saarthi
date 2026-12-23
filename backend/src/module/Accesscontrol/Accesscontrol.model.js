import { pool } from "../../config/mySqlDB.js";

// ==============================
// GET employee's access control
// by employee_id
// ==============================
export const getAccessControlByEmployeeId = async (employeeId) => {
  const [rows] = await pool.query(
    `SELECT 
       ac.id,
       ac.employee_id,
       ac.department_id,
       ac.subdepartment_id,
       ac.reporting_manager_id,
       ac.created_at,
       ac.updated_at,
       GROUP_CONCAT(DISTINCT acr.region_id) as region_ids,
       GROUP_CONCAT(DISTINCT acz.zone_id)   as zone_ids,
       GROUP_CONCAT(DISTINCT acc.city_id)   as city_ids
     FROM access_control ac
     LEFT JOIN access_control_regions acr ON acr.access_control_id = ac.id
     LEFT JOIN access_control_zones   acz ON acz.access_control_id = ac.id
     LEFT JOIN access_control_cities  acc ON acc.access_control_id = ac.id
     WHERE ac.employee_id = ?
     GROUP BY ac.id`,
    [employeeId],
  );

  if (!rows[0]) return null;

  const row = rows[0];
  return {
    ...row,
    region_ids: row.region_ids ? row.region_ids.split(",").map(Number) : [],
    zone_ids: row.zone_ids ? row.zone_ids.split(",").map(Number) : [],
    city_ids: row.city_ids ? row.city_ids.split(",").map(Number) : [],
  };
};

// ==============================
// GET ALL access controls
// with employee, dept, role names
// ==============================
const toIdArray = (val) => {
  if (val === undefined || val === null || val === "") return [];
  const arr = Array.isArray(val) ? val : String(val).split(",");
  return arr
    .map((v) => Number(String(v).trim()))
    .filter((n) => Number.isInteger(n) && n > 0);
};

const MAX_LIMIT = 200;

export const getAllAccess = async (filters = {}) => {
  // ---------- Pagination params ----------
  const page = Math.max(1, parseInt(filters.page, 10) || 1);
  const limit = Math.min(
    MAX_LIMIT,
    Math.max(1, parseInt(filters.limit, 10) || 10),
  );
  const offset = (page - 1) * limit;

  // role_id column check (same as before)
  let hasRoleIdColumn = false;
  try {
    await pool.query(`SELECT role_id FROM access_control LIMIT 1`);
    hasRoleIdColumn = true;
  } catch (e) {
    console.log(
      "role_id column not in access_control table, will get from users table",
    );
  }

  const roleIdCol = hasRoleIdColumn ? "ac.role_id" : "e.role_id";

  // ---------- Filters ----------
  // EXISTS use kiya hai taaki GROUP_CONCAT me us employee ki saari
  // regions/zones/cities dikhti rahein (sirf filtered wali nahi).
  const where = [];
  const params = [];

  const employeeIds = toIdArray(filters.employee_ids);
  const departmentIds = toIdArray(filters.department_ids);
  const subDepartmentIds = toIdArray(filters.subdepartment_ids);
  const roleIds = toIdArray(filters.role_ids);
  const regionIds = toIdArray(filters.region_ids);
  const zoneIds = toIdArray(filters.zone_ids);
  const cityIds = toIdArray(filters.city_ids);
  const search = String(filters.search ?? "").trim();

  if (employeeIds.length) {
    where.push(`ac.employee_id IN (?)`);
    params.push(employeeIds);
  }
  if (departmentIds.length) {
    where.push(`ac.department_id IN (?)`);
    params.push(departmentIds);
  }
  if (subDepartmentIds.length) {
    where.push(`ac.subdepartment_id IN (?)`);
    params.push(subDepartmentIds);
  }
  if (roleIds.length) {
    where.push(`${roleIdCol} IN (?)`);
    params.push(roleIds);
  }
  if (regionIds.length) {
    where.push(
      `EXISTS (SELECT 1 FROM access_control_regions x
               WHERE x.access_control_id = ac.id AND x.region_id IN (?))`,
    );
    params.push(regionIds);
  }
  if (zoneIds.length) {
    where.push(
      `EXISTS (SELECT 1 FROM access_control_zones x
               WHERE x.access_control_id = ac.id AND x.zone_id IN (?))`,
    );
    params.push(zoneIds);
  }
  if (cityIds.length) {
    // multiple city select: koi bhi ek city match ho to row aayegi
    where.push(
      `EXISTS (SELECT 1 FROM access_control_cities x
               WHERE x.access_control_id = ac.id AND x.city_id IN (?))`,
    );
    params.push(cityIds);
  }
  if (search) {
    where.push(
      `(CONCAT(e.firstName, ' ', e.lastName) LIKE ? OR e.aliasName LIKE ?)`,
    );
    params.push(`%${search}%`, `%${search}%`);
  }

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

  // ---------- Total count (filters ke baad) ----------
  // Count me sirf wahi join chahiye jo WHERE me use hota hai (employee).
  const countQuery = `SELECT COUNT(*) AS total
     FROM access_control ac
     LEFT JOIN uc_staff_profile e ON e.id = ac.employee_id
     ${whereSql}`;

  const [countRows] = await pool.query(countQuery, params);
  const total = Number(countRows[0]?.total || 0);
  const totalPages = Math.max(1, Math.ceil(total / limit));

  // ---------- Page data ----------
  // GROUP BY ac.id ke baad LIMIT lagta hai, to per-row (per-assignment)
  // pagination sahi chalti hai, join ke duplicates se count nahi bigadta.
  const query = `SELECT 
       ac.id,
       ac.employee_id,
       CONCAT(e.firstName, ' ', e.lastName)  AS employee_name,
       e.aliasName                           AS alias_name,
       ac.department_id,
       d.department_name,
       ac.subdepartment_id,
       sd.subDepartment_name                 AS subdepartment_name,
       ${roleIdCol}                          AS role_id,
       r.role_name,
       ac.reporting_manager_id,
       CONCAT(m.firstName, ' ', m.lastName)  AS manager_name,
       ac.created_at,
       ac.updated_at,
       GROUP_CONCAT(DISTINCT acr.region_id   ORDER BY acr.region_id) AS region_ids,
GROUP_CONCAT(DISTINCT rg.region_name  ORDER BY rg.id)         AS region_names,
GROUP_CONCAT(DISTINCT acz.zone_id     ORDER BY acz.zone_id)   AS zone_ids,
GROUP_CONCAT(DISTINCT z.zone_name     ORDER BY z.id)          AS zone_names,
GROUP_CONCAT(DISTINCT acc.city_id     ORDER BY acc.city_id)   AS city_ids,
GROUP_CONCAT(DISTINCT ct.city_name    ORDER BY ct.id)         AS city_names
     FROM access_control ac
     LEFT JOIN uc_staff_profile       e   ON e.id  = ac.employee_id
     LEFT JOIN departments            d   ON d.id  = ac.department_id
     LEFT JOIN sub_department         sd  ON sd.id = ac.subdepartment_id
     LEFT JOIN roles                  r   ON r.id  = ${roleIdCol}
     LEFT JOIN uc_staff_profile       m   ON m.id  = ac.reporting_manager_id
     LEFT JOIN access_control_regions acr ON acr.access_control_id = ac.id
     LEFT JOIN regions                rg  ON rg.id = acr.region_id
     LEFT JOIN access_control_zones   acz ON acz.access_control_id = ac.id
     LEFT JOIN zones                  z   ON z.id  = acz.zone_id
     LEFT JOIN access_control_cities  acc ON acc.access_control_id = ac.id
     LEFT JOIN city                   ct  ON ct.id = acc.city_id
     ${whereSql}
     GROUP BY ac.id
     ORDER BY ac.created_at DESC, ac.id DESC
     LIMIT ? OFFSET ?`;

  const [rows] = await pool.query(query, [...params, limit, offset]);

  const data = rows.map((row) => ({
    ...row,
    region_ids: row.region_ids ? row.region_ids.split(",").map(Number) : [],
    region_names: row.region_names ? row.region_names.split(",") : [],
    zone_ids: row.zone_ids ? row.zone_ids.split(",").map(Number) : [],
    zone_names: row.zone_names ? row.zone_names.split(",") : [],
    city_ids: row.city_ids ? row.city_ids.split(",").map(Number) : [],
    city_names: row.city_names ? row.city_names.split(",") : [],
  }));

  return {
    data,
    pagination: {
      total,
      totalPages,
      page,
      limit,
      hasPrevPage: page > 1,
      hasNextPage: page < totalPages,
    },
  };
};

// ==============================
// INSERT ACCESS CONTROL
// ==============================
export const insertAccessControl = async (payload) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const {
      employee_id,
      department_id,
      subdepartment_id,
      role_id,
      reporting_manager_id,
      region_ids = [],
      zone_ids = [],
      city_ids = [],
    } = payload;

    // Step 1: Main row (without location - only employee & department info)
    const [result] = await connection.query(
      `INSERT INTO access_control
         (employee_id, department_id, subdepartment_id, reporting_manager_id)
       VALUES (?, ?, ?, ?)`,
      [employee_id, department_id, subdepartment_id, reporting_manager_id],
    );

    const ac_id = result.insertId;

    // Step 2: Regions
    if (region_ids.length > 0) {
      await connection.query(
        `INSERT INTO access_control_regions (access_control_id, region_id) VALUES ?`,
        [region_ids.map((rid) => [ac_id, rid])],
      );
    }

    // Step 3: Zones
    if (zone_ids.length > 0) {
      await connection.query(
        `INSERT INTO access_control_zones (access_control_id, zone_id) VALUES ?`,
        [zone_ids.map((zid) => [ac_id, zid])],
      );
    }

    // Step 4: Cities
    if (city_ids.length > 0) {
      await connection.query(
        `INSERT INTO access_control_cities (access_control_id, city_id) VALUES ?`,
        [city_ids.map((cid) => [ac_id, cid])],
      );
    }

    await connection.commit();
    return ac_id;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

// ==============================
// UPDATE ACCESS CONTROL
// ==============================
export const updateAccessControl = async (ac_id, payload) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const {
      employee_id,
      department_id,
      subdepartment_id,
      reporting_manager_id,
      region_ids = [],
      zone_ids = [],
      city_ids = [],
    } = payload;

    // Duplicate ids hata do (unique key uq_ac_region jaisi keys ke liye safe)
    const uniq = (arr) => [...new Set(arr)];
    const regionIds = uniq(region_ids);
    const zoneIds = uniq(zone_ids);
    const cityIds = uniq(city_ids);

    // Step 1: Update main row (without location - only employee & department info)
    await connection.query(
      `UPDATE access_control
       SET employee_id = ?, department_id = ?, subdepartment_id = ?,
           reporting_manager_id = ?
       WHERE id = ?`,
      [
        employee_id,
        department_id,
        subdepartment_id,
        reporting_manager_id,
        ac_id,
      ],
    );

    // Step 2: Delete old mappings
    await connection.query(
      `DELETE FROM access_control_regions WHERE access_control_id = ?`,
      [ac_id],
    );
    await connection.query(
      `DELETE FROM access_control_zones   WHERE access_control_id = ?`,
      [ac_id],
    );
    await connection.query(
      `DELETE FROM access_control_cities  WHERE access_control_id = ?`,
      [ac_id],
    );

    // Step 3: Re-insert (sirf EK baar)
    if (regionIds.length > 0) {
      await connection.query(
        `INSERT INTO access_control_regions (access_control_id, region_id) VALUES ?`,
        [regionIds.map((rid) => [ac_id, rid])],
      );
    }
    if (zoneIds.length > 0) {
      await connection.query(
        `INSERT INTO access_control_zones (access_control_id, zone_id) VALUES ?`,
        [zoneIds.map((zid) => [ac_id, zid])],
      );
    }
    if (cityIds.length > 0) {
      await connection.query(
        `INSERT INTO access_control_cities (access_control_id, city_id) VALUES ?`,
        [cityIds.map((cid) => [ac_id, cid])],
      );
    }

    await connection.commit();
    return true;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};
// ==============================
// DELETE ACCESS CONTROL
// ==============================
export const deleteAccessControl = async (ac_id) => {
  // CASCADE se child tables automatically delete hongi
  await pool.query(`DELETE FROM access_control WHERE id = ?`, [ac_id]);
  return true;
};

export const getFullHierarchy = async () => {
  const [rows] = await pool.query(`
    SELECT
      r.id  AS region_id, r.region_name,
      z.id  AS zone_id,   z.zone_name,
      ci.id AS city_id,   ci.city_name
    FROM regions r
    LEFT JOIN zones z ON z.region_id = r.id
    LEFT JOIN city ci ON ci.zone_id = z.id
    ORDER BY r.region_name, z.zone_name, ci.city_name
  `);

  const regions = new Map();

  for (const row of rows) {
    if (!regions.has(row.region_id)) {
      regions.set(row.region_id, {
        id: row.region_id,
        region_name: row.region_name,
        zones: new Map(),
      });
    }
    const region = regions.get(row.region_id);

    if (!row.zone_id) continue;
    if (!region.zones.has(row.zone_id)) {
      region.zones.set(row.zone_id, {
        id: row.zone_id,
        zone_name: row.zone_name,
        cities: [],
      });
    }
    const zone = region.zones.get(row.zone_id);

    if (row.city_id) {
      zone.cities.push({ id: row.city_id, city_name: row.city_name });
    }
  }

  return [...regions.values()].map((r) => ({
    ...r,
    zones: [...r.zones.values()],
  }));
};
