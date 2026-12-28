import express from "express";
import {
  assignAssetController,
  createAssetController,
  deleteAssetController,
  getAssetByIdController,
  getAssetsController,
  getAssignmentHistoryController,
  returnAssetController,
  updateAssetController,
  updateAssetStatusController,
} from "./AssetManagement.controller.js";
import { verifyJWT } from "../../middlewares/auth.middleware.js";
const router = express.Router();
router.use(verifyJWT);
router.get("/history", getAssignmentHistoryController);
router.get("/", getAssetsController);
router.post("/", createAssetController);
router.get("/:id", getAssetByIdController);
router.put("/:id", updateAssetController);
router.delete("/:id", deleteAssetController);
router.patch("/:id/status", updateAssetStatusController);
router.post("/:id/assign", assignAssetController);
router.post("/:id/return", returnAssetController);
router.get("/:id/history", getAssignmentHistoryController);
export default router;
