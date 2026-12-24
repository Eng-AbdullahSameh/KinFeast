import type { Request, Response } from "express";

import { subscribeToNewsletter } from "./newsletter.service.js";
import { sharedLimit } from "../config/sharedLimit.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const WINDOW_MS = 15 * 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 10;
const requestLog = new Map<string, { count: number; resetAt: number }>();

const getClientKey = (req: Request) => {
  const forwardedFor = req.headers["x-forwarded-for"];
  const forwardedIp = Array.isArray(forwardedFor)
    ? forwardedFor[0]
    : forwardedFor?.split(",")[0]?.trim();
  return forwardedIp || req.ip || "unknown";
};

const isRateLimited = (key: string) => {
  const now = Date.now();
  const current = requestLog.get(key);
  if (!current || current.resetAt <= now) {
    requestLog.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  if (current.count >= MAX_REQUESTS_PER_WINDOW) return true;
  current.count += 1;
  return false;
};

export const subscribeController = async (req: Request, res: Response) => {
  const email = typeof req.body?.email === "string" ? req.body.email : "";
  const source = typeof req.body?.source === "string" ? req.body.source : "footer";

  if (!EMAIL_PATTERN.test(email.trim())) {
    return res.status(400).json({
      success: false,
      message: "Please enter a valid email address.",
    });
  }

  const clientKey = getClientKey(req);
  const shared = await sharedLimit(
    "kinfeast:newsletter",
    MAX_REQUESTS_PER_WINDOW,
    WINDOW_MS / 1000,
    clientKey,
  );

  if (shared === false || (shared === null && isRateLimited(clientKey))) {
    return res.status(429).json({
      success: false,
      message: "Too many attempts. Please try again later.",
    });
  }

  try {
    const result = await subscribeToNewsletter({ email, source });
    return res.status(200).json({
      success: true,
      alreadySubscribed: result.alreadySubscribed,
      message: result.alreadySubscribed
        ? "You are already on the list."
        : "Thanks for subscribing!",
    });
  } catch (error) {
    console.error("Unable to subscribe to the newsletter:", error);
    return res.status(500).json({
      success: false,
      message: "We couldn't save your email. Please try again.",
    });
  }
};
