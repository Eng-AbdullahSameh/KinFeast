import express from "express";
import type { ErrorRequestHandler, RequestHandler } from "express";
import cors from "cors";
import dotenv from "dotenv";
import { apiLimiter, authLimiter, publicApiLimiter, securityHeaders } from "./config/security.js";
import { corsOptions } from "./config/cors.js";
import healthRoutes from "./routes/health.routes.js";
import authRoutes from "./auth/auth.routes.js";
import recipeRoutes from "./recipes/recipe.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import meRoutes from "./me/me.routes.js";
import favoriteRoutes from "./favorites/favorite.routes.js";
import followRoutes from "./follows/follow.routes.js";
import reviewRoutes from "./reviews/review.routes.js";
import likeRoutes from "./likes/like.routes.js";
import ingredientRoutes from "./ingredients/ingredient.routes.js";
import recipeIngredientRoutes from "./recipe-ingredients/recipeIngredient.routes.js";
import recipeMediaRoutes from "./recipe-media/recipeMedia.routes.js";
import viewRoutes from "./views/view.routes.js";
import cuisineRoutes from "./cuisines/cuisine.routes.js";
import recipeCategoryRoutes from "./recipe-categories/recipeCategory.routes.js";
import marketingRoutes from "./marketing/marketing.routes.js";
import uploadRoutes from "./uploads/upload.routes.js";
import chefRoutes from "./chefs/chef.routes.js";
import contactRoutes from "./contact/contact.routes.js";
import careersRoutes from "./careers/careers.routes.js";
import newsletterRoutes from "./newsletter/newsletter.routes.js";
import notificationRoutes from "./notifications/notification.routes.js";
import collectionRoutes from "./collections/collection.routes.js";
import recipeReportRoutes from "./reports/recipeReport.routes.js";
import { isMailConfigured } from "./mail/mail.service.js";
import publicApiRoutes from "./public-api/publicApi.routes.js";
import recipeImportRoutes from "./recipe-import/recipeImport.routes.js";

dotenv.config();
const app = express();

// Vercel terminates TLS in front of the function, so the client IP arrives in
// X-Forwarded-For; one hop of trust is what the rate limiter needs.
app.set("trust proxy", 1);

app.use(securityHeaders);
// Only the site's own origins can read answers in a browser; the public API
// stays open because it is documented for third parties. See config/cors.ts.
app.use(cors(corsOptions));
// A long recording is read in five-minute pieces, and one piece needs more room
// than the rest of the app. That route parses its own body, so the 1MB ceiling
// below leaves it alone.
app.use((req, res, next) => {
  if (req.path === "/api/recipe-import/audio/part") return next();

  return express.json({ limit: "1mb" })(req, res, next);
});

app.use("/api/health", healthRoutes);

app.use("/api/auth", authLimiter);
app.use("/api/public", publicApiLimiter);
app.use("/api", apiLimiter);
app.use("/api/auth", authRoutes);
app.use("/api/recipes", recipeRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/me", meRoutes);
app.use("/api", favoriteRoutes);
app.use("/api", followRoutes);
app.use("/api", reviewRoutes);
app.use("/api", likeRoutes);
app.use("/api", ingredientRoutes);
app.use("/api", recipeIngredientRoutes);
app.use("/api", recipeMediaRoutes);
app.use("/api", viewRoutes);
app.use("/api/cuisines", cuisineRoutes);
app.use("/api/recipe-categories", recipeCategoryRoutes);
app.use("/api/recipe-import", recipeImportRoutes);
app.use("/api/marketing", marketingRoutes);
app.use("/api/uploads", uploadRoutes);
app.use("/api/chefs", chefRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api/careers", careersRoutes);
app.use("/api/newsletter", newsletterRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/collections", collectionRoutes);
app.use("/api", recipeReportRoutes);
app.use("/api/public", publicApiRoutes);

/**
 * Anything under /api that no route matched answers in JSON, like every other
 * response, instead of Express's HTML "Cannot GET" page.
 */
const notFoundHandler: RequestHandler = (_req, res) => {
  res.status(404).json({
    success: false,
    message: "Not found.",
  });
};

app.use(notFoundHandler);

/**
 * Body-parser failures (a truncated or malformed JSON body, an oversized one)
 * are client mistakes, not crashes, and they answer in the same shape as the
 * rest of the API rather than with Express's HTML error page.
 */
const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  const type = (error as { type?: string } | null)?.type;

  if (type === "entity.parse.failed") {
    res.status(400).json({
      success: false,
      message: "The request body is not valid JSON.",
    });

    return;
  }

  if (type === "entity.too.large") {
    res.status(413).json({
      success: false,
      message: "The request body is too large.",
    });

    return;
  }

  const status = Number((error as { status?: number } | null)?.status);

  if (Number.isInteger(status) && status >= 400 && status < 500) {
    res.status(status).json({
      success: false,
      message: "The request could not be processed.",
    });

    return;
  }

  console.error("Unhandled API error:", error);

  res.status(500).json({
    success: false,
    message: "Something went wrong. Please try again.",
  });
};

app.use(errorHandler);

const PORT = Number(process.env.PORT) || 5000;

app.listen(PORT, () => {
  console.log(`🚀🚀 KinFeast API running on port ${PORT}`);
  if (!isMailConfigured()) {
    console.warn(
      "[mail] BREVO_API_KEY (or RESEND_API_KEY) and MAIL_FROM are missing; password reset and email confirmation stay disabled.",
    );
  }

  if (
    !process.env.CLOUDINARY_CLOUD_NAME?.trim() ||
    !process.env.CLOUDINARY_API_KEY?.trim() ||
    !process.env.CLOUDINARY_API_SECRET?.trim()
  ) {
    console.warn(
      "[images] Cloudinary settings are incomplete; avatar and recipe image uploads will fail.",
    );
  } else {
    console.log("[images] Cloudinary uploads are configured.");
  }
});
