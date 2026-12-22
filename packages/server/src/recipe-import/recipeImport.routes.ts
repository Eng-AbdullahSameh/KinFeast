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
import { recipeImportLimiter } from "./recipeImport.limiter.js";

const router = Router();

const chefOnly = [authenticateToken, requireRole("chef"), recipeImportLimiter];

router.post("/youtube", chefOnly, importRecipeFromYoutubeController);

router.post("/link", chefOnly, importRecipeFromLinkController);

router.post("/text", chefOnly, importRecipeFromTextController);

router.post("/video/session", chefOnly, createVideoSessionController);

router.post("/video/step", chefOnly, videoImportStepController);

/**
 * Left reachable on purpose: it only clears this feature's own leftovers. It
 * answers GET as well, because that is how the daily Vercel cron calls it.
 */
router.get("/cleanup", cleanupImportsController);
router.post("/cleanup", cleanupImportsController);

export default router;
