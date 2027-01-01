import type { RecipeReview } from "../../api/recipe-details.api";

export const computeAverageRating = (reviews: RecipeReview[]): number => {
  if (!reviews.length) return 0;
  return (
    reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
  );
};

export const parseInstructions = (
  instructions: string | undefined,
): string[] => {
  if (!instructions) return [];
  return instructions
    .split(/\r?\n+/)
    .map((s) => s.trim())
    .map((s) => s.replace(/^step\s*\d+\s*[:.\-–]\s*/i, ""))
    .map((s) => s.replace(/^الخطوة\s*[\d٠-٩]+\s*[:.\-–]\s*/u, ""))
    .map((s) => s.replace(/^[\d٠-٩]+\s*[.):\-–]\s*/, ""))
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && !/^[^:]{1,40}:\s*$/.test(s));
};

export const formatRecipeDate = (
  iso: string,
  language: string,
): string =>
  new Intl.DateTimeFormat(
    language === "ar" ? "ar-EG" : "en-US",
    { dateStyle: "medium" },
  ).format(new Date(iso));

/**
 * Count labels follow the language's own plural rules: Arabic needs a
 * different word for 0, 1, 2, 3-10 and 11+, so a single "s" suffix is not
 * enough. `{count}` in a form is replaced with the number.
 */
export interface CountForms {
  zero: string;
  one: string;
  two: string;
  few: string;
  many: string;
  other: string;
}

export const formatCount = (
  count: number,
  forms: CountForms,
  language: string,
): string => {
  const rule = new Intl.PluralRules(language === "ar" ? "ar" : "en").select(
    count,
  ) as keyof CountForms;

  return (forms[rule] ?? forms.other).replace("{count}", String(count));
};