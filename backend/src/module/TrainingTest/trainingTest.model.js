import { pool } from "../../config/mySqlDB.js";

export const Q_SECONDS = 30;
const GRACE = 3; // network delay

/* ---------- QUESTIONS ---------- */
export const getTestQuestions = async ({
  department,
  subDepartment,
  moduleKey,
}) => {
  const [qs] = await pool.query(
    `SELECT id, question_text AS text
     FROM training_test_questions
     WHERE department = ? AND sub_department = ? AND module_key = ? AND is_active = 1
     ORDER BY sort_order, id`,
    [department, subDepartment, moduleKey],
  );
  if (!qs.length) return [];

  const [opts] = await pool.query(
    `SELECT id, question_id, option_text, is_correct
     FROM training_test_options
     WHERE question_id IN (?)
     ORDER BY question_id, option_no`,
    [qs.map((q) => q.id)],
  );

  const byQ = new Map();
  for (const o of opts) {
    if (!byQ.has(o.question_id)) byQ.set(o.question_id, []);
    byQ.get(o.question_id).push(o);
  }

  return qs
    .map((q) => {
      const list = byQ.get(q.id) ?? [];
      return {
        id: q.id,
        text: q.text,
        options: list.map((o) => o.option_text),
        optionIds: list.map((o) => o.id), // internal: index -> option_id
        correct: list.findIndex((o) => o.is_correct === 1),
      };
    })
    .filter((q) => q.options.length === 4);
};

// Purane questions delete nahi karte (responses ka FK + history), sirf is_active = 0
export const replaceTestQuestions = async ({
  department,
  subDepartment,
  moduleKey,
  questions,
}) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query(
      `UPDATE training_test_questions SET is_active = 0
       WHERE department = ? AND sub_department = ? AND module_key = ? AND is_active = 1`,
      [department, subDepartment, moduleKey],
    );

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      const [r] = await conn.query(
        `INSERT INTO training_test_questions
         (department, sub_department, module_key, question_text, sort_order, is_active)
         VALUES (?, ?, ?, ?, ?, 1)`,
        [department, subDepartment, moduleKey, q.text.trim(), i + 1],
      );
      await conn.query(
        `INSERT INTO training_test_options (question_id, option_no, option_text, is_correct) VALUES ?`,
        [
          q.options.map((o, idx) => [
            r.insertId,
            idx,
            String(o).trim(),
            idx === q.correct ? 1 : 0,
          ]),
        ],
      );
    }

    await conn.commit();
    return { count: questions.length };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
};

/* ---------- ATTEMPTS ---------- */
export const getAttempt = async ({
  employeeId,
  department,
  subDepartment,
  moduleKey,
}) => {
  const [rows] = await pool.query(
    `SELECT id, status FROM training_test_attempts
     WHERE employee_id = ? AND department = ? AND sub_department = ? AND module_key = ? LIMIT 1`,
    [employeeId, department, subDepartment, moduleKey],
  );
  return rows[0] ?? null;
};

export const createAttempt = async (p) => {
  await pool.query(
    `INSERT IGNORE INTO training_test_attempts
     (employee_id, department, sub_department, module_key, started_at, question_started_at, current_index, status)
     VALUES (?, ?, ?, ?, NOW(), NOW(), 0, 'in_progress')`,
    [p.employeeId, p.department, p.subDepartment, p.moduleKey],
  );
  return getAttempt(p);
};

/* ---------- SCORE ---------- */
// Ek attempt ka score: sahi / galat / total.
// total = us attempt ke responses ki ginti. Test poora hone par har question ki
// ek row ban chuki hoti hai (khali jawab ki option_id NULL), isliye baad me
// admin questions badal de to bhi purane attempt ka total sahi rehta hai.
export const getScore = async (attemptId) => {
  const [[row]] = await pool.query(
    `SELECT
       (SELECT COUNT(DISTINCT r.question_id)
          FROM training_test_responses r
         WHERE r.attempt_id = ?) AS total,
       (SELECT COUNT(DISTINCT r.question_id)
          FROM training_test_responses r
          JOIN training_test_options o
            ON o.id = r.option_id AND o.question_id = r.question_id
         WHERE r.attempt_id = ? AND o.is_correct = 1) AS correctCount`,
    [attemptId, attemptId],
  );
  const total = Number(row?.total ?? 0);
  const correctCount = Number(row?.correctCount ?? 0);
  return {
    correctCount,
    wrongCount: Math.max(0, total - correctCount),
    total,
  };
};

// Answer save karo ya time khatam question skip karo, phir current question do
export const advanceAttempt = async (attemptId, questions, input) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [[a]] = await conn.query(
      `SELECT status, current_index,
              TIMESTAMPDIFF(SECOND, COALESCE(question_started_at, started_at), NOW()) AS elapsed
       FROM training_test_attempts WHERE id = ? FOR UPDATE`,
      [attemptId],
    );
    if (!a || a.status !== "in_progress") {
      await conn.rollback();
      // test pehle hi khatam ho chuka hai: score bhi bhejo
      return { done: true, ...(a ? await getScore(attemptId) : {}) };
    }

    let index = a.current_index;
    let elapsed = Number(a.elapsed);
    let lastBlank = false;

    const save = async (q, selected) => {
      const optionId = Number.isInteger(selected)
        ? (q.optionIds[selected] ?? null)
        : null;
      lastBlank = optionId === null;
      await conn.query(
        `INSERT IGNORE INTO training_test_responses (attempt_id, question_id, option_id)
         VALUES (?, ?, ?)`,
        [attemptId, q.id, optionId],
      );
    };

    const current = questions[index];
    if (
      input &&
      current &&
      current.id === input.questionId &&
      elapsed <= Q_SECONDS + GRACE
    ) {
      await save(current, input.selected);
      index++;
      elapsed = 0;
    } else {
      while (index < questions.length && elapsed > Q_SECONDS + GRACE) {
        await save(questions[index], null);
        index++;
        elapsed -= Q_SECONDS;
      }
    }

    const done = index >= questions.length;
    const status = !done
      ? "in_progress"
      : lastBlank
        ? "auto_submitted"
        : "submitted";
    await conn.query(
      `UPDATE training_test_attempts
       SET current_index = ?, question_started_at = NOW() - INTERVAL ? SECOND,
           status = ?, submitted_at = IF(?, NOW(), NULL)
       WHERE id = ?`,
      [index, Math.max(0, elapsed), status, done, attemptId],
    );
    await conn.commit();

    // test khatam: score ke saath bhejo (commit ke baad, taaki saari responses dikhein)
    if (done) return { done: true, ...(await getScore(attemptId)) };

    const { id, text, options } = questions[index]; // correct/optionIds client ko nahi bhejte
    return {
      done: false,
      question: { id, text, options },
      index,
      total: questions.length,
      remainingSeconds: Math.max(0, Q_SECONDS - elapsed),
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
};

/* ---------- RESULTS ---------- */
export const getMyTestAnswers = async ({
  employeeId,
  department,
  subDepartment,
  moduleKey,
}) => {
  // in_progress attempt me sahi answers nahi bhejte (leak na ho)
  const [rows] = await pool.query(
    `SELECT r.id, r.question_id, q.question_text AS question,
            COALESCE(o.option_text, '') AS answer,
            COALESCE(o.is_correct, 0) AS is_correct,
            (SELECT co.option_text FROM training_test_options co
              WHERE co.question_id = r.question_id AND co.is_correct = 1
              LIMIT 1) AS correct_answer,
            r.created_at
     FROM training_test_attempts a
     JOIN training_test_responses r ON r.attempt_id = a.id
     JOIN training_test_questions q ON q.id = r.question_id
     LEFT JOIN training_test_options o ON o.id = r.option_id
     WHERE a.employee_id = ? AND a.department = ? AND a.sub_department = ?
       AND a.module_key = ? AND a.status <> 'in_progress'
     ORDER BY r.id`,
    [employeeId, department, subDepartment, moduleKey],
  );
  return rows;
};

export const getAllTestResults = async ({
  department,
  subDepartment,
  moduleKey,
}) => {
  const [attempts] = await pool.query(
    `SELECT id AS attempt_id, employee_id, status, started_at, submitted_at
     FROM training_test_attempts
     WHERE department = ? AND sub_department = ? AND module_key = ?
     ORDER BY started_at DESC`,
    [department, subDepartment, moduleKey],
  );
  if (!attempts.length) return [];

  const [answers] = await pool.query(
    `SELECT r.attempt_id, r.question_id, q.question_text AS question,
            COALESCE(o.option_text, '') AS answer,
            COALESCE(o.is_correct, 0) AS is_correct,
            (SELECT co.option_text
               FROM training_test_options co
              WHERE co.question_id = r.question_id AND co.is_correct = 1
              LIMIT 1) AS correct_answer
     FROM training_test_responses r
     JOIN training_test_questions q ON q.id = r.question_id
     LEFT JOIN training_test_options o ON o.id = r.option_id
     WHERE r.attempt_id IN (?)
     ORDER BY r.id`,
    [attempts.map((a) => a.attempt_id)],
  );

  const grouped = new Map();
  for (const x of answers) {
    if (!grouped.has(x.attempt_id)) grouped.set(x.attempt_id, []);
    grouped.get(x.attempt_id).push(x);
  }

  return attempts.map((a) => {
    const own = grouped.get(a.attempt_id) ?? [];
    return {
      ...a,
      answers: own,
      score: own.filter((x) => Number(x.is_correct) === 1).length,
      total: own.length,
    };
  });
};

// responses ON DELETE CASCADE se apne aap delete ho jaate hain
export const resetTestAttempt = async ({
  employeeId,
  department,
  subDepartment,
  moduleKey,
}) => {
  const [r] = await pool.query(
    `DELETE FROM training_test_attempts
     WHERE employee_id = ? AND department = ? AND sub_department = ? AND module_key = ?`,
    [employeeId, department, subDepartment, moduleKey],
  );
  return { deleted: r.affectedRows };
};
