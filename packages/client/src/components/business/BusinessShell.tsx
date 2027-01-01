import { ArrowLeft, ArrowRight, Globe2, Menu, Moon, Sun, X } from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";

import logoDark1x from "../../assets/business-logo-dark-148.webp";
import logoDark2x from "../../assets/business-logo-dark-296.webp";
import logoDark3x from "../../assets/business-logo-dark-444.webp";
import logoLight1x from "../../assets/business-logo-light-148.webp";
import logoLight2x from "../../assets/business-logo-light-296.webp";
import logoLight3x from "../../assets/business-logo-light-444.webp";
import { useLanguage } from "../../hooks/useLanguage";
import { translations } from "../../i18n";
import { useTheme } from "../../hooks/useTheme";
import Footer from "../layout/Footer";
import { LanguageList, LanguageMenuButton } from "../navigation/LanguageMenu";

// The lockup is always drawn 148px wide, so the browser picks the smallest file
// that still covers the screen's pixel density instead of pulling 800px down.
const lightSrcSet = `${logoLight1x} 148w, ${logoLight2x} 296w, ${logoLight3x} 444w`;
const darkSrcSet = `${logoDark1x} 148w, ${logoDark2x} 296w, ${logoDark3x} 444w`;

const sections = [
  { en: "Overview", ar: "نظرة عامة", to: "/business" },
  { en: "Restaurants", ar: "المطاعم", to: "/business/restaurants" },
  { en: "Brands", ar: "العلامات التجارية", to: "/business/brands" },
  { en: "Advertising", ar: "الإعلانات", to: "/business/advertising" },
];

const copy = {
  en: {
    sectionsLabel: "Business sections",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    language: "Language",
    theme: "Theme",
    switchToLight: "Switch to light mode",
    switchToDark: "Switch to dark mode",
    site: "KinFeast.com",
  },
  ar: {
    sectionsLabel: "أقسام الأعمال",
    openMenu: "افتح القائمة",
    closeMenu: "أغلق القائمة",
    language: "اللغة",
    theme: "المظهر",
    switchToLight: "التبديل إلى الوضع الفاتح",
    switchToDark: "التبديل إلى الوضع الداكن",
    site: "KinFeast.com",
  },
};

interface BusinessShellProps {
  children: ReactNode;
}

/**
 * Chrome for the business section: the recipe site's navbar behaviour with the
 * business lockup and the four business destinations. The mobile menu, theme
 * switch, language menu and footer are the same pieces the main site uses, so
 * the two halves cannot drift apart.
 */
function BusinessShell({ children }: BusinessShellProps) {
  const { language } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const isArabic = language === "ar";
  const t = copy[language];
  const a11y = translations[language].a11y;
  const Arrow = isArabic ? ArrowLeft : ArrowRight;

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isLanguageOpen, setIsLanguageOpen] = useState(false);

  const isCurrent = (to: string) =>
    to === "/business"
      ? location.pathname === "/business"
      : location.pathname === to || location.pathname.startsWith(`${to}/`);

  // Any navigation closes the drawer, and a new page always starts at the top.
  useEffect(() => {
    setIsMenuOpen(false);
    setIsLanguageOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!isMenuOpen) return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsMenuOpen(false);
    };

    document.addEventListener("keydown", handleEscape);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "";
    };
  }, [isMenuOpen]);

  const lockup = (
    <>
      <img
        src={logoDark2x}
        srcSet={darkSrcSet}
        sizes="148px"
        alt="KinFeast Business"
        width={444}
        height={161}
        className="hidden h-auto w-[148px] dark:block"
      />

      <img
        src={logoLight2x}
        srcSet={lightSrcSet}
        sizes="148px"
        alt="KinFeast Business"
        width={444}
        height={168}
        className="block h-auto w-[148px] dark:hidden"
      />
    </>
  );

  return (
    <div
      dir={isArabic ? "rtl" : "ltr"}
      className="flex min-h-screen flex-col bg-white text-stone-900 dark:bg-stone-950 dark:text-stone-100"
    >
      <header className="sticky top-0 z-50 border-b border-stone-200 bg-white/95 backdrop-blur dark:border-stone-800 dark:bg-stone-950/95">
        <nav
          className="page-container flex h-20 items-center justify-between gap-4"
          aria-label={t.sectionsLabel}
        >
          <Link
            to="/business"
            className="shrink-0"
            aria-label={a11y.businessHome}
          >
            {lockup}
          </Link>

          <div className="hidden items-center gap-7 lg:flex">
            {sections.map((item) => {
              const current = isCurrent(item.to);

              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={current ? "page" : undefined}
                  className={`relative text-sm transition-colors ${
                    current
                      ? "font-semibold text-orange-800 dark:text-orange-400"
                      : "font-medium text-stone-700 hover:text-orange-500 dark:text-stone-200 dark:hover:text-orange-500"
                  }`}
                >
                  {isArabic ? item.ar : item.en}

                  {current && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-2 h-0.5 rounded-full bg-orange-700 dark:bg-orange-400"
                    />
                  )}
                </Link>
              );
            })}
          </div>

          <div className="flex items-center gap-1 sm:gap-2">
            <LanguageMenuButton label={t.language} />

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? t.switchToLight : t.switchToDark}
              className="tap-target rounded-full p-2.5 text-stone-700 transition-colors hover:bg-stone-200 hover:text-stone-950 dark:text-stone-200 dark:hover:bg-stone-800 dark:hover:text-white"
            >
              {theme === "dark" ? (
                <Sun size={19} strokeWidth={2} />
              ) : (
                <Moon size={19} strokeWidth={2} />
              )}
            </button>

            <Link
              to="/"
              className="hidden items-center gap-1.5 rounded-full bg-stone-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-stone-700 dark:bg-white dark:text-stone-900 dark:hover:bg-stone-200 sm:flex"
            >
              {t.site}

              <Arrow size={14} aria-hidden="true" />
            </Link>

            <button
              type="button"
              onClick={() => setIsMenuOpen((current) => !current)}
              aria-label={isMenuOpen ? t.closeMenu : t.openMenu}
              aria-expanded={isMenuOpen}
              aria-controls="business-mobile-navigation"
              className="tap-target rounded-full p-2.5 text-stone-700 transition-colors hover:bg-stone-200 hover:text-stone-950 dark:text-stone-200 dark:hover:bg-stone-800 dark:hover:text-white lg:hidden"
            >
              <span className="relative block h-[22px] w-[22px]">
                <Menu
                  size={22}
                  strokeWidth={2}
                  className={`absolute inset-0 transition-all duration-300 ease-out ${
                    isMenuOpen
                      ? "rotate-90 scale-0 opacity-0"
                      : "rotate-0 scale-100 opacity-100"
                  }`}
                />

                <X
                  size={22}
                  strokeWidth={2}
                  className={`absolute inset-0 transition-all duration-300 ease-out ${
                    isMenuOpen
                      ? "rotate-0 scale-100 opacity-100"
                      : "-rotate-90 scale-0 opacity-0"
                  }`}
                />
              </span>
            </button>
          </div>
        </nav>
      </header>

      {/* Mobile menu: the same overlay drawer the recipe site uses. */}
      <div
        className={`fixed inset-0 z-[60] lg:hidden ${
          isMenuOpen ? "pointer-events-auto" : "pointer-events-none"
        }`}
        aria-hidden={!isMenuOpen}
        inert={!isMenuOpen}
      >
        <button
          type="button"
          aria-label={t.closeMenu}
          onClick={() => setIsMenuOpen(false)}
          className={`absolute inset-0 h-full w-full bg-black/40 backdrop-blur-[2px] transition-opacity duration-300 ${
            isMenuOpen ? "opacity-100" : "opacity-0"
          }`}
        />

        <aside
          id="business-mobile-navigation"
          aria-label={t.sectionsLabel}
          className={`absolute end-0 top-0 flex h-dvh w-full flex-col bg-white shadow-2xl transition-transform duration-300 ease-out dark:bg-stone-950 ${
            isMenuOpen ? "translate-x-0" : "ltr:translate-x-full rtl:-translate-x-full"
          }`}
        >
          <div className="flex h-20 shrink-0 items-center justify-between border-b border-stone-200 px-5 dark:border-stone-800">
            <Link
              to="/business"
              aria-label={a11y.businessHome}
              onClick={() => setIsMenuOpen(false)}
            >
              {lockup}
            </Link>

            <button
              type="button"
              onClick={() => setIsMenuOpen(false)}
              aria-label={t.closeMenu}
              className="tap-target rounded-full p-2.5 text-stone-700 transition-colors hover:bg-stone-200 hover:text-stone-950 dark:text-stone-200 dark:hover:bg-stone-800 dark:hover:text-white"
            >
              <X size={22} strokeWidth={2} />
            </button>
          </div>

          <div className="flex flex-1 flex-col overflow-y-auto px-5 py-6">
            <div className="flex flex-col gap-2">
              {sections.map((item) => {
                const current = isCurrent(item.to);

                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setIsMenuOpen(false)}
                    tabIndex={isMenuOpen ? 0 : -1}
                    aria-current={current ? "page" : undefined}
                    className={`flex items-center justify-between rounded-2xl px-4 py-4 text-base transition-all duration-200 ${
                      current
                        ? "bg-orange-500/10 font-semibold text-orange-800 dark:bg-orange-400/10 dark:text-orange-400"
                        : "font-medium text-stone-700 hover:bg-stone-100 dark:text-stone-200 dark:hover:bg-stone-900"
                    }`}
                  >
                    <span>{isArabic ? item.ar : item.en}</span>

                    {current && (
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 rounded-full bg-orange-700 dark:bg-orange-400"
                      />
                    )}
                  </Link>
                );
              })}
            </div>

            <div className="my-6 border-t border-stone-200 dark:border-stone-800" />

            {/* Language: the recipe site's collapsible selector, not a toggle. */}
            <button
              type="button"
              onClick={() => setIsLanguageOpen((current) => !current)}
              aria-expanded={isLanguageOpen}
              aria-controls="business-mobile-language"
              tabIndex={isMenuOpen ? 0 : -1}
              className="flex w-full items-center justify-between rounded-2xl border border-stone-200 bg-white px-4 py-4 text-sm font-semibold text-stone-700 transition-colors hover:bg-stone-100 dark:border-stone-800 dark:bg-stone-900 dark:text-stone-200 dark:hover:bg-stone-800"
            >
              <span className="flex items-center gap-3">
                <Globe2
                  size={19}
                  strokeWidth={2}
                  className="text-stone-500 dark:text-stone-400"
                />

                <span>{t.language}</span>
              </span>

              <span className="flex items-center gap-2">
                <span className="text-sm font-medium text-orange-500 dark:text-orange-400">
                  {isArabic ? "العربية" : "English"}
                </span>

                <svg
                  viewBox="0 0 20 20"
                  fill="none"
                  aria-hidden="true"
                  className={`h-4 w-4 text-stone-400 transition-transform duration-200 ${
                    isLanguageOpen ? "rotate-180" : ""
                  }`}
                >
                  <path
                    d="M5 7.5L10 12.5L15 7.5"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            </button>

            <div
              id="business-mobile-language"
              className={`grid transition-all duration-200 ease-out ${
                isLanguageOpen
                  ? "mt-2 grid-rows-[1fr] opacity-100"
                  : "grid-rows-[0fr] opacity-0"
              }`}
            >
              <div className="min-h-0 overflow-hidden">
                <LanguageList
                  onSelect={() => setIsLanguageOpen(false)}
                  tabIndex={isMenuOpen && isLanguageOpen ? 0 : -1}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              tabIndex={isMenuOpen ? 0 : -1}
              className="mt-4 flex items-center justify-center gap-2 rounded-full border border-stone-200 px-5 py-3 text-sm font-semibold text-stone-700 transition-colors hover:bg-stone-100 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-900"
            >
              {theme === "dark" ? (
                <>
                  <Sun size={18} strokeWidth={2} />
                  <span>{t.switchToLight}</span>
                </>
              ) : (
                <>
                  <Moon size={18} strokeWidth={2} />
                  <span>{t.switchToDark}</span>
                </>
              )}
            </button>

            <Link
              to="/"
              onClick={() => setIsMenuOpen(false)}
              tabIndex={isMenuOpen ? 0 : -1}
              className="mt-3 flex items-center justify-center gap-2 rounded-full bg-stone-900 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-stone-700 dark:bg-white dark:text-stone-900 dark:hover:bg-stone-200"
            >
              {t.site}

              <Arrow size={16} aria-hidden="true" />
            </Link>
          </div>
        </aside>
      </div>

      <main id="main-content" className="flex-1">{children}</main>

      <Footer />
    </div>
  );
}

export default BusinessShell;
