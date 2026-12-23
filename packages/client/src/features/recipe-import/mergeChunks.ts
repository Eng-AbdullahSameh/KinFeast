import type { ImportedRecipe } from "../../api/recipe-import.api";

/**
 * Joins the recipes read from the pieces of one long recording.
 *
 * A piece is a slice of the same video, so the first piece names the dish and
 * picks the category, the ingredients are the union of what each piece mentions,
 * the steps follow the order they were spoken in, the pieces' cooking times add
 * up, and the first piece that states a serving count wins.
 */
export const mergeChunkRecipes = (recipes: ImportedRecipe[]): ImportedRecipe => {
  const [first] = recipes;

  const ingredients: ImportedRecipe["ingredients"] = [];
  const seen = new Set<string>();

  for (const recipe of recipes) {
    for (const ingredient of recipe.ingredients) {
      const key = ingredient.name.trim().toLowerCase();

      if (!key || seen.has(key)) continue;

      seen.add(key);
      ingredients.push(ingredient);
    }
  }

  const steps = recipes
    .flatMap((recipe) => recipe.steps)
    .map((step) => step.trim())
    .filter((step) => step.length > 0);

  const times = recipes
    .map((recipe) => recipe.cookingTimeMinutes)
    .filter((value): value is number => typeof value === "number" && value > 0);

  const servings =
    recipes.find((recipe) => typeof recipe.servings === "number" && recipe.servings > 0)
      ?.servings ?? null;

  return {
    title: first.title,
    description: first.description,
    ingredients,
    steps,
    cookingTimeMinutes: times.length > 0 ? times.reduce((sum, value) => sum + value, 0) : null,
    servings,
    categoryId: first.categoryId,
  };
};
