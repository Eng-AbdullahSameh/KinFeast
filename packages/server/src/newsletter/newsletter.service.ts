import pool from "../config/database.js";
import { sendMail } from "../mail/mail.service.js";
import { renderNewsletter } from "./newsletter.email.js";
import type { NewsletterDraft } from "./newsletter.email.js";

export interface NewsletterSubscriptionInput {
  email: string;
  source?: string;
}

export const subscribeToNewsletter = async (
  input: NewsletterSubscriptionInput,
) => {
  const email = input.email.trim().toLowerCase();
  const source = input.source?.trim() || "footer";

  const inserted = await pool.query(
    `
      INSERT INTO newsletter_subscribers (email, source)
      VALUES ($1, $2)
      ON CONFLICT (email) DO NOTHING
      RETURNING id, created_at
    `,
    [email, source],
  );

  if (inserted.rows.length > 0) {
    return { alreadySubscribed: false };
  }

  // Already on the list: a repeat submit is not an error, and it must not
  // look like a fresh subscription either.
  return { alreadySubscribed: true };
};

export const listNewsletterSubscribers = async (limit = 200) => {
  const [rows, stats] = await Promise.all([
    pool.query(
      `
        SELECT id, email, source, created_at
        FROM newsletter_subscribers
        ORDER BY created_at DESC
        LIMIT $1
      `,
      [Math.min(Math.max(Number(limit) || 200, 1), 500)],
    ),
    pool.query(
      `
        SELECT
          COUNT(*)::int AS total,
          COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '7 days')::int AS last_7_days,
          COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '30 days')::int AS last_30_days
        FROM newsletter_subscribers
      `,
    ),
  ]);

  return {
    subscribers: rows.rows,
    total: stats.rows[0]?.total ?? 0,
    last7Days: stats.rows[0]?.last_7_days ?? 0,
    last30Days: stats.rows[0]?.last_30_days ?? 0,
  };
};

export const listSubscriberEmails = async (limit = 500): Promise<string[]> => {
  const result = await pool.query(
    `
      SELECT email
      FROM newsletter_subscribers
      ORDER BY created_at ASC
      LIMIT $1
    `,
    [Math.min(Math.max(Number(limit) || 500, 1), 1000)],
  );

  return result.rows
    .map((row) => String(row.email ?? "").trim())
    .filter((email) => email.length > 0);
};

export interface NewsletterSendResult {
  mode: "test" | "all";
  recipients: number;
  sent: number;
  failed: number;
  errors: string[];
}

/**
 * Sends one newsletter to a single address (a test) or to every subscriber.
 * Sends run a few at a time so one bad address cannot stall the batch, and
 * every failure is reported back instead of being swallowed.
 */
export const sendNewsletter = async (
  draft: NewsletterDraft,
  options: { mode: "test" | "all"; to?: string },
): Promise<NewsletterSendResult> => {
  const { subject, html, text } = renderNewsletter(draft);

  const recipients =
    options.mode === "test"
      ? [String(options.to ?? "").trim()].filter(Boolean)
      : await listSubscriberEmails();

  const result: NewsletterSendResult = {
    mode: options.mode,
    recipients: recipients.length,
    sent: 0,
    failed: 0,
    errors: [],
  };

  const concurrency = 4;

  for (let index = 0; index < recipients.length; index += concurrency) {
    const batch = recipients.slice(index, index + concurrency);

    const outcomes = await Promise.allSettled(
      batch.map((email) => sendMail({ to: email, subject, html, text })),
    );

    outcomes.forEach((outcome, position) => {
      if (outcome.status === "fulfilled") {
        result.sent += 1;

        return;
      }

      result.failed += 1;

      if (result.errors.length < 5) {
        const reason =
          outcome.reason instanceof Error
            ? outcome.reason.message
            : String(outcome.reason);

        result.errors.push(`${batch[position]}: ${reason.slice(0, 160)}`);
      }
    });
  }

  return result;
};
