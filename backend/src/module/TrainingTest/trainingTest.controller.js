import * as model from "./trainingTest.model.js";

const ALLOWED_MODULES = ["test_1", "test_2"];

const getEmployeeId = (req) => {
  const id = Number(req.user?.staffId ?? req.user?.id);
  return Number.isInteger(id) && id > 0 ? id : null;
};
const isManager = (req) =>
  ["SUPER_ADMIN", "HR"].includes(req.user?.access_role);
const fail = (res, status, message) =>
  res.status(status).json({ success: false, message });
const ok = (res, data) => res.json({ success: true, data });

const readParams = (src) => {
  const { department, subDepartment, moduleKey } = src ?? {};
  if (!department || !subDepartment || !ALLOWED_MODULES.includes(moduleKey))
    return null;
  return { department, subDepartment, moduleKey };
};

// common checks + error handling
const handler = (source, admin, fn) => async (req, res) => {
  try {
    if (admin && !isManager(req)) return fail(res, 403, "Not allowed.");
    const employeeId = getEmployeeId(req);
    if (!admin && !employeeId) return fail(res, 401, "Unauthorized");
    const p = readParams(req[source]);
    if (!p) return fail(res, 400, "Missing params.");
    return await fn({ req, res, p, employeeId });
  } catch (err) {
    console.error("trainingTest error:", err);
    return fail(res, 500, err.message);
  }
};

export const fetchTestQuestionsAdmin = handler(
  "query",
  true,
  async ({ res, p }) => {
    const questions = await model.getTestQuestions(p);
    return ok(res, {
      questions: questions.map(({ optionIds, ...q }) => q),
      durationMinutes: Math.ceil((questions.length * model.Q_SECONDS) / 60),
    });
  },
);

export const saveTestQuestions = handler(
  "body",
  true,
  async ({ req, res, p }) => {
    const list = Array.isArray(req.body.questions) ? req.body.questions : [];
    const valid = list.every(
      (q) =>
        q?.text?.trim() &&
        q.options?.length === 4 &&
        q.options.every((o) => String(o).trim()) &&
        [0, 1, 2, 3].includes(q.correct),
    );
    if (!list.length || !valid)
      return fail(
        res,
        400,
        "Har question, 4 options aur sahi answer zaruri hai.",
      );
    return ok(res, await model.replaceTestQuestions({ ...p, questions: list }));
  },
);

export const fetchTestStatus = handler(
  "query",
  false,
  async ({ res, p, employeeId }) => {
    const ctx = { employeeId, ...p };
    const questions = await model.getTestQuestions(p);
    const attempt = await model.getAttempt(ctx);
    let status = "not_started";
    let result = null;
    if (attempt) {
      status = "submitted";
      if (attempt.status === "in_progress") {
        const state = await model.advanceAttempt(attempt.id, questions);
        if (!state.done) status = "in_progress";
      }
      // test khatam ho chuka hai: score bhi bhejo
      if (status === "submitted") result = await model.getScore(attempt.id);
    }
    return ok(res, {
      status,
      questionCount: questions.length,
      durationMinutes: Math.ceil((questions.length * model.Q_SECONDS) / 60),
      remainingSeconds: null,
      result,
    });
  },
);

export const startTest = handler(
  "body",
  false,
  async ({ res, p, employeeId }) => {
    const ctx = { employeeId, ...p };
    const questions = await model.getTestQuestions(p);
    let attempt = await model.getAttempt(ctx);
    if (!attempt) {
      if (!questions.length)
        return fail(res, 400, "Questions abhi add nahi hue hain.");
      attempt = await model.createAttempt(ctx);
    }
    // test khatam ho chuka ho to advanceAttempt score ke saath done: true deta hai
    return ok(res, await model.advanceAttempt(attempt.id, questions));
  },
);

// ek time par ek question ka answer
export const submitTest = handler(
  "body",
  false,
  async ({ req, res, p, employeeId }) => {
    const ctx = { employeeId, ...p };
    const attempt = await model.getAttempt(ctx);
    if (!attempt) return fail(res, 400, "Pehle test start karein.");
    const { questionId, selected } = req.body;
    const questions = await model.getTestQuestions(p);
    // last question par response: { done: true, correctCount, wrongCount, total }
    return ok(
      res,
      await model.advanceAttempt(attempt.id, questions, {
        questionId: Number(questionId),
        selected: Number.isInteger(selected) ? selected : null,
      }),
    );
  },
);

export const fetchMyTestAnswers = handler(
  "query",
  false,
  async ({ res, p, employeeId }) =>
    ok(res, await model.getMyTestAnswers({ employeeId, ...p })),
);

export const fetchAllTestResults = handler("query", true, async ({ res, p }) =>
  ok(res, await model.getAllTestResults(p)),
);

export const resetTest = handler("body", true, async ({ req, res, p }) => {
  const employeeId = Number(req.body.employeeId);
  if (!Number.isInteger(employeeId) || employeeId <= 0)
    return fail(res, 400, "Missing params.");
  return ok(res, await model.resetTestAttempt({ employeeId, ...p }));
});
