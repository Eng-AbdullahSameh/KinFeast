import type { Request, Response } from "express";
import bcrypt from "bcrypt";

import {
  getUserById,
  loginUser,
  registerUser,
  updateUserProfile,
} from "./auth.service.js";
import {
  consumeAuthToken,
  createAuthToken,
  findUserByEmail,
  isEmailVerified,
  markEmailVerified,
  setUserPassword,
} from "./authToken.service.js";
import { getAppUrl, isMailConfigured, sendMail } from "../mail/mail.service.js";
import type { LoginInput, RegisterInput, UserRole } from "./auth.types.js";

declare global {
  namespace Express {
    interface Request {
      user?: {
        userId: string;
        role: UserRole;
        iat: number;
        exp: number;
      };
    }
  }
}

export const register = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const {
      name,
      email,
      password,
      role,
      marketingSourceId,
      marketingOtherDetails,
      employer,
      country,
    } = req.body as RegisterInput;
    if (!name || !email || !password || !role || !marketingSourceId) {
      res.status(400).json({
        success: false,
        message:
          "Name, email, password, role, and marketing source are required.",
      });
      return;
    }
    if (role !== "user" && role !== "chef" && role !== "employer") {
      res.status(400).json({
        success: false,
        message: "You can only register as a user, chef or employer.",
      });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters long.",
      });
      return;
    }
    const user = await registerUser({
      name,
      email,
      password,
      role,
      marketingSourceId,
      marketingOtherDetails,
      employer,
      country,
    });

    // The confirmation mail goes out with the account itself, so nobody has to
    // find a resend button before they can sign in. A mail failure never fails
    // the signup: the login page can still send it again.
    if (isMailConfigured()) {
      try {
        const token = await createAuthToken(user.id, "email_verification", 1440);
        const link = `${getAppUrl()}/verify-email?token=${token}`;

        await sendMail({
          to: user.email,
          ...verificationEmail(user.name, link),
        });
      } catch (error) {
        console.error("Registration confirmation email error:", error);
      }
    }

    res.status(201).json({
      success: true,
      message: "Account created successfully.",
      user,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "EMPLOYER_DETAILS_INVALID") {
      res.status(400).json({
        success: false,
        message: "Organization name and type are required.",
      });
      return;
    }
    if (error instanceof Error && error.message === "EMAIL_ALREADY_EXISTS") {
      res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
      return;
    }
    if (error instanceof Error && error.message === "MARKETING_SOURCE_INVALID") {
      res.status(400).json({
        success: false,
        message: "Please select a valid marketing source.",
      });
      return;
    }
    if (
      error instanceof Error &&
      error.message === "MARKETING_OTHER_DETAILS_REQUIRED"
    ) {
      res.status(400).json({
        success: false,
        message: "Please tell us where you heard about KinFeast.",
      });
      return;
    }
    if (
      error instanceof Error &&
      error.message === "MARKETING_OTHER_DETAILS_TOO_LONG"
    ) {
      res.status(400).json({
        success: false,
        message: "Your answer must be 255 characters or fewer.",
      });
      return;
    }    console.error("Registration error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to create account.",
    });
  }
};
export const login = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { email, password } = req.body as LoginInput;
    if (!email || !password) {
      res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
      return;
    }
    const result = await loginUser({
      email,
      password,
    });
    res.status(200).json({
      success: true,
      message: "Login successful.",
      token: result.token,
      user: result.user,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "EMAIL_NOT_VERIFIED") {
      res.status(403).json({
        success: false,
        code: "EMAIL_NOT_VERIFIED",
        message:
          "Confirm your email address before signing in. Check your inbox, or send the confirmation email again.",
      });
      return;
    }

    if (
      error instanceof Error &&
      error.message === "ACCOUNT_SCHEDULED_FOR_DELETION"
    ) {
      res.status(403).json({
        success: false,
        message:
          "This account is scheduled for deletion. Contact KinFeast support to restore it.",
      });
      return;
    }

    if (error instanceof Error && error.message === "INVALID_CREDENTIALS") {
      res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
      return;
    }
    console.error("Login error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to log in.",
    });
  }
};
export const getMe = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }
    const user = await getUserById(req.user.userId);
    if (!user) {
      res.status(404).json({
        success: false,
        message: "User not found.",
      });
      return;
    }
    res.status(200).json({
      success: true,
      message: "Current user retrieved successfully.",
      user,
    });
  } catch (error) {
    console.error("Get current user error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to load current user.",
    });
  }
};
export const getChefArea = async (
  req: Request,
  res: Response,
): Promise<void> => {
  res.status(200).json({
    success: true,
    message: `Chef area accessed by user ${req.user?.userId}.`,
  });
};
export const getAdminArea = async (
  req: Request,
  res: Response,
): Promise<void> => {
  res.status(200).json({
    success: true,
    message: `Admin area accessed by user ${req.user?.userId}.`,
  });
};
export const updateMe = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });

      return;
    }

    const body = req.body as Record<string, unknown>;

    const user = await updateUserProfile(req.user.userId, {
      name: body.name as string | undefined,
      bio: body.bio as string | null | undefined,
      profile_image: body.profile_image as string | null | undefined,
      country: body.country as string | null | undefined,
      currentPassword: body.currentPassword as string | undefined,
      newPassword: body.newPassword as string | undefined,
    });

    res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      user,
    });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";

    const known: Record<string, [number, string]> = {
      USER_NOT_FOUND: [404, "User not found."],
      NAME_INVALID: [400, "Name must be between 2 and 80 characters."],
      BIO_TOO_LONG: [400, "Bio must be 500 characters or fewer."],
      PROFILE_IMAGE_INVALID: [400, "Profile image link is not valid."],
      CURRENT_PASSWORD_REQUIRED: [
        400,
        "Enter your current password to set a new one.",
      ],
      NEW_PASSWORD_TOO_SHORT: [
        400,
        "New password must be at least 8 characters long.",
      ],
      CURRENT_PASSWORD_INVALID: [400, "Current password is incorrect."],
    };

    if (known[code]) {
      res.status(known[code][0]).json({
        success: false,
        message: known[code][1],
      });

      return;
    }

    console.error("Update profile error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to update profile.",
    });
  }
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const mailNotConfigured = (res: Response): void => {
  res.status(503).json({
    success: false,
    code: "EMAIL_NOT_CONFIGURED",
    message: "Email sending is not set up yet.",
  });
};

const emailShell = (arabic: string, english: string) =>
  `<div style="margin:0;padding:24px;background:#fafaf9;font-family:'Segoe UI',Tahoma,Arial,sans-serif;color:#1c1917;line-height:1.6">${arabic}<hr style="border:none;border-top:1px solid #e7e5e4;margin:24px 0" />${english}<p style="margin-top:24px;font-size:12px;color:#78716c">KinFeast &middot; Alexandria, Egypt</p></div>`;

const resetEmail = (name: string, link: string) => ({
  subject: "KinFeast: اختر كلمة مرور جديدة | Choose a new password",
  text: [
    `مرحباً ${name}،`,
    "",
    "استخدم الرابط التالي لاختيار كلمة مرور جديدة. يعمل الرابط مرة واحدة وينتهي خلال 15 دقيقة.",
    link,
    "إذا لم تطلب هذا، يمكنك تجاهل هذه الرسالة.",
    "",
    `Hello ${name},`,
    "",
    "Use this link to choose a new password. It works once and expires in 15 minutes.",
    link,
    "If you did not ask for this, you can ignore this email.",
  ].join("\n"),
  html: emailShell(
    `<div dir="rtl" style="text-align:right"><p>مرحباً ${name}،</p><p>استخدم الرابط التالي لاختيار كلمة مرور جديدة. يعمل الرابط مرة واحدة وينتهي خلال 15 دقيقة.</p><p><a href="${link}" style="color:#c2410c;font-weight:600">اختر كلمة مرور جديدة</a></p><p>إذا لم تطلب هذا، يمكنك تجاهل هذه الرسالة.</p></div>`,
    `<div dir="ltr"><p>Hello ${name},</p><p>Use the link below to choose a new password. It works once and expires in 15 minutes.</p><p><a href="${link}" style="color:#c2410c;font-weight:600">Choose a new password</a></p><p>If you did not ask for this, you can ignore this email.</p></div>`,
  ),
});

const verificationEmail = (name: string, link: string) => ({
  subject: "KinFeast: أكّد بريدك الإلكتروني | Confirm your email",
  text: [
    `مرحباً ${name}،`,
    "",
    "أكّد بريدك الإلكتروني لإكمال إعداد حسابك على KinFeast. ينتهي الرابط خلال 24 ساعة.",
    link,
    "إذا لم تنشئ حساباً، يمكنك تجاهل هذه الرسالة.",
    "",
    `Hello ${name},`,
    "",
    "Confirm your email address to finish setting up your KinFeast account. The link expires in 24 hours.",
    link,
    "If you did not create an account, you can ignore this email.",
  ].join("\n"),
  html: emailShell(
    `<div dir="rtl" style="text-align:right"><p>مرحباً ${name}،</p><p>أكّد بريدك الإلكتروني لإكمال إعداد حسابك على KinFeast. ينتهي الرابط خلال 24 ساعة.</p><p><a href="${link}" style="color:#c2410c;font-weight:600">تأكيد بريدي الإلكتروني</a></p><p>إذا لم تنشئ حساباً، يمكنك تجاهل هذه الرسالة.</p></div>`,
    `<div dir="ltr"><p>Hello ${name},</p><p>Confirm your email address to finish setting up your KinFeast account. The link expires in 24 hours.</p><p><a href="${link}" style="color:#c2410c;font-weight:600">Confirm my email</a></p><p>If you did not create an account, you can ignore this email.</p></div>`,
  ),
});

export const forgotPassword = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { email } = req.body as { email?: string };

    if (!email || !EMAIL_PATTERN.test(email.trim())) {
      res.status(400).json({
        success: false,
        message: "Enter a valid email address.",
      });

      return;
    }

    if (!isMailConfigured()) {
      mailNotConfigured(res);

      return;
    }

    const user = await findUserByEmail(email);

    if (user) {
      const token = await createAuthToken(user.id, "password_reset", 15);
      const link = `${getAppUrl()}/reset-password?token=${token}`;

      await sendMail({
        to: user.email,
        ...resetEmail(user.name, link),
      });
    }

    res.status(200).json({
      success: true,
      message: "If that email has an account, a reset link is on its way.",
    });
  } catch (error) {
    if (error instanceof Error && error.message === "EMAIL_NOT_CONFIGURED") {
      mailNotConfigured(res);

      return;
    }

    console.error("Forgot password error:", error);

    res.status(502).json({
      success: false,
      message: "We could not send the email. Try again in a moment.",
    });
  }
};

export const resetPassword = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { token, password } = req.body as {
      token?: string;
      password?: string;
    };

    if (!token || !password || password.length < 8) {
      res.status(400).json({
        success: false,
        message: "Enter a new password of at least 8 characters.",
      });

      return;
    }

    const userId = await consumeAuthToken(token, "password_reset");

    if (!userId) {
      res.status(400).json({
        success: false,
        message: "This reset link is invalid or has expired.",
      });

      return;
    }

    await setUserPassword(userId, await bcrypt.hash(password, 12));

    res.status(200).json({
      success: true,
      message: "Your password has been changed. You can sign in now.",
    });
  } catch (error) {
    console.error("Reset password error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to reset the password.",
    });
  }
};

export const verifyEmail = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { token } = req.body as { token?: string };

    if (!token) {
      res.status(400).json({
        success: false,
        message: "This confirmation link is incomplete.",
      });

      return;
    }

    const userId = await consumeAuthToken(token, "email_verification");

    if (!userId) {
      res.status(400).json({
        success: false,
        message: "This confirmation link is invalid or has expired.",
      });

      return;
    }

    await markEmailVerified(userId);

    res.status(200).json({
      success: true,
      message: "Your email address is confirmed.",
    });
  } catch (error) {
    console.error("Verify email error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to confirm the email address.",
    });
  }
};

export const resendVerification = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });

      return;
    }

    if (!isMailConfigured()) {
      mailNotConfigured(res);

      return;
    }

    if (await isEmailVerified(req.user.userId)) {
      res.status(200).json({
        success: true,
        message: "This email address is already confirmed.",
      });

      return;
    }

    const user = await getUserById(req.user.userId);

    if (!user) {
      res.status(404).json({
        success: false,
        message: "User not found.",
      });

      return;
    }

    const token = await createAuthToken(user.id, "email_verification", 1440);
    const link = `${getAppUrl()}/verify-email?token=${token}`;

    await sendMail({
      to: user.email,
      ...verificationEmail(user.name, link),
    });

    res.status(200).json({
      success: true,
      message: "Confirmation email sent.",
    });
  } catch (error) {
    if (error instanceof Error && error.message === "EMAIL_NOT_CONFIGURED") {
      mailNotConfigured(res);

      return;
    }

    console.error("Resend verification error:", error);

    res.status(502).json({
      success: false,
      message: "We could not send the email. Try again in a moment.",
    });
  }
};

/**
 * Resend the confirmation link for an address that cannot sign in yet. It
 * always answers the same way, so it cannot be used to discover accounts.
 */
export const resendVerificationByEmail = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const generic = {
    success: true,
    message:
      "If that address still needs confirming, a new confirmation link is on its way.",
  };

  try {
    const email =
      typeof req.body?.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";

    if (!email || !isMailConfigured()) {
      res.status(200).json(generic);
      return;
    }

    const user = await findUserByEmail(email);

    if (!user || user.email_verified_at) {
      res.status(200).json(generic);
      return;
    }

    const token = await createAuthToken(user.id, "email_verification", 1440);
    const link = `${getAppUrl()}/verify-email?token=${token}`;

    await sendMail({ to: user.email, ...verificationEmail(user.name, link) });

    res.status(200).json(generic);
  } catch (error) {
    console.error("Public resend verification error:", error);
    res.status(200).json(generic);
  }
};
