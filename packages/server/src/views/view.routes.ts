import { Router } from "express";
import {
  getRecipeViewCountController,
  recordRecipeViewController,
} from "./view.controller.js";

const router = Router();

// Viewing a published recipe is public. The controller records either the
// authenticated account or an anonymous visitor key.
router.post(
  "/recipes/:id/views",
  recordRecipeViewController,
);

router.get(
  "/recipes/:id/views/count",
  getRecipeViewCountController,
);

export default router;
