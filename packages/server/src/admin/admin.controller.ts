import type { Response } from "express";
import type { AuthenticatedRequest } from "../auth/auth.middleware.js";
import {
  listNewsletterSubscribers,
  sendNewsletter,
} from "../newsletter/newsletter.service.js";
import { buildNotificationEmail } from "../notifications/notification.email.js";
import { isMailConfigured, sendMail } from "../mail/mail.service.js";
import { createAnnouncement, listAnnouncements } from "../notifications/notification.service.js";
import {
  finishAccountDeletion,
  listClosedAccounts,
  restoreClosedAccount,
} from "./admin.accounts.service.js";
import { getAdminDashboard } from "./admin.service.js";
import { getAdminUsers } from "./admin.users.service.js";
import { getAdminChefs } from "./admin.chefs.service.js";
import {
  getAdminModerationQueue,
  getAdminRecipeFilters,
  getAdminRecipes,
} from "./admin.recipes.service.js";
import { getAdminAnalytics } from "./admin.analytics.service.js";

export const getAdminDashboardController = async (
  _req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  try {
    const dashboard = await getAdminDashboard();

    res.status(200).json({
      success: true,
      dashboard,
    });
  } catch (error) {
    console.error("Admin dashboard error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to load admin dashboard.",
    });
  }
};

export const getAdminUsersController = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  try {
    const search = typeof req.query.search === "string" ? req.query.search : "";

    const role =
      req.query.role === "user" ||
      req.query.role === "chef" ||
      req.query.role === "admin"
        ? req.query.role
        : undefined;

    const parsedPage = Number(req.query.page);
    const parsedLimit = Number(req.query.limit);

    const page =
      Number.isFinite(parsedPage) && parsedPage > 0
        ? Math.floor(parsedPage)
        : 1;

    const limit =
      Number.isFinite(parsedLimit) && parsedLimit > 0
        ? Math.floor(parsedLimit)
        : 12;

    const result = await getAdminUsers({
      search,
      role,
      page,
      limit,
    });

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error("Admin users error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to load admin users.",
    });
  }
};

export const getAdminChefsController = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  try {
    const search = typeof req.query.search === "string" ? req.query.search : "";

    const parsedPage = Number(req.query.page);
    const parsedLimit = Number(req.query.limit);

    const page =
      Number.isFinite(parsedPage) && parsedPage > 0
        ? Math.floor(parsedPage)
        : 1;

    const limit =
      Number.isFinite(parsedLimit) && parsedLimit > 0
        ? Math.floor(parsedLimit)
        : 12;

    const result = await getAdminChefs({
      search,
      page,
      limit,
    });

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error("Admin chefs error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to load admin chefs.",
    });
  }
};

export const getAdminRecipesController = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  try {
    const search = typeof req.query.search === "string" ? req.query.search : "";

    const status = typeof req.query.status === "string" ? req.query.status : "";

    const category =
      typeof req.query.category === "string" ? req.query.category : "";

    const cuisine =
      typeof req.query.cuisine === "string" ? req.query.cuisine : "";

    const parsedPage = Number(req.query.page);
    const parsedLimit = Number(req.query.limit);

    const page =
      Number.isFinite(parsedPage) && parsedPage > 0
        ? Math.floor(parsedPage)
        : 1;

    const limit =
      Number.isFinite(parsedLimit) && parsedLimit > 0
        ? Math.floor(parsedLimit)
        : 12;

    const result = await getAdminRecipes({
      search,
      status,
      category,
      cuisine,
      page,
      limit,
    });

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error("Admin recipes error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to load recipes.",
    });
  }
};

export const getAdminRecipeFiltersController = async (
  _req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  try {
    const result = await getAdminRecipeFilters();

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error("Admin recipe filters error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to load recipe filters.",
    });
  }
};

export const getAdminModerationController = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  try {
    const search = typeof req.query.search === "string" ? req.query.search : "";

    const parsedPage = Number(req.query.page);
    const parsedLimit = Number(req.query.limit);

    const page =
      Number.isFinite(parsedPage) && parsedPage > 0
        ? Math.floor(parsedPage)
        : 1;

    const limit =
      Number.isFinite(parsedLimit) && parsedLimit > 0
        ? Math.floor(parsedLimit)
        : 12;

    const result = await getAdminModerationQueue({
      search,
      page,
      limit,
    });

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error("Admin moderation error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to load moderation queue.",
    });
  }
};

export const getAdminNewsletterController = async (
  _req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  try {
    const newsletter = await listNewsletterSubscribers();
    res.status(200).json({ success: true, ...newsletter });
  } catch (error) {
    console.error("Admin newsletter error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to load newsletter subscribers.",
    });
  }
};

export const getAdminAnnouncementsController = async (
  _req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  try {
    const announcements = await listAnnouncements();
    res.status(200).json({ success: true, announcements });
  } catch (error) {
    console.error("Admin announcements error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to load announcements.",
    });
  }
};

export const sendAdminAnnouncementController = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  try {
    const title = typeof req.body?.title === "string" ? req.body.title.trim() : "";
    const message =
      typeof req.body?.message === "string" ? req.body.message.trim() : "";

    if (title.length < 3 || title.length > 120) {
      res.status(400).json({
        success: false,
        message: "Give the announcement a title of 3 to 120 characters.",
      });
      return;
    }

    if (message.length < 3 || message.length > 1000) {
      res.status(400).json({
        success: false,
        message: "Write a message of 3 to 1000 characters.",
      });
      return;
    }

    const result = await createAnnouncement(title, message);
    res.status(201).json({ success: true, ...result });
  } catch (error) {
    console.error("Send announcement error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to send the announcement.",
    });
  }
};

export const getAdminAnalyticsController = async (
  _req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  try {
    const analytics = await getAdminAnalytics();
    res.status(200).json({ success: true, analytics });
  } catch (error) {
    console.error("Admin analytics error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to load admin analytics.",
    });
  }
};

export const getClosedAccountsController = async (
  _req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  try {
    const accounts = await listClosedAccounts();
    res.status(200).json({ success: true, accounts });
  } catch (error) {
    console.error("Closed accounts error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to load closed accounts.",
    });
  }
};

export const restoreClosedAccountController = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  try {
    const account = await restoreClosedAccount(String(req.params.id));
    res.status(200).json({ success: true, account });
  } catch (error) {
    if (error instanceof Error && error.message === "ACCOUNT_NOT_CLOSED") {
      res.status(404).json({
        success: false,
        message: "That account is not closed.",
      });
      return;
    }

    console.error("Restore account error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to restore the account.",
    });
  }
};

export const finishAccountDeletionController = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  try {
    const result = await finishAccountDeletion(String(req.params.id));
    res.status(200).json({ success: true, ...result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";

    if (message === "ACCOUNT_NOT_CLOSED" || message === "ACCOUNT_NOT_FOUND") {
      res.status(404).json({ success: false, message: "That account is not closed." });
      return;
    }

    if (message === "ADMIN_CANNOT_DELETE") {
      res.status(403).json({
        success: false,
        message: "An administrator account cannot be deleted.",
      });
      return;
    }

    console.error("Finish account deletion error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to finish the deletion.",
    });
  }
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const readText = (value: unknown): string =>
  typeof value === "string" ? value.trim() : "";

/**
 * Sends the newsletter the admin composed. A test goes to one address; a real
 * send needs `confirm: true`, so a stray request cannot mail the whole list.
 */
export const sendAdminNewsletterController = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  try {
    const mode = req.body?.mode === "test" ? "test" : "all";

    const draft = {
      subjectAr: readText(req.body?.subjectAr),
      subjectEn: readText(req.body?.subjectEn),
      bodyAr: readText(req.body?.bodyAr),
      bodyEn: readText(req.body?.bodyEn),
    };

    if (draft.subjectAr.length < 3 || draft.subjectAr.length > 160) {
      res.status(400).json({
        success: false,
        message: "Write an Arabic subject of 3 to 160 characters.",
      });
      return;
    }

    if (draft.bodyAr.length < 10 || draft.bodyAr.length > 5000) {
      res.status(400).json({
        success: false,
        message: "Write an Arabic message of 10 to 5000 characters.",
      });
      return;
    }

    if (draft.subjectEn.length > 160 || draft.bodyEn.length > 5000) {
      res.status(400).json({
        success: false,
        message: "The English version is longer than the limit.",
      });
      return;
    }

    if (!isMailConfigured()) {
      res.status(503).json({
        success: false,
        code: "EMAIL_NOT_CONFIGURED",
        message: "Email sending is not set up yet.",
      });
      return;
    }

    if (mode === "test") {
      const to = readText(req.body?.to).toLowerCase();

      if (!EMAIL_PATTERN.test(to)) {
        res.status(400).json({
          success: false,
          message: "Enter a valid address for the test send.",
        });
        return;
      }

      const result = await sendNewsletter(draft, { mode: "test", to });

      res.status(result.sent > 0 ? 200 : 502).json({
        success: result.sent > 0,
        result,
        message:
          result.sent > 0
            ? `Test message sent to ${to}.`
            : `The test message could not be sent: ${result.errors[0] ?? "unknown error"}`,
      });
      return;
    }

    if (req.body?.confirm !== true) {
      res.status(400).json({
        success: false,
        code: "CONFIRMATION_REQUIRED",
        message: "Confirm the send before the message goes to the list.",
      });
      return;
    }

    const result = await sendNewsletter(draft, { mode: "all" });

    res.status(200).json({ success: true, result });
  } catch (error) {
    console.error("Admin newsletter send error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to send the newsletter.",
    });
  }
};

/**
 * Sends one of the transactional templates to a single address so the wording
 * can be checked without touching a real user's inbox.
 */
export const sendAdminMailTestController = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  try {
    const to = readText(req.body?.to).toLowerCase();
    const kind = readText(req.body?.kind);

    if (!EMAIL_PATTERN.test(to)) {
      res.status(400).json({
        success: false,
        message: "Enter a valid address for the test send.",
      });
      return;
    }

    if (
      kind !== "recipe_approved" &&
      kind !== "recipe_rejected" &&
      kind !== "application_status"
    ) {
      res.status(400).json({
        success: false,
        message: "Unknown email kind.",
      });
      return;
    }

    if (!isMailConfigured()) {
      res.status(503).json({
        success: false,
        code: "EMAIL_NOT_CONFIGURED",
        message: "Email sending is not set up yet.",
      });
      return;
    }

    const sample: Record<string, Record<string, unknown>> = {
      recipe_approved: {
        recipeTitle: "Chicken and Waffles",
        recipeSlug: "chicken-and-waffles",
        recipeId: 100,
      },
      recipe_rejected: {
        recipeTitle: "Chicken and Waffles",
        recipeSlug: "chicken-and-waffles",
        recipeId: 100,
      },
      application_status: {
        status: "shortlisted",
        jobTitle: "Chef de Partie",
        jobSlug: "chef-de-partie",
        applicationId: 1,
      },
    };

    const message = buildNotificationEmail(
      kind,
      { name: "Abdullah", email: to },
      sample[kind],
    );

    if (!message) {
      res.status(400).json({
        success: false,
        message: "No email template for that kind.",
      });
      return;
    }

    await sendMail({ ...message, to });

    res.status(200).json({
      success: true,
      message: `Test ${kind} email sent to ${to}.`,
    });
  } catch (error) {
    console.error("Admin mail test error:", error);

    res.status(500).json({
      success: false,
      message:
        error instanceof Error && error.message.startsWith("EMAIL_")
          ? `The provider refused the message: ${error.message.slice(0, 200)}`
          : "Unable to send the test email.",
    });
  }
};
