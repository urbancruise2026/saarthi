import { ApiError } from "../../utils/ApiError.js";
import { ApiResponse } from "../../utils/ApiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { findTrainingModuleById } from "../TrainingModule/traininModule.model.js";
import {
  REQUIRED_PASSES,
  saveProgress,
  getModulePasses,
  getMyProgressSummary,
  getProgressReport,
} from "./trainingVideoProgress.model.js";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const num = (v, fallback = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

// ✅ PUT /training-modules/:id/progress
const saveVideoProgress = asyncHandler(async (req, res) => {
  const employeeId = req.user.id;
  const moduleId = Number(req.params.id);
  const body = req.body || {};

  if (!moduleId) throw new ApiError(400, "Invalid module id");
  if (!UUID_RE.test(String(body.sessionId || ""))) {
    throw new ApiError(400, "Valid sessionId required");
  }

  const mod = await findTrainingModuleById(moduleId);
  if (!mod || mod.file_type !== "video") {
    throw new ApiError(404, "Video not found");
  }

  // duration client se nahi, DB se
  const duration = num(mod.duration);
  if (duration <= 0) throw new ApiError(400, "Video duration not available");

  // ranges clean + clamp
  const rawRanges = Array.isArray(body.ranges) ? body.ranges.slice(0, 200) : [];
  const cleanRanges = rawRanges
    .filter((r) => Array.isArray(r) && r.length === 2)
    .map(([a, b]) => [Math.max(0, num(a)), Math.min(duration, num(b))])
    .filter(([a, b]) => b > a);

  const maxPlaybackRate = Math.min(
    Math.max(num(body.maxPlaybackRate, 1), 0.1),
    9.99,
  );
  const wallClockSeconds = Math.min(
    Math.max(num(body.wallClockSeconds), 0),
    3600,
  );

  // anti-cheat: dekha hua time wall-clock x speed se zyada nahi ho sakta
  const claimed = cleanRanges.reduce((s, [a, b]) => s + (b - a), 0);
  const allowed = (wallClockSeconds + 5) * Math.max(maxPlaybackRate, 1);
  if (claimed > allowed) throw new ApiError(400, "Invalid progress data");

  const result = await saveProgress({
    employeeId,
    moduleId,
    duration,
    sessionId: body.sessionId,
    cleanRanges,
    lastPosition: Math.min(Math.max(num(body.lastPosition), 0), duration),
    skipCount: Math.max(0, Math.floor(num(body.skipCount))),
    skippedSeconds: Math.max(0, num(body.skippedSeconds)),
    seekBackCount: Math.max(0, Math.floor(num(body.seekBackCount))),
    wallClockSeconds,
    maxPlaybackRate,
  });

  return res.status(200).json(new ApiResponse(200, result, "Progress saved"));
});

// ✅ GET /training-modules/:id/progress  (resume ke liye)
const getMyProgress = asyncHandler(async (req, res) => {
  const moduleId = Number(req.params.id);
  if (!moduleId) throw new ApiError(400, "Invalid module id");

  const passes = await getModulePasses(req.user.id, moduleId);
  const cur = passes[passes.length - 1];
  const completedPasses = passes.filter((p) => p.completedAt).length;

  // pass complete ho chuka ho to agli baar shuru se
  const lastPosition = !cur || cur.completedAt ? 0 : Number(cur.lastPosition);
  const currentPass = !cur ? 1 : cur.completedAt ? cur.passNo + 1 : cur.passNo;

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        lastPosition,
        currentPass: Math.min(currentPass, REQUIRED_PASSES),
        completedPasses,
        requiredPasses: REQUIRED_PASSES,
        allDone: completedPasses >= REQUIRED_PASSES,
      },
      "Progress fetched",
    ),
  );
});

// ✅ GET /training-modules/progress/me?department=sales&subDepartment=telesales
const fetchMyProgressSummary = asyncHandler(async (req, res) => {
  const department = String(req.query.department || "sales").toLowerCase();
  const subDepartment = String(req.query.subDepartment || "").toLowerCase();
  if (!subDepartment) throw new ApiError(400, "subDepartment required");

  const items = await getMyProgressSummary(
    req.user.id,
    department,
    subDepartment,
  );

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { requiredPasses: REQUIRED_PASSES, items },
        "Progress summary fetched",
      ),
    );
});

// ✅ GET /training-modules/progress/report  (TL / Admin)
const fetchProgressReport = asyncHandler(async (req, res) => {
  // apne role system ke hisaab se badlo
  // if (!["admin", "tl"].includes(req.user.role)) throw new ApiError(403, "Not allowed");

  const rows = await getProgressReport({
    employeeId: req.query.employeeId ? Number(req.query.employeeId) : undefined,
    employeeIds: req.query.employeeIds
      ? String(req.query.employeeIds).split(",").map(Number).filter(Boolean)
      : undefined,
    moduleId: req.query.moduleId ? Number(req.query.moduleId) : undefined,
    passNo: req.query.passNo ? Number(req.query.passNo) : undefined,
    completed:
      req.query.completed === "1"
        ? 1
        : req.query.completed === "0"
          ? 0
          : undefined,
    limit: Math.min(Number(req.query.limit) || 100, 2000),
    offset: Math.max(Number(req.query.offset) || 0, 0),
  });

  return res.status(200).json(new ApiResponse(200, rows, "Report fetched"));
});

export {
  saveVideoProgress,
  getMyProgress,
  fetchMyProgressSummary,
  fetchProgressReport,
};
