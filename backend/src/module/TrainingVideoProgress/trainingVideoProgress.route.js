import { Router } from "express";
import { verifyJWT } from "../../middlewares/auth.middleware.js";
import {
  saveVideoProgress,
  getMyProgress,
  fetchMyProgressSummary,
  fetchProgressReport,
} from "./trainingVideoProgress.controller.js";

const router = Router();
router.use(verifyJWT);

router.route("/progress/me").get(verifyJWT, fetchMyProgressSummary);
router.route("/progress/report").get(verifyJWT, fetchProgressReport);
router
  .route("/:id/progress")
  .get(verifyJWT, getMyProgress)
  .put(verifyJWT, saveVideoProgress);

export default router;
