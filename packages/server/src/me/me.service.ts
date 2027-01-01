import pool from "../config/database.js";

export const getMyFavorites = async (userId: string) => {
  const result = await pool.query(
    `
      SELECT
        r.id,
        r.author_id,
        u.name AS author_name,
        r.slug,
        r.cuisine_id,
        r.category_id,
        c.name AS cuisine_name,
        rc.name AS category_name,
        r.title,
        r.description,
        r.instructions,
        r.cooking_time,
        r.difficulty,
        r.recipe_image,
        r.created_at,
        r.status,
        f.created_at AS favorited_at,
        (SELECT COUNT(*)::int FROM recipe_views rv WHERE rv.recipe_id = r.id) AS view_count,
        (SELECT COUNT(*)::int FROM recipe_likes rl WHERE rl.recipe_id = r.id) AS like_count
      FROM favorites f
      JOIN recipes r
        ON r.id = f.recipe_id
      JOIN users u
        ON u.id = r.author_id
      LEFT JOIN cuisines c
        ON c.id = r.cuisine_id
      JOIN recipe_categories rc
        ON rc.id = r.category_id
      WHERE f.user_id = $1
        AND r.status = 'published'
      ORDER BY f.created_at DESC
    `,
    [userId],
  );

  return result.rows;
};

export const getMyReviews = async (userId: string) => {
  const result = await pool.query(
    `
      SELECT
        rr.id,
        rr.recipe_id,
        rr.rating,
        rr.comment,
        rr.created_at,
        rr.updated_at,
        r.title AS recipe_title,
        r.slug AS recipe_slug,
        r.recipe_image,
        r.status AS recipe_status
      FROM recipe_reviews rr
      JOIN recipes r
        ON r.id = rr.recipe_id
      WHERE rr.user_id = $1
      ORDER BY rr.created_at DESC
    `,
    [userId],
  );

  return result.rows;
};

export const getMyFollowing = async (userId: string) => {
  const result = await pool.query(
    `
      SELECT
        u.id,
        u.username,
        u.name,
        u.bio,
        u.profile_image,
        f.created_at AS followed_at,
        (
          SELECT COUNT(*)::int
          FROM recipes r
          WHERE r.author_id = u.id
            AND r.status = 'published'
        ) AS recipe_count
      FROM follows f
      JOIN users u
        ON u.id = f.following_id
      WHERE f.follower_id = $1
      ORDER BY f.created_at DESC
    `,
    [userId],
  );

  return result.rows;
};

/** Everything the account owns, in one JSON document the user can keep. */
export const exportAccountData = async (userId: string) => {
  const [profile, recipes, reviews, favorites, following, collections, applications] =
    await Promise.all([
      pool.query(
        `
          SELECT id, name, email, role, bio, profile_image, username, country,
                 created_at, email_verified_at
          FROM users WHERE id = $1
        `,
        [userId],
      ),
      pool.query(
        `
          SELECT id, title, slug, description, status, created_at
          FROM recipes WHERE author_id = $1 ORDER BY created_at DESC
        `,
        [userId],
      ),
      pool.query(
        `
          SELECT rr.id, rr.recipe_id, r.title AS recipe_title, rr.rating,
                 rr.comment, rr.created_at, rr.updated_at
          FROM recipe_reviews rr
          JOIN recipes r ON r.id = rr.recipe_id
          WHERE rr.user_id = $1
          ORDER BY rr.created_at DESC
        `,
        [userId],
      ),
      pool.query(
        `
          SELECT r.id, r.title, r.slug, f.created_at AS saved_at
          FROM favorites f
          JOIN recipes r ON r.id = f.recipe_id
          WHERE f.user_id = $1
          ORDER BY f.created_at DESC
        `,
        [userId],
      ),
      pool.query(
        `
          SELECT u.id, u.name, u.username, f.created_at AS followed_at
          FROM follows f
          JOIN users u ON u.id = f.following_id
          WHERE f.follower_id = $1
          ORDER BY f.created_at DESC
        `,
        [userId],
      ),
      pool.query(
        `
          SELECT c.id, c.name, c.description, c.is_public, c.created_at,
                 COALESCE(
                   (SELECT json_agg(json_build_object('recipeId', cr.recipe_id))
                    FROM collection_recipes cr WHERE cr.collection_id = c.id),
                   '[]'::json
                 ) AS recipes
          FROM collections c
          WHERE c.user_id = $1
          ORDER BY c.created_at DESC
        `,
        [userId],
      ),
      pool.query(
        `
          SELECT a.id, a.status, a.created_at, j.title AS job_title
          FROM job_applications a
          JOIN jobs j ON j.id = a.job_id
          WHERE a.chef_id = $1
          ORDER BY a.created_at DESC
        `,
        [userId],
      ),
    ]);

  return {
    exportedAt: new Date().toISOString(),
    profile: profile.rows[0] ?? null,
    recipes: recipes.rows,
    reviews: reviews.rows,
    favorites: favorites.rows,
    following: following.rows,
    collections: collections.rows,
    jobApplications: applications.rows,
  };
};

export const requestAccountDeletion = async (
  userId: string,
  password: unknown,
) => {
  if (typeof password !== "string" || password.length === 0) {
    throw new Error("PASSWORD_REQUIRED");
  }

  const result = await pool.query(
    `SELECT password_hash, role FROM users WHERE id = $1`,
    [userId],
  );

  if (result.rows.length === 0) throw new Error("USER_NOT_FOUND");

  if (result.rows[0].role === "admin") {
    throw new Error("ADMIN_CANNOT_DELETE");
  }

  const bcrypt = (await import("bcrypt")).default;
  const matches = await bcrypt.compare(password, result.rows[0].password_hash);

  if (!matches) throw new Error("PASSWORD_INCORRECT");

  await pool.query(
    `UPDATE users SET deletion_requested_at = NOW() WHERE id = $1`,
    [userId],
  );

  return { deletionRequestedAt: new Date().toISOString() };
};
