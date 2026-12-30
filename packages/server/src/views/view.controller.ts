import type { Request, Response } from "express";
import type { AuthenticatedRequest } from "../auth/auth.middleware.js";
import {
  getRecipeForView,
  getRecipeViewCount,
  recordRecipeView,
} from "./view.service.js";
import { resolveViewerCountry } from "../lib/country.js";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const recordRecipeViewController = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  try {
    const recipeId =
      typeof req.params.id === "string" ? req.params.id : undefined;

    if (!recipeId) {
      res.status(400).json({
        success: false,
        message: "Recipe ID is required.",
      });
      return;
    }

    const recipe = await getRecipeForView(recipeId);

    if (!recipe) {
      res.status(404).json({
        success: false,
        message: "Recipe not found.",
      });
      return;
    }

    const userId = req.user?.userId ?? null;
    const visitorKeyHeader = req.headers["x-visitor-key"];
    const visitorKey =
      typeof visitorKeyHeader === "string" ? visitorKeyHeader.trim() : null;

    if (!userId && (!visitorKey || !UUID_PATTERN.test(visitorKey))) {
      res.status(400).json({
        success: false,
        message: "A valid visitor key is required.",
      });
      return;
    }

    const country = await resolveViewerCountry(req, userId);
    const view = await recordRecipeView(
      userId,
      userId ? null : visitorKey,
      recipeId,
      country,
    );

    if (!view) {
      res.status(200).json({
        success: true,
        message: "Recipe view already recorded.",
        new_view: false,
      });
      return;
    }

    res.status(201).json({
      success: true,
      message: "Recipe view recorded successfully.",
      new_view: true,
      view,
    });
  } catch (error) {
    console.error("Record recipe view error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to record recipe view.",
    });
  }
};

export const getRecipeViewCountController = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const recipeId =
      typeof req.params.id === "string" ? req.params.id : undefined;

    if (!recipeId) {
      res.status(400).json({
        success: false,
        message: "Recipe ID is required.",
      });
      return;
    }

    const recipe = await getRecipeForView(recipeId);

    if (!recipe) {
      res.status(404).json({
        success: false,
        message: "Recipe not found.",
      });
      return;
    }

    const viewCount = await getRecipeViewCount(recipeId);

    res.status(200).json({
      success: true,
      view_count: viewCount,
    });
  } catch (error) {
    console.error("Get recipe view count error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to fetch recipe view count.",
    });
  }
};
