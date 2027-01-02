import pool from "../config/database.js";

export interface PublicChefsQuery {
  search?: string;
  page?: number;
  limit?: number;
}

export const getPublicChefs = async ({
  search = "",
  page = 1,
  limit = 12,
}: PublicChefsQuery) => {
  const safePage = Math.max(1, page);
  const safeLimit = Math.min(Math.max(1, limit), 50);
  const offset = (safePage - 1) * safeLimit;

  const values: unknown[] = [];

  const conditions: string[] = ["u.role = 'chef'"];

  if (search.trim()) {
    values.push(`%${search.trim()}%`);

    conditions.push(
      `u.name ILIKE $${values.length}`,
    );
  }

  const whereClause = `WHERE ${conditions.join(" AND ")}`;

  const countResult = await pool.query(
    `
      SELECT COUNT(*)::int AS count
      FROM users u
      ${whereClause}
    `,
    values,
  );

  const total = countResult.rows[0]?.count ?? 0;

  const chefsValues = [
    ...values,
    safeLimit,
    offset,
  ];

  const chefsResult = await pool.query(
    `
      SELECT
        u.id,
        u.username,
        u.name,
        u.bio,
        u.profile_image,
        u.created_at,

        COALESCE(
          recipe_stats.recipe_count,
          0
        )::int AS recipe_count,

        COALESCE(
          recipe_stats.published_count,
          0
        )::int AS published_count,

        COALESCE(
          follower_stats.follower_count,
          0
        )::int AS follower_count

      FROM users u

      LEFT JOIN (
        SELECT
          author_id,
          COUNT(*) AS recipe_count,

          COUNT(*) FILTER (
            WHERE status = 'published'
          ) AS published_count

        FROM recipes

        GROUP BY author_id
      ) recipe_stats
        ON recipe_stats.author_id = u.id

      LEFT JOIN (
        SELECT
          following_id,
          COUNT(*) AS follower_count

        FROM follows

        GROUP BY following_id
      ) follower_stats
        ON follower_stats.following_id = u.id

      ${whereClause}

      ORDER BY
        COALESCE(
          recipe_stats.published_count,
          0
        ) DESC,

        COALESCE(
          follower_stats.follower_count,
          0
        ) DESC,

        u.created_at DESC

      LIMIT $${chefsValues.length - 1}
      OFFSET $${chefsValues.length}
    `,
    chefsValues,
  );

  return {
    chefs: chefsResult.rows,

    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.ceil(
        total / safeLimit,
      ),
    },
  };
};

/**
 * A public chef profile. `contact_email` is deliberately not selected: this
 * route answers anyone, so it must not hand out every chef's address. Clients
 * reach a chef through the contact form instead.
 */
export const getChefByUsername = async (username: string) => {
  const chefResult = await pool.query(
    `
      SELECT
        u.id,
        u.username,
        u.name,
        u.bio,
        u.profile_image,
        u.created_at,
        u.title,
        u.location,
        u.specialties,
        u.experience_years,
        u.certifications,
        u.achievements,
        u.philosophy,
        u.website,
        u.instagram,
        u.available_for_work,

        -- Whether the profile shows a contact form. The address itself stays
        -- in the database and is never selected here.
        (NULLIF(BTRIM(u.contact_email), '') IS NOT NULL) AS accepts_messages,

        COALESCE(recipe_stats.recipe_count, 0)::int
          AS recipe_count,

        COALESCE(follower_stats.follower_count, 0)::int
          AS follower_count

      FROM users u

      LEFT JOIN (
        SELECT
          author_id,
          COUNT(*) FILTER (
            WHERE status = 'published'
          ) AS recipe_count
        FROM recipes
        GROUP BY author_id
      ) recipe_stats
        ON recipe_stats.author_id = u.id

      LEFT JOIN (
        SELECT
          following_id,
          COUNT(*) AS follower_count
        FROM follows
        GROUP BY following_id
      ) follower_stats
        ON follower_stats.following_id = u.id

      WHERE LOWER(u.username) = LOWER($1)
        AND u.role = 'chef'
      LIMIT 1
    `,
    [username],
  );

  if (chefResult.rows.length === 0) {
    return null;
  }

  const chef = chefResult.rows[0];

  const recipesResult = await pool.query(
    `
      SELECT
        r.id,
        r.author_id,
        u.name AS author_name,
        r.title,
        r.slug,
        r.description,
        r.cooking_time,
        r.difficulty,
        r.recipe_image,
        r.created_at,
        r.status,
        r.category_id,
        rc.name AS category_name,
        r.cuisine_id,
        c.name AS cuisine_name

      FROM recipes r

      INNER JOIN users u
        ON u.id = r.author_id

      LEFT JOIN recipe_categories rc
        ON rc.id = r.category_id

      LEFT JOIN cuisines c
        ON c.id = r.cuisine_id

      WHERE r.author_id = $1
        AND r.status = 'published'

      ORDER BY r.created_at DESC
    `,
    [chef.id],
  );

  return {
    ...chef,
    recipes: recipesResult.rows,
  };
};

export const getFeaturedChefs = async (limit = 10) => {
  const result = await pool.query(
    `
      SELECT
        u.id, u.username, u.name, u.bio, u.profile_image, u.created_at,
        COUNT(DISTINCT r.id)::int AS recipe_count,
        COUNT(DISTINCT r.id)::int AS published_count,
        (SELECT COUNT(*)::int FROM follows f WHERE f.following_id = u.id)
          AS follower_count,
        COUNT(l.recipe_id)::int AS total_likes
      FROM users u
      JOIN recipes r ON r.author_id = u.id AND r.status = 'published'
      LEFT JOIN recipe_likes l ON l.recipe_id = r.id
      WHERE u.role = 'chef'
      GROUP BY u.id
      ORDER BY total_likes DESC, published_count DESC, u.created_at ASC
      LIMIT $1
    `,
    [Math.min(Math.max(1, limit), 10)],
  );
  return result.rows;
};

export const getMyFollowers = async (chefId: string, limit = 24) => {
  const result = await pool.query(
    `
      SELECT
        u.id,
        u.name,
        u.username,
        u.profile_image,
        f.created_at AS followed_at,
        (
          SELECT COUNT(*)::int
          FROM recipes r
          WHERE r.author_id = u.id
            AND r.status = 'published'
        ) AS recipe_count
      FROM follows f
      JOIN users u ON u.id = f.follower_id
      WHERE f.following_id = $1
      ORDER BY f.created_at DESC
      LIMIT $2
    `,
    [chefId, Math.min(Math.max(Number(limit) || 24, 1), 100)],
  );

  const total = await pool.query(
    `SELECT COUNT(*)::int AS followers FROM follows WHERE following_id = $1`,
    [chefId],
  );

  return { followers: result.rows, total: total.rows[0]?.followers ?? 0 };
};
