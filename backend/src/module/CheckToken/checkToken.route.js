import express from "express";
import { checkAuth, userLogout } from "./checkToken.controller.js";
import { verifyJWT } from "../../middlewares/auth.middleware.js";

const router = express.Router();

// check-auth par verifyJWT nahi: ye khud token check aur refresh karta hai
router.get("/check-auth", checkAuth);
router.post("/logout", verifyJWT, userLogout);

export default router;
