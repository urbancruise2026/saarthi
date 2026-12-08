// import { pool } from "../../config/mySqlDB.js";

// /* ---------- QUESTIONS + SETTINGS ---------- */
// export const getTestQuestions = async ({
//   department,
//   subDepartment,
//   moduleKey,
// }) => {
//   const [rows] = await pool.query(
//     `SELECT id, question_text AS text
//      FROM training_test_questions
//      WHERE department = ? AND sub_department = ? AND module_key = ?
//      ORDER BY sort_order, id`,
//     [department, subDepartment, moduleKey],
//   );
//   return rows;
// };

// export const getTestDuration = async ({
//   department,
//   subDepartment,
//   moduleKey,
// }) => {
//   const [rows] = await pool.query(
//     `SELECT duration_minutes FROM training_test_settings
//      WHERE department = ? AND sub_department = ? AND module_key = ? LIMIT 1`,
//     [department, subDepartment, moduleKey],
//   );
//   return rows[0]?.duration_minutes ?? null;
// };

// // Questions UPDATE/INSERT/DELETE (id na badle) + duration upsert, ek transaction me
// export const replaceTestQuestions = async ({
//   department,
//   subDepartment,
//   moduleKey,
//   questions,
//   durationMinutes,
// }) => {
//   const conn = await pool.getConnection();
//   try {
//     await conn.beginTransaction();

//     const [existing] = await conn.query(
//       `SELECT id FROM training_test_questions
//        WHERE department = ? AND sub_department = ? AND module_key = ?
//        ORDER BY sort_order, id`,
//       [department, subDepartment, moduleKey],
//     );

//     for (let i = 0; i < questions.length && i < existing.length; i++) {
//       await conn.query(
//         `UPDATE training_test_questions SET question_text = ?, sort_order = ? WHERE id = ?`,
//         [questions[i], i + 1, existing[i].id],
//       );
//     }

//     if (questions.length > existing.length) {
//       const values = questions
//         .slice(existing.length)
//         .map((q, i) => [
//           department,
//           subDepartment,
//           moduleKey,
//           q,
//           existing.length + i + 1,
//         ]);
//       await conn.query(
//         `INSERT INTO training_test_questions
//          (department, sub_department, module_key, question_text, sort_order)
//          VALUES ?`,
//         [values],
//       );
//     }

//     if (existing.length > questions.length) {
//       const removeIds = existing.slice(questions.length).map((r) => r.id);
//       await conn.query(`DELETE FROM training_test_questions WHERE id IN (?)`, [
//         removeIds,
//       ]);
//     }

//     await conn.query(
//       `INSERT INTO training_test_settings (department, sub_department, module_key, duration_minutes)
//        VALUES (?, ?, ?, ?)
//        ON DUPLICATE KEY UPDATE duration_minutes = VALUES(duration_minutes)`,
//       [department, subDepartment, moduleKey, durationMinutes],
//     );

//     await conn.commit();
//     return { count: questions.length, durationMinutes };
//   } catch (err) {
//     await conn.rollback();
//     throw err;
//   } finally {
//     conn.release();
//   }
// };

// /* ---------- ATTEMPTS ---------- */
// // elapsed_seconds DB ke apne NOW() se nikalta hai -> timezone ka jhanjhat nahi
// export const getAttempt = async ({
//   employeeId,
//   department,
//   subDepartment,
//   moduleKey,
// }) => {
//   const [rows] = await pool.query(
//     `SELECT id, status, started_at, submitted_at,
//             TIMESTAMPDIFF(SECOND, started_at, NOW()) AS elapsed_seconds
//      FROM training_test_attempts
//      WHERE employee_id = ? AND department = ? AND sub_department = ? AND module_key = ?
//      LIMIT 1`,
//     [employeeId, department, subDepartment, moduleKey],
//   );
//   return rows[0] ?? null;
// };

// // UNIQUE key + INSERT IGNORE: do tab se ek saath start karne par bhi ek hi attempt banega
// export const createAttempt = async (p) => {
//   await pool.query(
//     `INSERT IGNORE INTO training_test_attempts
//      (employee_id, department, sub_department, module_key, started_at, status)
//      VALUES (?, ?, ?, ?, NOW(), 'in_progress')`,
//     [p.employeeId, p.department, p.subDepartment, p.moduleKey],
//   );
//   return getAttempt(p);
// };

// // Attempt ko final karo (submitted / auto_submitted) + answers save. Sirf ek hi baar chalega.
// export const finalizeAttempt = async ({
//   attemptId,
//   employeeId,
//   department,
//   subDepartment,
//   moduleKey,
//   rows, // [{ questionId, question, answer }]
//   status,
// }) => {
//   const conn = await pool.getConnection();
//   try {
//     await conn.beginTransaction();

//     const [locked] = await conn.query(
//       `SELECT status FROM training_test_attempts WHERE id = ? FOR UPDATE`,
//       [attemptId],
//     );
//     if (!locked.length || locked[0].status !== "in_progress") {
//       await conn.rollback();
//       return { alreadySubmitted: true };
//     }

//     if (rows.length) {
//       const values = rows.map((r) => [
//         attemptId,
//         employeeId,
//         department,
//         subDepartment,
//         moduleKey,
//         r.questionId || null,
//         r.question,
//         r.answer,
//       ]);
//       await conn.query(
//         `INSERT INTO training_test_answers
//          (attempt_id, employee_id, department, sub_department, module_key,
//           question_id, question, answer)
//          VALUES ?`,
//         [values],
//       );
//     }

//     await conn.query(
//       `UPDATE training_test_attempts SET status = ?, submitted_at = NOW() WHERE id = ?`,
//       [status, attemptId],
//     );

//     await conn.commit();
//     return { alreadySubmitted: false, count: rows.length };
//   } catch (err) {
//     await conn.rollback();
//     throw err;
//   } finally {
//     conn.release();
//   }
// };

// /* ---------- RESULTS ---------- */
// export const getMyTestAnswers = async ({
//   employeeId,
//   department,
//   subDepartment,
//   moduleKey,
// }) => {
//   const [rows] = await pool.query(
//     `SELECT id, question_id, question, answer, created_at
//      FROM training_test_answers
//      WHERE employee_id = ? AND department = ? AND sub_department = ? AND module_key = ?
//      ORDER BY id`,
//     [employeeId, department, subDepartment, moduleKey],
//   );
//   return rows;
// };

// // Tracking: har employee ka attempt + uske answers
// // NOTE: employee name chahiye to apni staff/employee table se LEFT JOIN karke
// //       `e.name AS employee_name` add kar dena.
// export const getAllTestResults = async ({
//   department,
//   subDepartment,
//   moduleKey,
// }) => {
//   const [attempts] = await pool.query(
//     `SELECT a.id AS attempt_id, a.employee_id, a.status, a.started_at, a.submitted_at
//      FROM training_test_attempts a
//      WHERE a.department = ? AND a.sub_department = ? AND a.module_key = ?
//      ORDER BY a.started_at DESC`,
//     [department, subDepartment, moduleKey],
//   );
//   if (!attempts.length) return [];

//   const [answers] = await pool.query(
//     `SELECT attempt_id, question_id, question, answer
//      FROM training_test_answers
//      WHERE attempt_id IN (?) ORDER BY id`,
//     [attempts.map((a) => a.attempt_id)],
//   );

//   const byAttempt = {};
//   for (const a of answers) (byAttempt[a.attempt_id] ||= []).push(a);

//   return attempts.map((a) => ({
//     ...a,
//     answers: byAttempt[a.attempt_id] ?? [],
//   }));
// };

// // Admin reset: technical problem me atke employee ka attempt hata do
// export const resetTestAttempt = async ({
//   employeeId,
//   department,
//   subDepartment,
//   moduleKey,
// }) => {
//   const conn = await pool.getConnection();
//   try {
//     await conn.beginTransaction();
//     const where = `employee_id = ? AND department = ? AND sub_department = ? AND module_key = ?`;
//     const args = [employeeId, department, subDepartment, moduleKey];
//     await conn.query(`DELETE FROM training_test_answers WHERE ${where}`, args);
//     const [r] = await conn.query(
//       `DELETE FROM training_test_attempts WHERE ${where}`,
//       args,
//     );
//     await conn.commit();
//     return { deleted: r.affectedRows };
//   } catch (err) {
//     await conn.rollback();
//     throw err;
//   } finally {
//     conn.release();
//   }
// };

// // sql query -- Questions (admin banata hai, sabke liye same)
// // CREATE TABLE IF NOT EXISTS training_test_questions (
// //   id INT AUTO_INCREMENT PRIMARY KEY,
// //   department VARCHAR(50) NOT NULL,
// //   sub_department VARCHAR(50) NOT NULL,
// //   module_key VARCHAR(20) NOT NULL,            -- test_1 | test_2
// //   question_text TEXT NOT NULL,
// //   sort_order INT NOT NULL DEFAULT 0,
// //   INDEX idx_ttq (department, sub_department, module_key)
// // );

// // -- Har test ka timer (minutes)
// // CREATE TABLE IF NOT EXISTS training_test_settings (
// //   id INT AUTO_INCREMENT PRIMARY KEY,
// //   department VARCHAR(50) NOT NULL,
// //   sub_department VARCHAR(50) NOT NULL,
// //   module_key VARCHAR(20) NOT NULL,
// //   duration_minutes INT NOT NULL DEFAULT 30,
// //   UNIQUE KEY uq_tts (department, sub_department, module_key)
// // );

// // -- Attempt: start par hi row banti hai -> refresh karke dobara start nahi hoga
// // CREATE TABLE IF NOT EXISTS training_test_attempts (
// //   id INT AUTO_INCREMENT PRIMARY KEY,
// //   employee_id INT NOT NULL,
// //   department VARCHAR(50) NOT NULL,
// //   sub_department VARCHAR(50) NOT NULL,
// //   module_key VARCHAR(20) NOT NULL,
// //   started_at DATETIME NOT NULL,
// //   submitted_at DATETIME NULL,
// //   status ENUM('in_progress','submitted','auto_submitted') NOT NULL DEFAULT 'in_progress',
// //   UNIQUE KEY uq_tta (employee_id, department, sub_department, module_key)
// // );

// // -- Employee ke answers
// // CREATE TABLE IF NOT EXISTS training_test_answers (
// //   id INT AUTO_INCREMENT PRIMARY KEY,
// //   attempt_id INT NOT NULL,
// //   employee_id INT NOT NULL,
// //   department VARCHAR(50) NOT NULL,
// //   sub_department VARCHAR(50) NOT NULL,
// //   module_key VARCHAR(20) NOT NULL,
// //   question_id INT NULL,
// //   question TEXT NOT NULL,
// //   answer TEXT NOT NULL,
// //   created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
// //   INDEX idx_ttans (department, sub_department, module_key, employee_id),
// //   INDEX idx_ttans_attempt (attempt_id)
// // );
