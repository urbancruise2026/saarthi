import {
  getQuestions,
  replaceQuestions,
  createMapAnswers,
  getMapAnswers,
  getAllMapAnswers,
  hasSubmittedMapAnswers, 
} from "./trainingGoogleMap.Model.js";

const ALLOWED_MODULES = ["google_map_1", "google_map_2"];

const getEmployeeId = (req) => {
  const id = Number(req.user?.staffId ?? req.user?.id);
  return Number.isInteger(id) && id > 0 ? id : null;
};

/* ---------- QUESTIONS ---------- */
export const fetchQuestions = async (req, res) => {
  try {
    const { department, subDepartment, moduleKey } = req.query;

    if (!department || !subDepartment || !moduleKey) {
      return res
        .status(400)
        .json({ success: false, message: "Missing params." });
    }

    const data = await getQuestions({ department, subDepartment, moduleKey });
    return res.json({ success: true, data });
  } catch (err) {
    console.error("fetchQuestions error:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const saveQuestions = async (req, res) => {
  try {
    const { department, subDepartment, moduleKey, questions } = req.body;

    const cleaned = (Array.isArray(questions) ? questions : [])
      .map((q) => (typeof q === "string" ? q.trim() : ""))
      .filter(Boolean);

    if (!department || !subDepartment || !moduleKey) {
      return res.status(400).json({
        success: false,
        message: "Department, Sub Department aur Module zaruri hai.",
      });
    }

    if (!cleaned.length) {
      return res
        .status(400)
        .json({ success: false, message: "Kam se kam 1 question likhein." });
    }

    const data = await replaceQuestions({
      department,
      subDepartment,
      moduleKey,
      questions: cleaned,
    });

    return res.status(201).json({ success: true, data });
  } catch (err) {
    console.error("saveQuestions error:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

/* ---------- ANSWERS ---------- */
export const submitMapAnswers = async (req, res) => {
  try {
    const { department, subDepartment, moduleKey, answers } = req.body;

    const employeeId = getEmployeeId(req);
    if (!employeeId) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    if (!department || !subDepartment) {
      return res.status(400).json({
        success: false,
        message: "Department aur Sub Department zaruri hai.",
      });
    }

    if (!ALLOWED_MODULES.includes(moduleKey)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid module." });
    }

    const cleaned = (Array.isArray(answers) ? answers : [])
      .filter(
        (a) =>
          typeof a?.question === "string" &&
          a.question.trim() !== "" &&
          typeof a?.answer === "string" &&
          a.answer.trim() !== "",
      )
      .map((a) => ({
        questionId: a.questionId || null,
        question: a.question.trim(),
        answer: a.answer.trim(),
      }));

    if (!cleaned.length) {
      return res
        .status(400)
        .json({ success: false, message: "Kam se kam 1 answer likhein." });
    }
    // Ek baar submit ho gaya to dobara allowed nahi
    const alreadySubmitted = await hasSubmittedMapAnswers({
      employeeId,
      department,
      subDepartment,
      moduleKey,
    });
    if (alreadySubmitted) {
      return res.status(409).json({
        success: false,
        message: "Aapne is module ke answers pehle hi submit kar diye hain.",
      });
    }

    const data = await createMapAnswers({
      employeeId,
      department,
      subDepartment,
      moduleKey,
      answers: cleaned,
    });

    return res.status(201).json({ success: true, ...data });
  } catch (err) {
    console.error("submitMapAnswers error:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// Login employee ke apne latest answers
export const fetchMyMapAnswers = async (req, res) => {
  try {
    const { department, subDepartment, moduleKey } = req.query;

    const employeeId = getEmployeeId(req);
    if (!employeeId) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    if (!department || !subDepartment || !moduleKey) {
      return res
        .status(400)
        .json({ success: false, message: "Missing params." });
    }

    const data = await getMapAnswers({
      employeeId,
      department,
      subDepartment,
      moduleKey,
    });
    return res.json({ success: true, data });
  } catch (err) {
    console.error("fetchMyMapAnswers error:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// Saare employees ke latest answers (tracking page ke liye)
export const fetchAllMapAnswers = async (req, res) => {
  try {
    const { department, subDepartment, moduleKey } = req.query;

    if (!department || !subDepartment || !moduleKey) {
      return res
        .status(400)
        .json({ success: false, message: "Missing params." });
    }

    const data = await getAllMapAnswers({
      department,
      subDepartment,
      moduleKey,
    });
    return res.json({ success: true, data });
  } catch (err) {
    console.error("fetchAllMapAnswers error:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};
