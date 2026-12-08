// import {
//   getTestQuestions,
//   getTestDuration,
//   replaceTestQuestions,
//   getAttempt,
//   createAttempt,
//   finalizeAttempt,
//   getMyTestAnswers,
//   getAllTestResults,
//   resetTestAttempt,
// } from "./trainingTest.model.js";

// const ALLOWED_MODULES = ["test_1", "test_2"];
// const DEFAULT_DURATION_MIN = 30;
// const GRACE_SECONDS = 15; // network delay ke liye

// const getEmployeeId = (req) => {
//   const id = Number(req.user?.staffId ?? req.user?.id);
//   return Number.isInteger(id) && id > 0 ? id : null;
// };

// // TODO: apne req.user ke hisaab se adjust karo (frontend ke canViewTrackTable jaisa)
// const isManager = (req) =>
//   ["SUPER_ADMIN", "HR"].includes(req.user?.access_role);

// const fail = (res, status, message) =>
//   res.status(status).json({ success: false, message });

// const readParams = (src) => {
//   const { department, subDepartment, moduleKey } = src ?? {};
//   if (!department || !subDepartment || !ALLOWED_MODULES.includes(moduleKey))
//     return null;
//   return { department, subDepartment, moduleKey };
// };

// const remainingOf = (attempt, durationSeconds) =>
//   Math.max(0, durationSeconds - Number(attempt.elapsed_seconds));

// const isExpired = (attempt, durationSeconds) =>
//   Number(attempt.elapsed_seconds) > durationSeconds + GRACE_SECONDS;

// // Grace bhi nikal gaya aur submit nahi hua -> auto_submitted (answers khali)
// const settleIfExpired = async (attempt, durationSeconds, ctx) => {
//   if (attempt?.status !== "in_progress" || !isExpired(attempt, durationSeconds))
//     return attempt;
//   await finalizeAttempt({
//     attemptId: attempt.id,
//     ...ctx,
//     rows: [],
//     status: "auto_submitted",
//   });
//   return { ...attempt, status: "auto_submitted" };
// };

// const toStatus = (attempt) =>
//   !attempt
//     ? "not_started"
//     : attempt.status === "in_progress"
//       ? "in_progress"
//       : "submitted";

// /* ---------- ADMIN: questions ---------- */
// export const fetchTestQuestionsAdmin = async (req, res) => {
//   try {
//     if (!isManager(req)) return fail(res, 403, "Not allowed.");
//     const p = readParams(req.query);
//     if (!p) return fail(res, 400, "Missing params.");

//     const [questions, duration] = await Promise.all([
//       getTestQuestions(p),
//       getTestDuration(p),
//     ]);
//     return res.json({
//       success: true,
//       data: { questions, durationMinutes: duration ?? DEFAULT_DURATION_MIN },
//     });
//   } catch (err) {
//     console.error("fetchTestQuestionsAdmin error:", err);
//     return fail(res, 500, err.message);
//   }
// };

// export const saveTestQuestions = async (req, res) => {
//   try {
//     if (!isManager(req)) return fail(res, 403, "Not allowed.");
//     const p = readParams(req.body);
//     if (!p)
//       return fail(res, 400, "Department, Sub Department aur Test zaruri hai.");

//     const cleaned = (
//       Array.isArray(req.body.questions) ? req.body.questions : []
//     )
//       .map((q) => (typeof q === "string" ? q.trim() : ""))
//       .filter(Boolean);
//     if (!cleaned.length)
//       return fail(res, 400, "Kam se kam 1 question likhein.");

//     const durationMinutes = Number(req.body.durationMinutes);
//     if (
//       !Number.isInteger(durationMinutes) ||
//       durationMinutes < 1 ||
//       durationMinutes > 300
//     ) {
//       return fail(res, 400, "Duration 1 se 300 minutes ke beech hona chahiye.");
//     }

//     const data = await replaceTestQuestions({
//       ...p,
//       questions: cleaned,
//       durationMinutes,
//     });
//     return res.status(201).json({ success: true, data });
//   } catch (err) {
//     console.error("saveTestQuestions error:", err);
//     return fail(res, 500, err.message);
//   }
// };

// /* ---------- EMPLOYEE ---------- */
// // Status: not_started | in_progress | submitted  (questions yahan nahi bhejte)
// export const fetchTestStatus = async (req, res) => {
//   try {
//     const employeeId = getEmployeeId(req);
//     if (!employeeId) return fail(res, 401, "Unauthorized");
//     const p = readParams(req.query);
//     if (!p) return fail(res, 400, "Missing params.");

//     const [questions, dur] = await Promise.all([
//       getTestQuestions(p),
//       getTestDuration(p),
//     ]);
//     const durationMinutes = dur ?? DEFAULT_DURATION_MIN;
//     const durationSeconds = durationMinutes * 60;

//     let attempt = await getAttempt({ employeeId, ...p });
//     attempt = await settleIfExpired(attempt, durationSeconds, {
//       employeeId,
//       ...p,
//     });

//     return res.json({
//       success: true,
//       data: {
//         status: toStatus(attempt),
//         durationMinutes,
//         questionCount: questions.length,
//         remainingSeconds:
//           attempt?.status === "in_progress"
//             ? remainingOf(attempt, durationSeconds)
//             : null,
//       },
//     });
//   } catch (err) {
//     console.error("fetchTestStatus error:", err);
//     return fail(res, 500, err.message);
//   }
// };

// // Start (ya resume): attempt banao, questions + bacha hua time do
// export const startTest = async (req, res) => {
//   try {
//     const employeeId = getEmployeeId(req);
//     if (!employeeId) return fail(res, 401, "Unauthorized");
//     const p = readParams(req.body);
//     if (!p) return fail(res, 400, "Missing params.");
//     const ctx = { employeeId, ...p };

//     const [questions, dur] = await Promise.all([
//       getTestQuestions(p),
//       getTestDuration(p),
//     ]);
//     const durationSeconds = (dur ?? DEFAULT_DURATION_MIN) * 60;

//     let attempt = await getAttempt(ctx);
//     attempt = await settleIfExpired(attempt, durationSeconds, ctx);

//     if (attempt && attempt.status !== "in_progress") {
//       return fail(res, 409, "Aapne ye test pehle hi submit kar diya hai.");
//     }

//     if (!attempt) {
//       if (!questions.length)
//         return fail(res, 400, "Is test ke questions abhi add nahi hue hain.");
//       attempt = await createAttempt(ctx);
//     }

//     return res.json({
//       success: true,
//       data: {
//         questions,
//         durationSeconds,
//         remainingSeconds: remainingOf(attempt, durationSeconds),
//       },
//     });
//   } catch (err) {
//     console.error("startTest error:", err);
//     return fail(res, 500, err.message);
//   }
// };

// export const submitTest = async (req, res) => {
//   try {
//     const employeeId = getEmployeeId(req);
//     if (!employeeId) return fail(res, 401, "Unauthorized");
//     const p = readParams(req.body);
//     if (!p) return fail(res, 400, "Missing params.");
//     const ctx = { employeeId, ...p };

//     const attempt = await getAttempt(ctx);
//     if (!attempt) return fail(res, 400, "Pehle test start karein.");
//     if (attempt.status !== "in_progress") {
//       return fail(res, 409, "Aapne ye test pehle hi submit kar diya hai.");
//     }

//     const durationSeconds =
//       ((await getTestDuration(p)) ?? DEFAULT_DURATION_MIN) * 60;
//     const questions = await getTestQuestions(p);

//     // Question text/id server se lo (client tamper na kar sake), answer client se
//     const answerMap = new Map(
//       (Array.isArray(req.body.answers) ? req.body.answers : []).map((a) => [
//         String(a?.questionId),
//         typeof a?.answer === "string" ? a.answer.trim() : "",
//       ]),
//     );
//     const rows = questions.map((q) => ({
//       questionId: q.id,
//       question: q.text,
//       answer: answerMap.get(String(q.id)) ?? "",
//     }));

//     const auto = req.body.auto === true;
//     const late =
//       Number(attempt.elapsed_seconds) > durationSeconds + GRACE_SECONDS;

//     if (!auto && !late && rows.every((r) => !r.answer)) {
//       return fail(res, 400, "Kam se kam 1 answer likhein.");
//     }

//     const result = await finalizeAttempt({
//       attemptId: attempt.id,
//       ...ctx,
//       rows,
//       status: auto || late ? "auto_submitted" : "submitted",
//     });
//     if (result.alreadySubmitted) {
//       return fail(res, 409, "Aapne ye test pehle hi submit kar diya hai.");
//     }
//     return res.status(201).json({ success: true, count: result.count });
//   } catch (err) {
//     console.error("submitTest error:", err);
//     return fail(res, 500, err.message);
//   }
// };

// export const fetchMyTestAnswers = async (req, res) => {
//   try {
//     const employeeId = getEmployeeId(req);
//     if (!employeeId) return fail(res, 401, "Unauthorized");
//     const p = readParams(req.query);
//     if (!p) return fail(res, 400, "Missing params.");
//     const data = await getMyTestAnswers({ employeeId, ...p });
//     return res.json({ success: true, data });
//   } catch (err) {
//     console.error("fetchMyTestAnswers error:", err);
//     return fail(res, 500, err.message);
//   }
// };

// /* ---------- ADMIN: tracking ---------- */
// export const fetchAllTestResults = async (req, res) => {
//   try {
//     if (!isManager(req)) return fail(res, 403, "Not allowed.");
//     const p = readParams(req.query);
//     if (!p) return fail(res, 400, "Missing params.");
//     const data = await getAllTestResults(p);
//     return res.json({ success: true, data });
//   } catch (err) {
//     console.error("fetchAllTestResults error:", err);
//     return fail(res, 500, err.message);
//   }
// };

// export const resetTest = async (req, res) => {
//   try {
//     if (!isManager(req)) return fail(res, 403, "Not allowed.");
//     const p = readParams(req.body);
//     const employeeId = Number(req.body?.employeeId);
//     if (!p || !Number.isInteger(employeeId) || employeeId <= 0) {
//       return fail(res, 400, "Missing params.");
//     }
//     const data = await resetTestAttempt({ employeeId, ...p });
//     return res.json({ success: true, data });
//   } catch (err) {
//     console.error("resetTest error:", err);
//     return fail(res, 500, err.message);
//   }
// };
