import { Router } from "express";
import {
  addTypingScores,
  deleteTypingScore,
  getTrackTypingScores,
  getTypingScores,
  saveMyTypingScore,
} from "./trainingTyping.controller.js";
import { verifyJWT } from "../../middlewares/auth.middleware.js";

const router = Router();

router.post("/", addTypingScores);
router.get("/track", verifyJWT, getTrackTypingScores); // HR track table

router.get("/", verifyJWT, getTypingScores);
router.post("/me", verifyJWT, saveMyTypingScore);
router.delete("/:id", deleteTypingScore);

export default router;
