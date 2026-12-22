import { Router } from "express";
import {
  login,
  register,
  getMe,
  updateMe,
  forgotPassword,
  resetPassword,
  verifyEmail,
  resendVerification,
  resendVerificationByEmail,
  getChefArea,
  getAdminArea,
} from "./auth.controller.js";

import { authenticateToken, requireRole } from "./auth.middleware.js";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.get("/me", authenticateToken, getMe);
router.put("/me", authenticateToken, updateMe);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
router.post("/verify-email", verifyEmail);
router.post(
  "/resend-verification",
  authenticateToken,
  resendVerification,
  resendVerificationByEmail,
);
router.post("/resend-verification-email", resendVerificationByEmail);
router.get("/chef-area", authenticateToken, requireRole("chef"), getChefArea);
router.get("/admin-area", authenticateToken, requireRole("admin"), getAdminArea);

export default router;
