// import express from "express";
// import {
//   fetchTestQuestionsAdmin,
//   saveTestQuestions,
//   fetchTestStatus,
//   startTest,
//   submitTest,
//   fetchMyTestAnswers,
//   fetchAllTestResults,
//   resetTest,
// } from "./trainingTest.controller.js";
// import { verifyJWT } from "../../middlewares/auth.middleware.js"; // path apne hisaab se

// const router = express.Router();

// // admin (controller me isManager check hai)
// router.get("/questions", verifyJWT, fetchTestQuestionsAdmin);
// router.post("/questions", verifyJWT, saveTestQuestions);
// router.get("/all", verifyJWT, fetchAllTestResults);
// router.post("/reset", verifyJWT, resetTest);

// // employee
// router.get("/status", verifyJWT, fetchTestStatus);
// router.post("/start", verifyJWT, startTest);
// router.post("/submit", verifyJWT, submitTest);
// router.get("/my", verifyJWT, fetchMyTestAnswers);

// export default router;
