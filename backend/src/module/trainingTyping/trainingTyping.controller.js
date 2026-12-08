import TypingModel from "./trainingTyping.model.js";

const SUB_DEPARTMENTS = ["presales", "telesales"];
const TRACK_ROLES = ["SUPER_ADMIN", "HR"];

// logged-in user se employee id nikalo (auth middleware req.user set karta hai)
const getEmployeeId = (req) =>
  req.user?.id ?? req.user?.employee_id ?? req.user?.employeeId ?? null;

// IST me aaj ki date / day / time
const getISTParts = () => {
  const now = new Date();
  const date = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
  }).format(now); // YYYY-MM-DD
  const day = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    weekday: "long",
  }).format(now);
  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(now); // HH:MM:SS
  return { date, day, time };
};

// HR manual entry (multiple rows)
export const addTypingScores = async (req, res) => {
  try {
    const { subDepartment, trainingDay, entries } = req.body;

    if (!SUB_DEPARTMENTS.includes(subDepartment)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid subDepartment" });
    }
    if (!trainingDay) {
      return res
        .status(400)
        .json({ success: false, message: "trainingDay required" });
    }
    if (!Array.isArray(entries) || entries.length === 0) {
      return res
        .status(400)
        .json({ success: false, message: "Kam se kam ek entry chahiye" });
    }

    for (const e of entries) {
      if (
        !e.date ||
        !e.day ||
        !e.time ||
        e.score === "" ||
        isNaN(Number(e.score))
      ) {
        return res.status(400).json({
          success: false,
          message: "Har row me date, day, time aur score zaroori hai",
        });
      }
    }

    await TypingModel.createMany(
      subDepartment,
      Number(trainingDay),
      entries.map((e) => ({ ...e, score: Number(e.score) })),
    );

    return res.status(201).json({
      success: true,
      message: "Typing scores saved",
      data: { count: entries.length },
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

// Employee ka typing test khatam hone par score automatic save
export const saveMyTypingScore = async (req, res) => {
  try {
    const employeeId = getEmployeeId(req);
    if (!employeeId) {
      return res
        .status(401)
        .json({ success: false, message: "Login required" });
    }

    const { subDepartment, trainingDay, wpm, accuracy, durationSeconds } =
      req.body;

    if (!SUB_DEPARTMENTS.includes(subDepartment)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid subDepartment" });
    }
    if (!Number.isInteger(Number(trainingDay)) || Number(trainingDay) < 1) {
      return res
        .status(400)
        .json({ success: false, message: "trainingDay required" });
    }

    const score = Number(wpm);
    const acc = Number(accuracy);
    const secs = Number(durationSeconds);

    if (!Number.isFinite(score) || score < 0 || score > 300) {
      return res.status(400).json({ success: false, message: "Invalid score" });
    }
    if (!Number.isFinite(acc) || acc < 0 || acc > 100) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid accuracy" });
    }
    if (!Number.isFinite(secs) || secs < 1 || secs > 300) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid duration" });
    }

    const { date, day, time } = getISTParts();

    await TypingModel.createOne({
      employeeId,
      batchId: req.user?.batchId ?? req.user?.batch_id ?? null,
      subDepartment,
      trainingDay: Number(trainingDay),
      date,
      day,
      time,
      score: Math.round(score),
      accuracy: Math.round(acc),
      durationSeconds: Math.round(secs),
    });

    return res.status(201).json({
      success: true,
      message: "Typing score saved",
      data: { score: Math.round(score), accuracy: Math.round(acc) },
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

// ?mine=true bhejne par sirf logged-in employee ke scores
// export const getTypingScores = async (req, res) => {
//   try {
//     const { subDepartment, trainingDay, mine } = req.query;

//     if (!SUB_DEPARTMENTS.includes(subDepartment)) {
//       return res
//         .status(400)
//         .json({ success: false, message: "Invalid subDepartment" });
//     }

//     const employeeId = mine === "true" ? getEmployeeId(req) : null;

//     const data = await TypingModel.getByDay(
//       subDepartment,
//       Number(trainingDay),
//       employeeId,
//     );
//     return res.json({ success: true, data });
//   } catch (err) {
//     console.error(err);
//     return res.status(500).json({ success: false, message: "Server error" });
//   }
// };

export const getTypingScores = async (req, res) => {
  try {
    const { subDepartment, trainingDay } = req.query;

    if (!SUB_DEPARTMENTS.includes(subDepartment)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid subDepartment" });
    }

    const employeeId = getEmployeeId(req);
    if (!employeeId) {
      return res
        .status(401)
        .json({ success: false, message: "Login required" });
    }

    // hamesha sirf apna data
    const data = await TypingModel.getByDay(
      subDepartment,
      Number(trainingDay),
      employeeId,
    );
    return res.json({ success: true, data });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

export const deleteTypingScore = async (req, res) => {
  try {
    const employeeId = getEmployeeId(req);
    if (!employeeId) {
      return res
        .status(401)
        .json({ success: false, message: "Login required" });
    }
    await TypingModel.deleteById(Number(req.params.id), employeeId);
    return res.json({ success: true, data: null });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

// HR / Admin: batch ke employees ke typing scores
export const getTrackTypingScores = async (req, res) => {
  try {
    const role = req.user?.access_role ?? req.user?.accessRole;
    if (!TRACK_ROLES.includes(role)) {
      return res.status(403).json({ success: false, message: "Not allowed" });
    }

    const { subDepartment, employeeIds } = req.query;
    if (!SUB_DEPARTMENTS.includes(subDepartment)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid subDepartment" });
    }

    const ids = String(employeeIds ?? "")
      .split(",")
      .map(Number)
      .filter((n) => Number.isInteger(n) && n > 0);

    if (ids.length === 0) return res.json({ success: true, data: [] });

    const data = await TypingModel.getByEmployees(subDepartment, ids);
    return res.json({ success: true, data });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};
