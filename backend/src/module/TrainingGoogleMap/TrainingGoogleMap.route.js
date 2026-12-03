import express from "express";
import {
  fetchQuestions,
  saveQuestions,
  submitMapAnswers,
  fetchMyMapAnswers,
  fetchAllMapAnswers,
} from "./trainingGoogleMap.controller.js";
import { verifyJWT } from "../../middlewares/auth.middleware.js"; // path apne hisaab se

const router = express.Router();

// questions (admin banata hai, sabke liye same)
router.get("/questions", fetchQuestions);
router.post("/questions", saveQuestions);

// answers (har employee ke apne alag) -> login zaruri
router.post("/submit", verifyJWT, submitMapAnswers);
router.get("/my", verifyJWT, fetchMyMapAnswers);

// tracking page: saare employees ke answers
router.get("/all", fetchAllMapAnswers);

export default router;
