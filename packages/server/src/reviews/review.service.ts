import pool from "../config/database.js";
import type { CreateReviewInput, UpdateReviewInput } from "./review.types.js";

export const getPublishedRecipeForReview = async (recipeId: string) => {
  const result = await pool.query(
    `
      SELECT
        id,
        author_id,
        title,
        slug,
        status
      FROM recipes
      WHERE id = $1
        AND status = 'published'
    `,
    [recipeId],
  );

  return result.rows[0] ?? null;
};

export const createReview = async (
  userId: string,
  recipeId: string,
  input: CreateReviewInput,
) => {
  const result = await pool.query(
    `
      INSERT INTO recipe_reviews (
        user_id,
        recipe_id,
        rating,
        comment
      )
      VALUES ($1, $2, $3, $4)
      RETURNING
        id,
        user_id,
        recipe_id,
        rating,
        comment,
        created_at,
        updated_at
    `,
    [userId, recipeId, input.rating, input.comment ?? null],
  );

  return result.rows[0];
};

/**
 * The numbers the recipe page shows above the list: how many reviews there
 * are, what they add up to, and how many carry each star. One query, because
 * the page needs all of it at once and the client should not have to hold
 * every review to work them out.
 */
export const getReviewStatsForRecipe = async (recipeId: string) => {
  const result = await pool.query<{
    total: number;
    rating_sum: number;
    star_1: number;
    star_2: number;
    star_3: number;
    star_4: number;
    star_5: number;
  }>(
    `
      SELECT
        COUNT(*)::integer AS total,
        COALESCE(SUM(rating), 0)::integer AS rating_sum,
        COUNT(*) FILTER (WHERE rating = 1)::integer AS star_1,
        COUNT(*) FILTER (WHERE rating = 2)::integer AS star_2,
        COUNT(*) FILTER (WHERE rating = 3)::integer AS star_3,
        COUNT(*) FILTER (WHERE rating = 4)::integer AS star_4,
        COUNT(*) FILTER (WHERE rating = 5)::integer AS star_5
      FROM recipe_reviews
      WHERE recipe_id = $1
    `,
    [recipeId],
  );

  const row = result.rows[0];

  return {
    total: row?.total ?? 0,
    rating_sum: row?.rating_sum ?? 0,
    counts: {
      1: row?.star_1 ?? 0,
      2: row?.star_2 ?? 0,
      3: row?.star_3 ?? 0,
      4: row?.star_4 ?? 0,
      5: row?.star_5 ?? 0,
    },
  };
};

/**
 * Newest first, one page at a time. The recipe page used to receive every
 * review at once, which grows without a ceiling on a popular recipe.
 * `rating` keeps only the reviews carrying that star, so the filter runs in
 * the database instead of over an array in the browser.
 */
export const getReviewsForRecipe = async (
  recipeId: string,
  page = 1,
  limit = 50,
  rating?: number,
) => {
  const starFilter = rating && rating >= 1 && rating <= 5 ? rating : null;

  const countResult = await pool.query<{ total: number }>(
    `
      SELECT COUNT(*)::integer AS total
      FROM recipe_reviews
      WHERE recipe_id = $1
        AND ($2::integer IS NULL OR rating = $2)
    `,
    [recipeId, starFilter],
  );

  const total = countResult.rows[0]?.total ?? 0;

  const result = await pool.query(
    `
      SELECT
        rr.id,
        rr.user_id,
        u.name AS user_name,
        rr.recipe_id,
        rr.rating,
        rr.comment,
        rr.created_at,
        rr.updated_at
      FROM recipe_reviews rr
      JOIN users u
        ON rr.user_id = u.id
      WHERE rr.recipe_id = $1
        AND ($4::integer IS NULL OR rr.rating = $4)
      ORDER BY rr.created_at DESC
      LIMIT $2
      OFFSET $3
    `,
    [recipeId, limit, (page - 1) * limit, starFilter],
  );

  return {
    reviews: result.rows,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const getReviewById = async (reviewId: string) => {
  const result = await pool.query(
    `
      SELECT
        id,
        user_id,
        recipe_id,
        rating,
        comment,
        created_at,
        updated_at
      FROM recipe_reviews
      WHERE id = $1
    `,
    [reviewId],
  );

  return result.rows[0] ?? null;
};

export const updateReview = async (
  reviewId: string,
  input: UpdateReviewInput,
) => {
  const result = await pool.query(
    `
      UPDATE recipe_reviews
      SET
        rating = COALESCE($1, rating),
        comment = COALESCE($2, comment),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $3
      RETURNING
        id,
        user_id,
        recipe_id,
        rating,
        comment,
        created_at,
        updated_at
    `,
    [input.rating, input.comment, reviewId],
  );

  return result.rows[0] ?? null;
};

export const deleteReview = async (reviewId: string) => {
  const result = await pool.query(
    `
      DELETE FROM recipe_reviews
      WHERE id = $1
      RETURNING
        id,
        user_id,
        recipe_id,
        rating,
        comment,
        created_at,
        updated_at
    `,
    [reviewId],
  );

  return result.rows[0] ?? null;
};

export const getReviewByUserAndRecipe = async (
  userId: string,
  recipeId: string,
) => {
  const result = await pool.query(
    `
      SELECT
        id,
        user_id,
        recipe_id,
        rating,
        comment,
        created_at,
        updated_at
      FROM recipe_reviews
      WHERE user_id = $1
        AND recipe_id = $2
    `,
    [userId, recipeId],
  );

  return result.rows[0] ?? null;
};