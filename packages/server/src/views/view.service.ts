import pool from "../config/database.js";

export const getRecipeForView = async (recipeId: string) => {
  const result = await pool.query(
    `
      SELECT
        id,
        author_id,
        title,
        status
      FROM recipes
      WHERE id = $1
        AND status = 'published'
    `,
    [recipeId],
  );

  return result.rows[0] ?? null;
};

export const recordRecipeView = async (
  userId: string | null,
  visitorKey: string | null,
  recipeId: string,
  country: string | null = null,
) => {
  // The database constraint requires exactly one viewer identity.
  if ((!userId && !visitorKey) || (userId && visitorKey)) {
    throw new Error("INVALID_RECIPE_VIEWER_IDENTITY");
  }

  const result = await pool.query(
    `
      INSERT INTO recipe_views (
        recipe_id,
        user_id,
        visitor_key,
        country
      )
      VALUES ($1, $2, $3, $4)
      ON CONFLICT DO NOTHING
      RETURNING
        id,
        recipe_id,
        user_id,
        visitor_key,
        viewed_at
    `,
    [recipeId, userId, visitorKey, country],
  );

  return result.rows[0] ?? null;
};

export const getRecipeViewCount = async (recipeId: string) => {
  const result = await pool.query(
    `
      SELECT COUNT(*)::int AS view_count
      FROM recipe_views
      WHERE recipe_id = $1
    `,
    [recipeId],
  );

  return result.rows[0]?.view_count ?? 0;
};
