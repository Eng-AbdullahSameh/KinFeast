import pool from "../config/database.js";
import { sendNotificationEmail } from "./notification.email.js";

export type NotificationType =
  | "recipe_approved"
  | "recipe_rejected"
  | "application_status"
  | "announcement";

export interface CreateNotificationInput {
  userId: string | number | null | undefined;
  type: NotificationType;
  actorId?: string | number | null;
  recipeId?: string | number | null;
  metadata?: Record<string, unknown>;
}

/**
 * Writes one notification. A notification is a side effect of another action
 * (a review, a follow, a moderation decision), so this never throws: a missing
 * row must not fail the thing the user actually asked for.
 */
export const createNotification = async (
  input: CreateNotificationInput,
): Promise<void> => {
  if (!input.userId) return;

  // Nobody needs to be told about their own action.
  if (input.actorId && String(input.actorId) === String(input.userId)) return;

  try {
    await pool.query(
      `
        INSERT INTO notifications (
          user_id,
          type,
          actor_id,
          recipe_id,
          metadata
        )
        VALUES ($1, $2, $3, $4, $5::jsonb)
      `,
      [
        input.userId,
        input.type,
        input.actorId ?? null,
        input.recipeId ?? null,
        JSON.stringify(input.metadata ?? {}),
      ],
    );

    // The in-app row is the record; the email is a copy of it for the three
    // events people need to hear about without opening the site.
    if (input.type !== "announcement") {
      await sendNotificationEmail(
        input.type,
        input.userId as string | number,
        input.metadata ?? {},
      );
    }
  } catch (error) {
    console.error("Create notification error:", error);
  }
};

export const listNotifications = async (
  userId: string | number,
  options: { limit?: number; unreadOnly?: boolean; before?: string | null } = {},
) => {
  const limit = Math.min(Math.max(Number(options.limit) || 30, 1), 50);

  const result = await pool.query(
    `
      SELECT
        n.id,
        n.type,
        n.recipe_id,
        n.metadata,
        n.read_at,
        n.created_at,
        u.name AS actor_name,
        u.username AS actor_username,
        u.profile_image AS actor_image
      FROM notifications n
      LEFT JOIN users u ON u.id = n.actor_id
      WHERE n.user_id = $1
        AND ($2::boolean = false OR n.read_at IS NULL)
        AND ($3::bigint IS NULL OR n.id < $3::bigint)
      ORDER BY n.created_at DESC, n.id DESC
      LIMIT $4
    `,
    [userId, options.unreadOnly === true, options.before ?? null, limit],
  );

  return result.rows;
};

export const countUnreadNotifications = async (userId: string | number) => {
  const result = await pool.query(
    `
      SELECT COUNT(*)::int AS unread
      FROM notifications
      WHERE user_id = $1
        AND read_at IS NULL
    `,
    [userId],
  );

  return result.rows[0]?.unread ?? 0;
};

export const markNotificationRead = async (
  userId: string | number,
  notificationId: string,
) => {
  const result = await pool.query(
    `
      UPDATE notifications
      SET read_at = COALESCE(read_at, NOW())
      WHERE id = $1
        AND user_id = $2
      RETURNING id, read_at
    `,
    [notificationId, userId],
  );

  return result.rows[0] ?? null;
};

export const markAllNotificationsRead = async (userId: string | number) => {
  const result = await pool.query(
    `
      UPDATE notifications
      SET read_at = NOW()
      WHERE user_id = $1
        AND read_at IS NULL
      RETURNING id
    `,
    [userId],
  );

  return result.rowCount ?? 0;
};

export const createAnnouncement = async (title: string, message: string) => {
  const announcementId = `ann-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;

  const result = await pool.query(
    `
      INSERT INTO notifications (user_id, type, metadata)
      SELECT id, 'announcement', $1::jsonb
      FROM users
      WHERE role <> 'admin'
      RETURNING id
    `,
    [JSON.stringify({ announcementId, title, message })],
  );

  return { announcementId, recipients: result.rowCount ?? 0 };
};

export const listAnnouncements = async (limit = 20) => {
  const result = await pool.query(
    `
      SELECT
        metadata->>'announcementId' AS id,
        metadata->>'title' AS title,
        metadata->>'message' AS message,
        MIN(created_at) AS created_at,
        COUNT(*)::int AS recipients
      FROM notifications
      WHERE type = 'announcement'
      GROUP BY 1, 2, 3
      ORDER BY MIN(created_at) DESC
      LIMIT $1
    `,
    [Math.min(Math.max(Number(limit) || 20, 1), 100)],
  );

  return result.rows;
};
