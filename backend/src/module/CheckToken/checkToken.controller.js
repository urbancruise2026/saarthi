import jwt from "jsonwebtoken";
import { findUserById, updateUserRefreshToken } from "./checkToken.model.js";
import {
  clientInfo,
  logLoginEvent,
  touchSession,
} from "../user/staff.repository.js";
import { ApiResponse } from "../../utils/ApiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const ACCESS_SECONDS = 15 * 60;

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
};

const unauthorized = (res, message) => {
  res.clearCookie("accessToken", cookieOptions);
  res.clearCookie("refreshToken", cookieOptions);
  return res
    .status(401)
    .json({ success: false, message, isAuthenticated: false });
};

const toResponse = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role_id: user.role_id,
  role_name: user.role_name,
  department_id: user.department_id,
  manager_id: user.manager_id,
  is_active: user.is_active,
});

// Token galat ya expire ho to null
const verify = (token, secret) => {
  if (!token) return null;
  try {
    return jwt.verify(token, secret);
  } catch {
    return null;
  }
};

export const checkAuth = async (req, res) => {
  try {
    const { accessToken, refreshToken } = req.cookies;

    const access = verify(accessToken, process.env.ACCESS_TOKEN_SECRET);
    const refresh = access
      ? null
      : verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);
    const decoded = access || refresh;

    if (!decoded)
      return unauthorized(res, "Session expired, please login again");

    const user = await findUserById(decoded.id);
    if (!user) return unauthorized(res, "User not found");
    if (user.is_active === 0)
      return unauthorized(res, "User account is deactivated");

    if (refresh) {
      // Naya access token refresh token (11 PM) se aage nahi jayega
      const now = Math.floor(Date.now() / 1000);
      const exp = Math.min(now + ACCESS_SECONDS, refresh.exp);

      const newAccessToken = jwt.sign(
        { id: user.id, role_id: user.role_id, email: user.email, exp },
        process.env.ACCESS_TOKEN_SECRET,
      );

      res.cookie("accessToken", newAccessToken, {
        ...cookieOptions,
        maxAge: (exp - now) * 1000,
      });

      try {
        if (await touchSession(refreshToken)) {
          await logLoginEvent({
            staffId: user.id,
            eventType: "token_refresh",
            ...clientInfo(req),
          });
        }
      } catch (sessionError) {
        console.error("Session update failed:", sessionError.message);
      }
    }

    return res.status(200).json({
      success: true,
      isAuthenticated: true,
      data: toResponse(user),
    });
  } catch (error) {
    console.error("Check auth error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      isAuthenticated: false,
    });
  }
};

export const userLogout = asyncHandler(async (req, res) => {
  await updateUserRefreshToken(
    req.user.id,
    null,
    req.cookies?.refreshToken || null,
  );
  await logLoginEvent({
    staffId: req.user.id,
    eventType: "logout",
    ...clientInfo(req),
  });

  return res
    .status(200)
    .clearCookie("accessToken", cookieOptions)
    .clearCookie("refreshToken", cookieOptions)
    .json(new ApiResponse(200, [], "User Logged Out Successfully"));
});
