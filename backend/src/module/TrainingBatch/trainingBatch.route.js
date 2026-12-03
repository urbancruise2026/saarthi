import { Router } from "express";
import {
  createBatch,
  fetchStaffOptions,
  getBatches,
  getEmployeesOfBatch,
  getMyBatch,
  updateBatch,
} from "./trainingBatch.controller.js";
import { verifyJWT } from "../../middlewares/auth.middleware.js";
const router = Router();

router.route("/staff").get(fetchStaffOptions);
router.route("/my-batch").get(verifyJWT, getMyBatch); // "/" se pehle
router.route("/:id/employees").get(getEmployeesOfBatch); // NEW
router.route("/:id").put(updateBatch); // NEW

router.route("/").get(getBatches).post(createBatch);

export default router;
