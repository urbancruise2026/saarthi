import express from "express";
import {
  getByEmployeeId,
  create,
  update,
  remove,
  getHierarchy,
  getAllAccessControlsForPinaak,
} from "./Accesscontrol.controller.js";

const router = express.Router();

router.get("/", getAllAccessControlsForPinaak);
router.get("/employee/:employeeId", getByEmployeeId);
router.post("/", create);
router.put("/:id", update);
router.delete("/:id", remove);
router.get("/hierarchy", getHierarchy);

export default router;
