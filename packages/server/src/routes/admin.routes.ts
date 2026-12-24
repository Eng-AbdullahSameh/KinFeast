import {
  listRecipeReportsController,
  setRecipeReportStatusController,
} from "../reports/recipeReport.controller.js";
import { Router } from "express";

import {
  approveRecipeController,
  rejectRecipeController,
  getPendingRecipesController,
} from "../recipes/recipe.controller.js";

import { authenticateToken, requireRole } from "../auth/auth.middleware.js";

import {
  getContactMessagesController,
  updateContactMessageStatusController,
} from "../contact/contact.controller.js";

import {
  getReviewReportsController,
  updateReviewReportStatusController,
} from "../reviews/reviewReport.controller.js";

import { getAdminApiKeysController } from "../public-api/apiKey.controller.js";

import {
  getAdminChefsController,
  getAdminDashboardController,
  getAdminRecipeFiltersController,
  getAdminRecipesController,
  getAdminUsersController,
  getAdminAnalyticsController,
  getAdminNewsletterController,
  getAdminAnnouncementsController,
  getClosedAccountsController,
  restoreClosedAccountController,
  finishAccountDeletionController,
  sendAdminAnnouncementController,
  getAdminModerationController,
  sendAdminNewsletterController,
  sendAdminMailTestController,
} from "../admin/admin.controller.js";

const router = Router();

router.patch(
  "/recipes/:id/approve",
  authenticateToken,
  requireRole("admin"),
  approveRecipeController,
);

router.patch(
  "/recipes/:id/reject",
  authenticateToken,
  requireRole("admin"),
  rejectRecipeController,
);

router.get(
  "/recipes/pending",
  authenticateToken,
  requireRole("admin"),
  getPendingRecipesController,
);

router.get(
  "/dashboard",
  authenticateToken,
  requireRole("admin"),
  getAdminDashboardController,
);

router.get(
  "/users",
  authenticateToken,
  requireRole("admin"),
  getAdminUsersController,
);

router.get(
  "/chefs",
  authenticateToken,
  requireRole("admin"),
  getAdminChefsController,
);

router.get(
  "/recipes",
  authenticateToken,
  requireRole("admin"),
  getAdminRecipesController,
);

router.get(
  "/recipes/filters",
  authenticateToken,
  requireRole("admin"),
  getAdminRecipeFiltersController,
);
router.get(
  "/moderation",
  authenticateToken,
  requireRole("admin"),
  getAdminModerationController,
);
router.get(
  "/recipe-reports",
  authenticateToken,
  requireRole("admin"),
  listRecipeReportsController,
);

router.patch(
  "/recipe-reports/:id",
  authenticateToken,
  requireRole("admin"),
  setRecipeReportStatusController,
);

router.get(
  "/closed-accounts",
  authenticateToken,
  requireRole("admin"),
  getClosedAccountsController,
);

router.post(
  "/closed-accounts/:id/restore",
  authenticateToken,
  requireRole("admin"),
  restoreClosedAccountController,
);

router.delete(
  "/closed-accounts/:id",
  authenticateToken,
  requireRole("admin"),
  finishAccountDeletionController,
);

router.get(
  "/announcements",
  authenticateToken,
  requireRole("admin"),
  getAdminAnnouncementsController,
  getClosedAccountsController,
  restoreClosedAccountController,
  finishAccountDeletionController,
);

router.post(
  "/announcements",
  authenticateToken,
  requireRole("admin"),
  sendAdminAnnouncementController,
);

router.post(
  "/newsletter/send",
  authenticateToken,
  requireRole("admin"),
  sendAdminNewsletterController,
);

router.post(
  "/mail/test",
  authenticateToken,
  requireRole("admin"),
  sendAdminMailTestController,
);

router.get(
  "/newsletter",
  authenticateToken,
  requireRole("admin"),
  getAdminNewsletterController,
  getAdminAnnouncementsController,
  getClosedAccountsController,
  restoreClosedAccountController,
  finishAccountDeletionController,
  sendAdminAnnouncementController,
);

router.get(
  "/analytics",
  authenticateToken,
  requireRole("admin"),
  getAdminAnalyticsController,
  getAdminNewsletterController,
  getAdminAnnouncementsController,
  getClosedAccountsController,
  restoreClosedAccountController,
  finishAccountDeletionController,
  sendAdminAnnouncementController,
);

router.get(
  "/api-keys",
  authenticateToken,
  requireRole("admin"),
  getAdminApiKeysController,
);
router.get(
  "/contact-messages",
  authenticateToken,
  requireRole("admin"),
  getContactMessagesController,
);

router.patch(
  "/contact-messages/:id",
  authenticateToken,
  requireRole("admin"),
  updateContactMessageStatusController,
);

router.get(
  "/review-reports",
  authenticateToken,
  requireRole("admin"),
  getReviewReportsController,
);

router.patch(
  "/review-reports/:id",
  authenticateToken,
  requireRole("admin"),
  updateReviewReportStatusController,
);

export default router;
