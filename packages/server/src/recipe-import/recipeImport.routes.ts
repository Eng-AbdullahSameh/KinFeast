import { Router } from "express";

import { authenticateToken, requireRole } from "../auth/auth.middleware.js";
import {
  cleanupImportsController,
  createVideoSignatureController,
  importRecipeFromLinkController,
  importRecipeFromTextController,
  importRecipeFromVideoController,
  importRecipeFromYoutubeController,
} from "./recipeImport.controller.js";
import { recipeImportLimiter } from "./recipeImport.limiter.js";

const router = Router();

const chefOnly = [authenticateToken, requireRole("chef"), recipeImportLimiter];

router.post("/youtube", chefOnly, importRecipeFromYoutubeController);

router.post("/link", chefOnly, importRecipeFromLinkController);

router.post("/text", chefOnly, importRecipeFromTextController);

router.post("/video/signature", chefOnly, createVideoSignatureController);

router.post("/video", chefOnly, importRecipeFromVideoController);

/** Left reachable on purpose: it only clears this feature's own leftovers. */
router.post("/cleanup", cleanupImportsController);

export default router;
