import { pool } from "../../config/mySqlDB.js";

const TypingModel = {
  // multiple rows ek saath insert (HR manual entry)
  async createMany(subDepartment, trainingDay, entries) {
    const values = entries.map((e) => [
      subDepartment,
      trainingDay,
      e.date,
      e.day,
      e.time,
      e.score,
      "manual",
    ]);

    const sql = `
      INSERT INTO typing_scores
        (sub_department, training_day, entry_date, day_name, entry_time, score, source)
      VALUES ?
    `;
    const [result] = await pool.query(sql, [values]);
    return result;
  },

  // employee ka typing test khatam hone par score automatic save
  async createOne({
    employeeId,
    batchId,
    subDepartment,
    trainingDay,
    date,
    day,
    time,
    score,
    accuracy,
    durationSeconds,
  }) {
    const sql = `
      INSERT INTO typing_scores
        (employee_id, batch_id, sub_department, training_day,
         entry_date, day_name, entry_time, score,
         accuracy, duration_seconds, source)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'auto')
    `;
    const [result] = await pool.query(sql, [
      employeeId,
      batchId ?? null,
      subDepartment,
      trainingDay,
      date,
      day,
      time,
      score,
      accuracy,
      durationSeconds,
    ]);
    return result;
  },

  // employeeId diya to sirf us employee ke scores, nahi to sabke
  async getByDay(subDepartment, trainingDay, employeeId = null) {
    const where = ["sub_department = ?", "training_day = ?"];
    const params = [subDepartment, trainingDay];

    if (employeeId) {
      where.push("employee_id = ?");
      params.push(employeeId);
    }

    const sql = `
      SELECT id,
             employee_id,
             DATE_FORMAT(entry_date, '%Y-%m-%d') AS date,
             day_name AS day,
             TIME_FORMAT(entry_time, '%H:%i')    AS time,
             score,
             accuracy,
             duration_seconds,
             source
      FROM typing_scores
      WHERE ${where.join(" AND ")}
      ORDER BY entry_date DESC, entry_time DESC
    `;
    const [rows] = await pool.query(sql, params);
    return rows;
  },

  async deleteById(id, employeeId) {
    const [result] = await pool.query(
      "DELETE FROM typing_scores WHERE id = ? AND employee_id = ?",
      [id, employeeId],
    );
    return result;
  },

  // batch ke employees ke saare auto typing scores
  async getByEmployees(subDepartment, employeeIds) {
    const sql = `
      SELECT id,
             employee_id,
             training_day,
             DATE_FORMAT(entry_date, '%Y-%m-%d') AS date,
             day_name AS day,
             TIME_FORMAT(entry_time, '%H:%i')    AS time,
             score,
             accuracy,
             duration_seconds
      FROM typing_scores
      WHERE sub_department = ?
        AND employee_id IN (?)
        AND source = 'auto'
      ORDER BY employee_id, entry_date DESC, entry_time DESC
    `;
    const [rows] = await pool.query(sql, [subDepartment, employeeIds]);
    return rows;
  },
};

export default TypingModel;
