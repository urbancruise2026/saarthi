import { pool } from "../../config/mySqlDB.js";
import { ApiError } from "../../utils/ApiError.js";

export const REQUIRED_PASSES = 2;
export const COMPLETE_RATIO = 0.9;

export const mergeRanges = (ranges) => {
  const sorted = ranges.map(([a, b]) => [a, b]).sort((x, y) => x[0] - y[0]);
  const out = [];
  for (const r of sorted) {
    const last = out[out.length - 1];
    if (last && r[0] <= last[1] + 1) last[1] = Math.max(last[1], r[1]);
    else out.push(r);
  }
  return out;
};

// ---------- pass decide karo ----------
const resolvePass = async (conn, employeeId, moduleId, sessionId) => {
  // 1) session pehle se hai -> wahi pass
  const [[sess]] = await conn.execute(
    `SELECT s.pass_id AS passId, p.pass_no AS passNo,
            p.employee_id AS employeeId, p.module_id AS moduleId
     FROM training_video_sessions s
     JOIN training_video_passes p ON p.id = s.pass_id
     WHERE s.id = ?`,
    [sessionId],
  );
  if (sess) {
    if (sess.employeeId !== employeeId || sess.moduleId !== moduleId) {
      throw new ApiError(403, "Invalid session");
    }
    return { passId: sess.passId, passNo: sess.passNo };
  }

  // 2) naya session -> pichla pass dekho
  const [[last]] = await conn.execute(
    `SELECT id, pass_no, completed_at FROM training_video_passes
     WHERE employee_id = ? AND module_id = ?
     ORDER BY pass_no DESC LIMIT 1 FOR UPDATE`,
    [employeeId, moduleId],
  );

  if (last && !last.completed_at) {
    return { passId: last.id, passNo: last.pass_no };
  }

  const passNo = last ? last.pass_no + 1 : 1;
  if (passNo > REQUIRED_PASSES) return null; // sab pass ho chuke

  // INSERT IGNORE: do requests ek saath aayein to duplicate error na aaye
  await conn.execute(
    `INSERT IGNORE INTO training_video_passes (employee_id, module_id, pass_no)
     VALUES (?, ?, ?)`,
    [employeeId, moduleId, passNo],
  );
  const [[row]] = await conn.execute(
    `SELECT id FROM training_video_passes
     WHERE employee_id = ? AND module_id = ? AND pass_no = ?`,
    [employeeId, moduleId, passNo],
  );
  return { passId: row.id, passNo };
};

// ---------- progress save ----------
export const saveProgress = async ({
  employeeId,
  moduleId,
  duration,
  sessionId,
  cleanRanges,
  lastPosition,
  skipCount,
  skippedSeconds,
  seekBackCount,
  wallClockSeconds,
  maxPlaybackRate,
}) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const pass = await resolvePass(conn, employeeId, moduleId, sessionId);
    if (!pass) {
      await conn.rollback();
      return { allDone: true };
    }

    // session: delta add
    await conn.execute(
      `INSERT INTO training_video_sessions
     (id, pass_id, watch_time_seconds, skip_count, skipped_seconds,
      seek_back_count, max_playback_rate, muted_seconds)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?)
   ON DUPLICATE KEY UPDATE
     watch_time_seconds = watch_time_seconds + VALUES(watch_time_seconds),
     skip_count         = skip_count + VALUES(skip_count),
     skipped_seconds    = skipped_seconds + VALUES(skipped_seconds),
     seek_back_count    = seek_back_count + VALUES(seek_back_count),
     max_playback_rate  = GREATEST(max_playback_rate, VALUES(max_playback_rate)),
     muted_seconds      = muted_seconds + VALUES(muted_seconds)`,
      [
        sessionId,
        pass.passId,
        wallClockSeconds,
        skipCount,
        skippedSeconds,
        seekBackCount,
        maxPlaybackRate,
        mutedSeconds,
      ],
    );

    // ranges: purane + naye merge -> replace
    const [old] = await conn.execute(
      `SELECT start_sec, end_sec FROM training_video_ranges WHERE pass_id = ?`,
      [pass.passId],
    );
    const merged = mergeRanges([
      ...old.map((r) => [Number(r.start_sec), Number(r.end_sec)]),
      ...cleanRanges,
    ]);

    await conn.execute(`DELETE FROM training_video_ranges WHERE pass_id = ?`, [
      pass.passId,
    ]);
    // SAHI
    if (merged.length) {
      await conn.query(
        `INSERT INTO training_video_ranges (pass_id, start_sec, end_sec) VALUES ?`,
        [merged.map(([a, b]) => [pass.passId, a, b])], // <- bahar ek aur [ ]
      );
    }
    const watched = merged.reduce((s, [a, b]) => s + (b - a), 0);
    const done = watched / duration >= COMPLETE_RATIO ? 1 : 0;

    await conn.execute(
      `UPDATE training_video_passes
       SET last_position = ?,
           completed_at = IF(? = 1 AND completed_at IS NULL, NOW(), completed_at)
       WHERE id = ?`,
      [lastPosition, done, pass.passId],
    );

    await conn.commit();
    return {
      passNo: pass.passNo,
      watched: Math.round(watched),
      watchedPct: Math.round((watched / duration) * 100),
      completed: !!done,
    };
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
};

// ---------- ek module ka meri progress (resume ke liye) ----------
export const getModulePasses = async (employeeId, moduleId) => {
  const [rows] = await pool.execute(
    `SELECT pass_no AS passNo, last_position AS lastPosition,
            completed_at AS completedAt
     FROM training_video_passes
     WHERE employee_id = ? AND module_id = ?
     ORDER BY pass_no ASC`,
    [employeeId, moduleId],
  );
  return rows;
};

// ---------- sub department ke saare videos ka meri progress (badge ke liye) ----------
export const getMyProgressSummary = async (
  employeeId,
  department,
  subDepartment,
) => {
  const [rows] = await pool.execute(
    `SELECT m.id AS moduleId,
            m.module_key AS moduleKey,
            COUNT(p.completed_at) AS completedPasses,
            COUNT(p.id)           AS startedPasses
     FROM training_modules m
     LEFT JOIN training_video_passes p
       ON p.module_id = m.id AND p.employee_id = ?
     WHERE m.file_type = 'video'
       AND m.category = 'lead_video'
       AND m.department = ?
       AND m.sub_department = ?
     GROUP BY m.id, m.module_key`,
    [employeeId, department, subDepartment],
  );
  return rows.map((r) => ({
    moduleId: r.moduleId,
    moduleKey: r.moduleKey,
    completedPasses: Number(r.completedPasses),
    startedPasses: Number(r.startedPasses),
  }));
};

// ---------- TL / Admin report (view se) ----------
export const getProgressReport = async ({
  employeeId,
  employeeIds, // NEW
  moduleId,
  passNo,
  completed,
  limit = 100,
  offset = 0,
}) => {
  const cond = [];
  const params = [];

  if (employeeId) {
    cond.push("employee_id = ?");
    params.push(employeeId);
  }
  if (employeeIds?.length) {
    // NEW
    cond.push("employee_id IN (?)");
    params.push(employeeIds);
  }
  if (moduleId) {
    cond.push("module_id = ?");
    params.push(moduleId);
  }
  if (passNo) {
    cond.push("pass_no = ?");
    params.push(passNo);
  }
  if (completed === 0 || completed === 1) {
    cond.push("completed = ?");
    params.push(completed);
  }

  const where = cond.length ? `WHERE ${cond.join(" AND ")}` : "";

  // LIMIT/OFFSET ke liye query() use kiya (execute me number issue aata hai)
  const [rows] = await pool.query(
    `SELECT r.*, m.file_name,
          COALESCE(g.real_skipped_sec, 0) AS real_skipped_sec,
          g.watched_ranges,
          COALESCE(s.muted_sec, 0) AS muted_sec
   FROM (SELECT * FROM v_video_pass_report ${where}) r
   LEFT JOIN training_modules m ON m.id = r.module_id
   LEFT JOIN (
     SELECT pass_id,
            MAX(end_sec) - SUM(end_sec - start_sec) AS real_skipped_sec,
            GROUP_CONCAT(CONCAT(ROUND(start_sec), '-', ROUND(end_sec))
                         ORDER BY start_sec) AS watched_ranges
     FROM training_video_ranges
     GROUP BY pass_id
   ) g ON g.pass_id = r.pass_id
   LEFT JOIN (
     SELECT pass_id, SUM(muted_seconds) AS muted_sec
     FROM training_video_sessions
     GROUP BY pass_id
   ) s ON s.pass_id = r.pass_id
   ORDER BY r.employee, r.module_id, r.pass_no
   LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );
  return rows;
};
