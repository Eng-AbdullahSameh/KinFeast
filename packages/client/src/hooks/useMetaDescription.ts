import { useEffect } from "react";

function setMeta(attribute: "name" | "property", key: string, content: string) {
  let tag = document.head.querySelector<HTMLMetaElement>(
    `meta[${attribute}="${key}"]`,
  );

  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute(attribute, key);
    document.head.appendChild(tag);
  }

  tag.setAttribute("content", content);
}

/**
 * Keeps the page description in the document head in sync with the route.
 *
 * index.html carries one description for the whole site; every page that has
 * its own text (from pageDescriptions for the fixed routes, from the database
 * for a recipe, a chef, a collection or a job) calls this so a crawler and a
 * link preview read what that page is actually about.
 */
export function useMetaDescription(description: string | null | undefined) {
  useEffect(() => {
    const text = description?.trim();

    if (!text) return;

    setMeta("name", "description", text);
    setMeta("property", "og:description", text);
    setMeta("name", "twitter:description", text);
  }, [description]);
}
