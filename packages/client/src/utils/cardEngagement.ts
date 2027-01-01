import type { RecipeCardEngagement } from "../components/recipes/RecipeCard";
import { formatCount } from "./formatCount";

/**
 * Every recipe card shows the same three numbers, in the same compact format,
 * wherever it is rendered: the home strip, /trending, /recipes, the user
 * dashboard and cook-with-what-you-have. A count the endpoint did not send
 * reads 0, and a rating only appears once the recipe has one.
 */
export function getCardEngagement(recipe: {
  view_count?: number | null;
  like_count?: number | null;
  average_rating?: number | string | null;
}): RecipeCardEngagement {
  const rating = Number(recipe.average_rating ?? 0);

  return {
    views: formatCount(Number(recipe.view_count ?? 0)),
    likes: formatCount(Number(recipe.like_count ?? 0)),
    rating: Number.isFinite(rating) && rating > 0 ? rating.toFixed(1) : null,
  };
}
