import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { apiLimiter, authLimiter, publicApiLimiter, securityHeaders } from "./config/security.js";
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
app.use(cors());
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
