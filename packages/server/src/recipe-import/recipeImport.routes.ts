import { Router } from "express";

import { authenticateToken, requireRole } from "../auth/auth.middleware.js";
import {
  importRecipeFromLinkController,
  importRecipeFromTextController,
  importRecipeFromYoutubeController,
} from "./recipeImport.controller.js";
import { recipeImportLimiter } from "./recipeImport.limiter.js";

const router = Router();

const chefOnly = [authenticateToken, requireRole("chef"), recipeImportLimiter];

router.post("/youtube", chefOnly, importRecipeFromYoutubeController);

router.post("/link", chefOnly, importRecipeFromLinkController);

router.post("/text", chefOnly, importRecipeFromTextController);

export default router;
