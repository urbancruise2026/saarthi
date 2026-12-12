import { Router } from "express";
import { verifyJWT } from "../../middlewares/auth.middleware.js";
import {
  applyLeaveController,
  getAllLeavesController,
  getMyLeavesController,
  updateLeaveStatusController,
} from "./leave.controller.js";
import {
  carryForwardController,
  getLeaveReportController,
} from "./leaveReport.conttroller.js";

const router = Router();

router
  .route("/")
  .post(verifyJWT, applyLeaveController)
  .get(verifyJWT, getAllLeavesController);
router.route("/my-leaves").get(verifyJWT, getMyLeavesController);
router
  .route("/update-status/:leaveId")
  .patch(verifyJWT, updateLeaveStatusController);

// Leave Management report (month-wise leave, balance, comp off, carry forward)
router.route("/report").get(verifyJWT, getLeaveReportController);

// Year end carry forward -> sirf admin/HR (role middleware ho to yahan lagao)
router.route("/report/carry-forward").post(verifyJWT, carryForwardController);

export default router;
