/**
 * Reads a recipe from a web page.
 *
 * Most recipe sites publish their recipe as schema.org Recipe data in a JSON-LD
 * script for search engines, and that is read first: it is exact, free and
 * needs no model. When a page carries none (or an incomplete one), the page's
 * visible text is handed to the model instead. Nothing is written and nothing is
 * published: the result only fills the form.
 */

const REQUEST_TIMEOUT_MS = 15_000;
const MAX_HTML_CHARACTERS = 3_000_000;
const MAX_PAGE_TEXT_CHARACTERS = 60_000;

export type RecipeLinkErrorCode = "INVALID_URL" | "PAGE_UNREADABLE";

export class RecipeLinkError extends Error {
  readonly code: RecipeLinkErrorCode;

  constructor(code: RecipeLinkErrorCode) {
    super(code);
    this.code = code;
  }
}

export interface PageRecipe {
  title: string;
  description: string | null;
  ingredients: { name: string; quantity: string | null }[];
  steps: string[];
  cookingTimeMinutes: number | null;
  servings: number | null;
  categoryName: string | null;
}

export interface RecipePage {
  url: string;
  pageTitle: string | null;
  jsonLdRecipe: PageRecipe | null;
  pageText: string;
}

const normaliseUrl = (rawUrl: string): string | null => {
  const value = rawUrl.trim();

  if (!value) return null;

  try {
    const url = new URL(/^[a-z]+:\/\//i.test(value) ? value : `https://${value}`);

    if (url.protocol !== "http:" && url.protocol !== "https:") return null;

    return url.toString();
  } catch {
    return null;
  }
};

const decodeEntities = (value: string): string =>
  value
    .replace(/&#(\d+);/g, (_match, code: string) =>
      String.fromCodePoint(Number(code)),
    )
    .replace(/&#x([0-9a-f]+);/gi, (_match, code: string) =>
      String.fromCodePoint(Number.parseInt(code, 16)),
    )
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");

/** Everything a reader would see, with the markup and the scripts removed. */
const htmlToText = (html: string): string => {
  const withoutNoise = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ");

  const withBreaks = withoutNoise
    .replace(/<\/(p|div|li|h[1-6]|tr|section|article)>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n");

  return decodeEntities(withBreaks.replace(/<[^>]*>/g, " "))
    .replace(/[ \t\u00a0]+/g, " ")
    .replace(/\s*\n\s*/g, "\n")
    .trim()
    .slice(0, MAX_PAGE_TEXT_CHARACTERS);
};

const asText = (value: unknown): string =>
  typeof value === "string" ? value.trim() : "";

const asTextList = (value: unknown): string[] => {
  if (typeof value === "string") return [value.trim()].filter(Boolean);
  if (!Array.isArray(value)) return [];

  return value.flatMap((item) => asTextList(item));
};

const isRecipeType = (value: unknown): boolean => {
  const types = Array.isArray(value) ? value : [value];

  return types.some(
    (type) =>
      typeof type === "string" &&
      type.toLowerCase().replace(/^https?:\/\/schema\.org\//, "") === "recipe",
  );
};

const findRecipeNode = (value: unknown, depth = 0): Record<string, unknown> | null => {
  if (depth > 6 || value === null || typeof value !== "object") return null;

  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findRecipeNode(item, depth + 1);

      if (found) return found;
    }

    return null;
  }

  const node = value as Record<string, unknown>;

  if (isRecipeType(node["@type"])) return node;

  for (const key of ["@graph", "mainEntity", "itemListElement", "item"]) {
    if (key in node) {
      const found = findRecipeNode(node[key], depth + 1);

      if (found) return found;
    }
  }

  return null;
};

const readJsonLdRecipes = (html: string): Record<string, unknown>[] => {
  const recipes: Record<string, unknown>[] = [];
  const pattern =
    /<script[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;

  let match = pattern.exec(html);

  while (match) {
    try {
      const parsed: unknown = JSON.parse(decodeEntities(match[1]).trim());
      const recipe = findRecipeNode(parsed);

      if (recipe) recipes.push(recipe);
    } catch {
      // A broken block is skipped; another one may still hold the recipe.
    }

    match = pattern.exec(html);
  }

  return recipes;
};

/** "PT1H20M" becomes 80. */
const parseDuration = (value: unknown): number | null => {
  const text = asText(value);

  if (!text) return null;

  const hours = /(\d+)\s*H/i.exec(text);
  const minutes = /(\d+)\s*M/i.exec(text);

  if (!hours && !minutes) return null;

  const total = Number(hours?.[1] ?? 0) * 60 + Number(minutes?.[1] ?? 0);

  return total > 0 ? total : null;
};

const parseServings = (value: unknown): number | null => {
  const first = asTextList(value)[0] ?? asText(value);
  const number = /(\d+(?:\.\d+)?)/.exec(first);

  if (!number) return null;

  const servings = Math.round(Number(number[1]));

  return servings > 0 && servings <= 100 ? servings : null;
};

const UNITS = new Set([
  "g",
  "gr",
  "gram",
  "grams",
  "kg",
  "kilo",
  "kilos",
  "kilogram",
  "kilograms",
  "mg",
  "ml",
  "l",
  "liter",
  "liters",
  "litre",
  "litres",
  "cup",
  "cups",
  "tbsp",
  "tablespoon",
  "tablespoons",
  "tsp",
  "teaspoon",
  "teaspoons",
  "oz",
  "ounce",
  "ounces",
  "lb",
  "lbs",
  "pound",
  "pounds",
  "pinch",
  "pinches",
  "clove",
  "cloves",
  "slice",
  "slices",
  "can",
  "cans",
  "package",
  "packages",
  "packet",
  "packets",
  "stick",
  "sticks",
  "sprig",
  "sprigs",
  "handful",
  "handfuls",
  "piece",
  "pieces",
  "bunch",
  "bunches",
  "sheet",
  "sheets",
  "dash",
  "dashes",
  "drop",
  "drops",
  "jar",
  "jars",
  "bottle",
  "bottles",
  "كوب",
  "أكواب",
  "ملعقة",
  "ملاعق",
  "جرام",
  "جرامات",
  "كيلو",
  "كيلوجرام",
  "مل",
  "لتر",
  "رشة",
  "فص",
  "فصوص",
  "حزمة",
  "حزم",
  "قطعة",
  "قطع",
  "علبة",
  "علب",
]);

const AMOUNT_PATTERN =
  /^([0-9]+(?:[.,/][0-9]+)?(?:\s*[-–]\s*[0-9]+(?:[.,/][0-9]+)?)?|[½¼¾⅓⅔⅛])\s*([A-Za-z\u0600-\u06FF.]+)?\s*(?:of\s+)?(.*)$/;

/**
 * "2 cups all-purpose flour" keeps "2 cups" as the amount and "all-purpose
 * flour" as the ingredient. A line with no leading amount keeps its whole text
 * as the ingredient.
 */
const splitIngredient = (
  line: string,
): { name: string; quantity: string | null } | null => {
  const text = line.replace(/\s+/g, " ").trim();

  if (!text) return null;

  const match = AMOUNT_PATTERN.exec(text);

  if (!match) return { name: text, quantity: null };

  const [, amount, unit, rest] = match;
  const unitWord = (unit ?? "").replace(/\.$/, "").toLowerCase();

  if (unitWord && UNITS.has(unitWord)) {
    return {
      name: rest.trim() || text,
      quantity: `${amount} ${unitWord}`,
    };
  }

  if (!unitWord) return { name: rest.trim() || text, quantity: amount };

  return { name: `${unit} ${rest}`.trim(), quantity: amount };
};

const flattenSteps = (value: unknown, depth = 0): string[] => {
  if (depth > 5) return [];

  if (typeof value === "string") {
    return value
      .split(/\r?\n/)
      .map((line) => line.replace(/^\s*\d+[.)]\s*/, "").trim())
      .filter(Boolean);
  }

  if (Array.isArray(value)) return value.flatMap((item) => flattenSteps(item, depth + 1));

  if (value && typeof value === "object") {
    const node = value as Record<string, unknown>;

    if (node.itemListElement) return flattenSteps(node.itemListElement, depth + 1);

    const text = asText(node.text) || asText(node.name);

    return text ? [text] : [];
  }

  return [];
};

const mapJsonLdRecipe = (
  node: Record<string, unknown>,
): PageRecipe | null => {
  const title = asText(node.name);

  if (!title) return null;

  const ingredients = asTextList(node.recipeIngredient)
    .map(splitIngredient)
    .filter((item): item is { name: string; quantity: string | null } => Boolean(item));

  const steps = flattenSteps(node.recipeInstructions);

  if (ingredients.length === 0 || steps.length === 0) return null;

  const cookTime = parseDuration(node.cookTime);
  const totalTime = parseDuration(node.totalTime);
  const prepTime = parseDuration(node.prepTime);

  const categoryName =
    asTextList(node.recipeCategory)[0] || asText(node.recipeCategory) || null;

  return {
    title,
    description: asText(node.description) || null,
    ingredients,
    steps,
    cookingTimeMinutes:
      totalTime ?? (cookTime ? cookTime + (prepTime ?? 0) : prepTime),
    servings: parseServings(node.recipeYield),
    categoryName: categoryName || null,
  };
};

export const readRecipePage = async (rawUrl: unknown): Promise<RecipePage> => {
  if (typeof rawUrl !== "string") throw new RecipeLinkError("INVALID_URL");

  const url = normaliseUrl(rawUrl);

  if (!url) throw new RecipeLinkError("INVALID_URL");

  let response: Response;

  try {
    response = await fetch(url, {
      headers: {
        "user-agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        "accept-language": "en-US,en;q=0.9,ar;q=0.8",
        accept: "text/html,application/xhtml+xml",
      },
      redirect: "follow",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    throw new RecipeLinkError("PAGE_UNREADABLE");
  }

  if (!response.ok) throw new RecipeLinkError("PAGE_UNREADABLE");

  const contentType = response.headers.get("content-type") ?? "";

  if (!contentType.includes("html") && !contentType.includes("text")) {
    throw new RecipeLinkError("PAGE_UNREADABLE");
  }

  let html = "";

  try {
    html = (await response.text()).slice(0, MAX_HTML_CHARACTERS);
  } catch {
    throw new RecipeLinkError("PAGE_UNREADABLE");
  }

  if (!html.trim()) throw new RecipeLinkError("PAGE_UNREADABLE");

  const pageTitle = decodeEntities(
    /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? "",
  )
    .replace(/\s+/g, " ")
    .trim();

  const jsonLdRecipe =
    readJsonLdRecipes(html)
      .map(mapJsonLdRecipe)
      .find((recipe): recipe is PageRecipe => recipe !== null) ?? null;

  return {
    url,
    pageTitle: pageTitle || null,
    jsonLdRecipe,
    pageText: htmlToText(html),
  };
};
