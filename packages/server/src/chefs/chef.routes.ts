import { Router } from "express";

import {
  getChefByUsernameController,
  getFeaturedChefsController,
  getPublicChefsController,
  getMyFollowersController,
} from "./chef.controller.js";
import { authenticateToken, requireRole } from "../auth/auth.middleware.js";
import { recordChefProfileViewController } from "./chefAnalytics.controller.js";
import { sendChefMessageController } from "./chefContact.controller.js";

const router = Router();

router.get("/", getPublicChefsController);

router.get(
  "/me/followers",
  authenticateToken,
  requireRole("chef"),
  getMyFollowersController,
);
router.get("/featured", getFeaturedChefsController);
router.post("/:username/profile-view", recordChefProfileViewController);
router.post("/:username/message", sendChefMessageController);
router.get("/:username", getChefByUsernameController);

export default router;
