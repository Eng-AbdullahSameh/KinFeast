import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  LanguageContext,
  type Language,
  type LanguageContextValue,
} from "./LanguageContext";
const LANGUAGE_KEY = "kinfeast_language";

/**
 * The language the browser asks for, so a first visit opens in the visitor's
 * own language instead of a fixed default. Arabic is the fallback: if the
 * browser asks for anything the site does not publish (or asks for nothing),
 * the visitor lands on the Arabic site.
 */
function getBrowserLanguage(): Language {
  const candidates =
    typeof navigator === "undefined"
      ? []
      : [navigator.language, ...(navigator.languages ?? [])];

  for (const candidate of candidates) {
    if (!candidate) continue;

    const base = candidate.toLowerCase().split("-")[0];

    if (base === "en") return "en";
    if (base === "ar") return "ar";
  }

  return "ar";
}

function getInitialLanguage(): Language {
  const savedLanguage = localStorage.getItem(LANGUAGE_KEY);
  if (
    savedLanguage === "en" ||
    savedLanguage === "ar"
  ) {
    return savedLanguage;
  }
  return getBrowserLanguage();
}
export default function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] =
    useState<Language>(getInitialLanguage);
  const setLanguage = useCallback((nextLanguage: Language) => {
    setLanguageState(nextLanguage);
    // Only a choice made in the language menu is remembered. A language
    // detected from the browser is re-detected on the next visit, so it never
    // turns into a saved choice the visitor did not make.
    localStorage.setItem(LANGUAGE_KEY, nextLanguage);
  }, []);
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
  }, [language]);
  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      setLanguage,
    }),
    [language, setLanguage],
  );
  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}
