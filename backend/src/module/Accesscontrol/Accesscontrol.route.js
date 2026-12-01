import express from "express";
import {
  getAll,
  getByEmployeeId,
  create,
  update,
  remove,
  getHierarchy,
} from "./Accesscontrol.controller.js";

const router = express.Router();

router.get("/", getAll);
router.get("/employee/:employeeId", getByEmployeeId);
router.post("/", create);
router.put("/:id", update);
router.delete("/:id", remove);
router.get("/hierarchy", getHierarchy);

export default router;
