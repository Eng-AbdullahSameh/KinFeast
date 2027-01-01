import { timingSafeEqual } from "node:crypto";

import express, { Router } from "express";
import type { RequestHandler } from "express";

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

/** Constant-time compare, so the secret cannot be guessed a byte at a time. */
const equalsSecret = (given: string, expected: string): boolean => {
  const a = Buffer.from(given);
  const b = Buffer.from(expected);

  return a.length === b.length && timingSafeEqual(a, b);
};

/**
 * The daily sweep is the one route the Vercel cron calls, and a cron request
 * carries no account. It authenticates with `Authorization: Bearer
 * <CRON_SECRET>` instead, which Vercel adds automatically once CRON_SECRET is
 * set on the project. Everyone else needs a real account: a chef for the
 * ordinary sweep, an admin for `?force=1`, which deletes every in-flight
 * import rather than only the leftovers.
 */
const requireCleanupAccess: RequestHandler = (req, res, next) => {
  const secret = process.env.CRON_SECRET?.trim();
  const header = req.headers.authorization;
  const force = req.query.force === "1";

  if (secret && header && equalsSecret(header, `Bearer ${secret}`)) {
    if (force) {
      res.status(403).json({
        success: false,
        message: "The cron sweep cannot force a cleanup.",
      });

      return;
    }

    next();
    return;
  }

  authenticateToken(req, res, () => {
    const role = req.user?.role;

    if (force && role !== "admin") {
      res.status(403).json({
        success: false,
        message: "Only an admin can force a cleanup.",
      });

      return;
    }

    if (!force && role !== "chef" && role !== "admin") {
      res.status(403).json({
        success: false,
        message: "You do not have permission to perform this action.",
      });

      return;
    }

    next();
  });
};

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
 * The daily sweep. It only ever deletes this feature's own uploads, but it used
 * to answer anyone: it now takes the cron secret or a signed-in chef, and
 * `?force=1` an admin. It answers GET as well, because that is how the daily
 * Vercel cron calls it.
 */
router.get("/cleanup", requireCleanupAccess, cleanupImportsController);
router.post("/cleanup", requireCleanupAccess, cleanupImportsController);

export default router;
