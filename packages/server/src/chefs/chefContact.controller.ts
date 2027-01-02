import type { Request, Response } from "express";

import { sharedLimit } from "../config/sharedLimit.js";
import { isMailConfigured } from "../mail/mail.service.js";
import {
  getChefContactTarget,
  sendChefContactMessage,
} from "./chefContact.service.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Same ceiling as the site's contact form: five messages per visitor per
// quarter hour. A second, tighter counter stops one visitor from filling a
// single chef's inbox even inside that allowance.
const WINDOW_MS = 15 * 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 5;
const CHEF_WINDOW_MS = 60 * 60 * 1000;
const MAX_REQUESTS_PER_CHEF = 3;

const NAME_MAX = 100;
const EMAIL_MAX = 254;
const MESSAGE_MAX = 2000;

const requestLog = new Map<string, { count: number; resetAt: number }>();

/**
 * Counts one hit in memory. Used when Upstash is not configured, and when it is
 * configured but unreachable, so a Redis hiccup never turns the form off.
 */
const memoryLimited = (
  key: string,
  max: number,
  windowMs: number,
): boolean => {
  const now = Date.now();
  const current = requestLog.get(key);

  if (!current || current.resetAt <= now) {
    requestLog.set(key, { count: 1, resetAt: now + windowMs });

    return false;
  }

  if (current.count >= max) return true;

  current.count += 1;

  return false;
};

const cleanupRateLimitEntries = () => {
  const now = Date.now();

  for (const [key, value] of requestLog.entries()) {
    if (value.resetAt <= now) requestLog.delete(key);
  }
};

setInterval(cleanupRateLimitEntries, WINDOW_MS).unref();

const getClientKey = (req: Request): string => {
  const forwardedFor = req.headers["x-forwarded-for"];

  const forwardedIp = Array.isArray(forwardedFor)
    ? forwardedFor[0]
    : forwardedFor?.split(",")[0]?.trim();

  return forwardedIp || req.ip || "unknown";
};

const tooMany = (res: Response): void => {
  res.status(429).json({
    success: false,
    message: "Too many messages. Please try again later.",
  });
};

export const sendChefMessageController = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const username =
      typeof req.params.username === "string" ? req.params.username.trim() : "";

    if (!username) {
      res.status(400).json({
        success: false,
        message: "A valid chef username is required.",
      });

      return;
    }

    const input = req.body as Partial<{
      name: string;
      email: string;
      message: string;
      website: string;
    }>;

    // Honeypot: a real visitor never fills the hidden field.
    if (typeof input.website === "string" && input.website.trim()) {
      res.status(400).json({
        success: false,
        message: "Unable to send this message.",
      });

      return;
    }

    const name = typeof input.name === "string" ? input.name.trim() : "";
    const email = typeof input.email === "string" ? input.email.trim() : "";
    const message =
      typeof input.message === "string" ? input.message.trim() : "";

    if (!name || !email || !message) {
      res.status(400).json({
        success: false,
        message: "Name, email and message are required.",
      });

      return;
    }

    if (name.length > NAME_MAX) {
      res.status(400).json({
        success: false,
        message: `Name must be ${NAME_MAX} characters or fewer.`,
      });

      return;
    }

    if (email.length > EMAIL_MAX || !EMAIL_PATTERN.test(email)) {
      res.status(400).json({
        success: false,
        message: "Please provide a valid email address.",
      });

      return;
    }

    if (message.length > MESSAGE_MAX) {
      res.status(400).json({
        success: false,
        message: `Message must be ${MESSAGE_MAX} characters or fewer.`,
      });

      return;
    }

    if (!isMailConfigured()) {
      res.status(503).json({
        success: false,
        message: "Messages can't be delivered right now.",
      });

      return;
    }

    const chef = await getChefContactTarget(username);

    // An unknown chef and a chef with no stored address answer the same way, so
    // the endpoint cannot be used to work out which chefs can be reached.
    if (!chef) {
      res.status(404).json({
        success: false,
        message: "This chef isn't accepting messages right now.",
      });

      return;
    }

    const clientKey = getClientKey(req);

    const shared = await sharedLimit(
      "kinfeast:chef-contact",
      MAX_REQUESTS_PER_WINDOW,
      WINDOW_MS / 1000,
      clientKey,
    );

    if (
      shared === false ||
      (shared === null &&
        memoryLimited(`ip:${clientKey}`, MAX_REQUESTS_PER_WINDOW, WINDOW_MS))
    ) {
      tooMany(res);

      return;
    }

    const chefKey = `${clientKey}:${chef.id}`;

    const sharedForChef = await sharedLimit(
      "kinfeast:chef-contact-target",
      MAX_REQUESTS_PER_CHEF,
      CHEF_WINDOW_MS / 1000,
      chefKey,
    );

    if (
      sharedForChef === false ||
      (sharedForChef === null &&
        memoryLimited(`chef:${chefKey}`, MAX_REQUESTS_PER_CHEF, CHEF_WINDOW_MS))
    ) {
      tooMany(res);

      return;
    }

    await sendChefContactMessage(chef, { name, email, message });

    res.status(201).json({
      success: true,
      message: "Your message was sent to the chef.",
    });
  } catch (error) {
    console.error("Send chef message error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to send your message right now.",
    });
  }
};
