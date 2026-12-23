import express, { Router } from "express";

import { authenticateToken, requireRole } from "../auth/auth.middleware.js";
import {
  cleanupImportsController,
  createVideoSessionController,
  importAudioPartController,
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
 * A long recording arrives as a few five-minute pieces, each one inline in its
 * own request. The larger body limit is set here, on this route only: every
 * other endpoint keeps the 1MB ceiling the app sets.
 */
router.post(
  "/audio/part",
  express.json({ limit: "8mb" }),
  chefPolling,
  importAudioPartController,
);

/**
 * Left reachable on purpose: it only clears this feature's own leftovers. It
 * answers GET as well, because that is how the daily Vercel cron calls it.
 */
router.get("/cleanup", cleanupImportsController);
router.post("/cleanup", cleanupImportsController);

export default router;
