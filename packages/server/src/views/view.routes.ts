import { Router } from "express";
import { optionalAuthenticateToken } from "../auth/auth.middleware.js";
import {
  getRecipeViewCountController,
  recordRecipeViewController,
} from "./view.controller.js";

const router = Router();

// Viewing a published recipe is public. The controller records either the
// authenticated account or an anonymous visitor key, so the route reads the
// bearer token when one is sent and never rejects the request for lacking one.
router.post(
  "/recipes/:id/views",
  optionalAuthenticateToken,
  recordRecipeViewController,
);

router.get(
  "/recipes/:id/views/count",
  getRecipeViewCountController,
);

export default router;
