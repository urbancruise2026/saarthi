import { Router } from "express";
import {
  addTypingScores,
  deleteTypingScore,
  getTypingScores,
  saveMyTypingScore,
} from "./trainingTyping.controller.js";
import { verifyJWT } from "../../middlewares/auth.middleware.js";

const router = Router();

router.post("/", addTypingScores);
router.get("/", verifyJWT, getTypingScores);
router.post("/me", verifyJWT, saveMyTypingScore);
router.delete("/:id", deleteTypingScore);

export default router;
