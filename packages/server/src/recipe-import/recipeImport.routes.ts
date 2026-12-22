import { Router } from "express";

import { authenticateToken, requireRole } from "../auth/auth.middleware.js";
import { importRecipeFromYoutubeController } from "./recipeImport.controller.js";
import { recipeImportLimiter } from "./recipeImport.limiter.js";

const router = Router();

router.post(
  "/youtube",
  authenticateToken,
  requireRole("chef"),
  recipeImportLimiter,
  importRecipeFromYoutubeController,
);

export default router;
