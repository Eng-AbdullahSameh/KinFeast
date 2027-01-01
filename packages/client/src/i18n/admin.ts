import { useCallback } from "react";

import { useLanguage } from "../hooks/useLanguage";
import { adminPhrases } from "./ar/admin";

type Values = Record<string, string | number>;

/**
 * Copy for the admin dashboard.
 *
 * The admin pages are not part of the public site's translation set, so they use
 * a phrase map instead of a key tree: a page wraps its own English text in
 * t("...") and the Arabic comes from `ar/admin.ts`. An unknown phrase falls back
 * to the English it was given, so a new line of copy can never render blank.
 * Placeholders written as {name} are filled from the second argument.
 */
export function useAdminText() {
  const { language } = useLanguage();

  return useCallback(
    (english: string, values?: Values) => {
      const template =
        language === "ar" ? adminPhrases[english] ?? english : english;

      if (!values) return template;

      return Object.entries(values).reduce(
        (text, [key, value]) => text.split(`{${key}}`).join(String(value)),
        template,
      );
    },
    [language],
  );
}
