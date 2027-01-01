// Generates dist/sitemap.xml from the router itself, so a new public page is
// indexed without anyone remembering to edit an XML file.
// Runs after `vite build`. Dynamic pages (recipes, chefs, jobs) come from the
// public API. A failed API call fails the build: a sitemap that quietly ships
// only the static routes hides real pages from search engines, which is worse
// than a red build.
//
// It also writes dist/404.html (a copy of the app shell) and checks that
// vercel.json still rewrites every route the router declares, so an unknown URL
// can answer 404 without a deep link falling through to it.
import { readFileSync, writeFileSync, existsSync, copyFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SITE = (process.env.SITE_URL || "https://kinfeast.vercel.app").replace(/\/$/, "");
const API = (process.env.VITE_API_URL || "https://kinfeast-backend.vercel.app/api").replace(/\/$/, "");

// Routes that exist but must never be indexed.
const NOT_INDEXED = [
  "/login",
  "/register",
  "/dashboard",
  "/chef",
  "/admin",
  "/hiring",
  "/my-applications",
  "/settings",
  "/recipes/new",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/notifications",
  "/collections",
  "/under-development",
];
const isIndexed = (path) =>
  path !== "*" && !NOT_INDEXED.some((p) => path === p || path.startsWith(`${p}/`));

/**
 * Pages the site is expected to offer. The route table below is parsed from
 * AppRoutes.tsx; if a refactor drops one of these the build stops instead of
 * shipping a sitemap that silently lost a page.
 */
const REQUIRED_STATIC_ROUTES = [
  "/",
  "/recipes",
  "/chefs",
  "/trending",
  "/categories",
  "/cook-with-what-you-have",
  "/about",
  "/contact",
  "/how-it-works",
  "/help",
  "/press",
  "/careers",
  "/featured-chefs",
  "/become-a-chef",
  "/creator-program",
  "/partner-with-us",
  "/business",
  "/business/restaurants",
  "/business/brands",
  "/business/advertising",
  "/business/api",
  "/business/terms",
  "/developers",
  "/developers/authentication",
  "/developers/api-reference",
  "/developers/guides/rate-limits",
  "/developers/guides/errors",
  "/developers/guides/pagination",
  "/developers/changelog",
  "/privacy",
  "/terms",
  "/cookies",
  "/accessibility",
  "/community-guidelines",
];

const fail = (message) => {
  console.error(`[sitemap] ${message}`);
  process.exit(1);
};

// Single source of truth: the route table.
const routerSource = readFileSync(join(root, "src/routes/AppRoutes.tsx"), "utf8");
const routePaths = [...routerSource.matchAll(/path="([^"]+)"/g)].map((m) => m[1]);
const dynamic = routePaths.filter((p) => p.includes(":"));
const staticRoutes = routePaths.filter((p) => !p.includes(":") && isIndexed(p));

for (const required of REQUIRED_STATIC_ROUTES) {
  if (!routePaths.includes(required)) {
    fail(`the router no longer declares ${required}; add it back or update REQUIRED_STATIC_ROUTES.`);
  }
}

/**
 * vercel.json rewrites the known routes to the app shell and lets everything
 * else fall through to the 404 page. A route with no rewrite would answer 404
 * on a direct visit, so the build stops if one is missing.
 */
const vercelConfig = JSON.parse(readFileSync(join(root, "vercel.json"), "utf8"));
const rewritten = new Set((vercelConfig.rewrites ?? []).map((rule) => rule.source));

for (const path of routePaths) {
  if (path === "*") continue;
  if (!rewritten.has(path)) {
    fail(`vercel.json has no rewrite for ${path}, so a direct visit would 404.`);
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** One retry, then the build fails: a blip is worth retrying, an outage is not. */
const fetchJson = async (url, attempt = 1) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);

  try {
    const res = await fetch(url, { signal: controller.signal });

    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    return await res.json();
  } catch (error) {
    if (attempt === 1) {
      await sleep(2000);
      return fetchJson(url, 2);
    }

    fail(`could not read ${url} (${error.message}). The API must answer during the build.`);
  } finally {
    clearTimeout(timer);
  }
};

/** Walks every page the API reports, so nothing past the first page is lost. */
const fetchAll = async (url, key) => {
  const first = await fetchJson(url);
  const items = [...(first?.[key] ?? [])];
  const totalPages = Math.max(1, first?.pagination?.totalPages ?? 1);

  for (let page = 2; page <= totalPages; page += 1) {
    const next = await fetchJson(`${url}&page=${page}`);
    items.push(...(next?.[key] ?? []));
  }

  return items;
};

const collect = async () => {
  const urls = new Set(staticRoutes);

  if (dynamic.includes("/recipes/:slug")) {
    const recipes = await fetchAll(`${API}/recipes?limit=100`, "recipes");
    if (recipes.length === 0) {
      fail(`the recipes endpoint returned nothing (${API}/recipes).`);
    }
    for (const recipe of recipes) if (recipe.slug) urls.add(`/recipes/${recipe.slug}`);
  }

  if (dynamic.includes("/chefs/:username")) {
    const chefs = await fetchAll(`${API}/chefs?limit=100`, "chefs");
    if (chefs.length === 0) {
      fail(`the chefs endpoint returned nothing (${API}/chefs).`);
    }
    for (const chef of chefs) if (chef.username) urls.add(`/chefs/${chef.username}`);
  }

  if (dynamic.includes("/careers/:slug")) {
    const jobs = await fetchAll(`${API}/careers/jobs?limit=100`, "jobs");
    for (const job of jobs) if (job.slug) urls.add(`/careers/${job.slug}`);
  }

  return [...urls].sort();
};

const escape = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const priority = (p) => (p === "/" ? "1.0" : p.split("/").length > 2 ? "0.6" : "0.8");

const urls = await collect();
const today = new Date().toISOString().slice(0, 10);
const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (p) => `  <url>
    <loc>${escape(SITE + (p === "/" ? "/" : p))}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${p === "/" ? "daily" : "weekly"}</changefreq>
    <priority>${priority(p)}</priority>
  </url>`,
  )
  .join("\n")}
</urlset>
`;

const outDir = join(root, "dist");
if (!existsSync(outDir)) {
  fail("dist/ not found - run vite build first");
}
writeFileSync(join(outDir, "sitemap.xml"), xml);

/**
 * Vercel answers a path that no rewrite matched with the output's 404.html,
 * status 404. Shipping the app shell there means the site's own not-found page
 * renders and the status is honest, which a catch-all rewrite to index.html
 * could not do.
 */
copyFileSync(join(outDir, "index.html"), join(outDir, "404.html"));

console.log(
  `[sitemap] wrote dist/sitemap.xml with ${urls.length} urls (${staticRoutes.length} static, ${urls.length - staticRoutes.length} from the API) and dist/404.html`,
);
