import { Router } from "express";

import { authenticateToken, requireRole } from "../auth/auth.middleware.js";
import {
  cleanupImportsController,
  createVideoSessionController,
  importRecipeFromLinkController,
  importRecipeFromTextController,
  importRecipeFromYoutubeController,
  videoImportStepController,
} from "./recipeImport.controller.js";
import {
  recipeImportLimiter,
  recipeImportStepLimiter,
} from "./recipeImport.limiter.js";

const router = Router();

const chefOnly = [authenticateToken, requireRole("chef"), recipeImportLimiter];

/** Same auth, wider budget: the client polls this while Google prepares the file. */
const chefPolling = [
  authenticateToken,
  requireRole("chef"),
  recipeImportStepLimiter,
];

router.post("/youtube", chefOnly, importRecipeFromYoutubeController);

router.post("/link", chefOnly, importRecipeFromLinkController);

router.post("/text", chefOnly, importRecipeFromTextController);

router.post("/video/session", chefOnly, createVideoSessionController);

router.post("/video/step", chefPolling, videoImportStepController);

/**
 * Left reachable on purpose: it only clears this feature's own leftovers. It
 * answers GET as well, because that is how the daily Vercel cron calls it.
 */
router.get("/cleanup", cleanupImportsController);
router.post("/cleanup", cleanupImportsController);

export default router;
