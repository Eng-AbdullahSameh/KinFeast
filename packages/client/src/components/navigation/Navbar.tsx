import { Link, useLocation } from "react-router-dom";
import {
  Bell,
  Globe2,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings,
  Sun,
  UserRound,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

import logoDark from "../../assets/logo (dark).webp";
import logoDarkSm from "../../assets/logo (dark)-160.webp";
import logoLight from "../../assets/logo (light).webp";
import logoLightSm from "../../assets/logo (light)-160.webp";

import { useTheme } from "../../hooks/useTheme";
import { LANGUAGES, LanguageMenuButton } from "./LanguageMenu";
import SearchOverlay from "./SearchOverlay";
import { ThemeToggleButton } from "./ThemeToggleButton";
import { useLanguage } from "../../hooks/useLanguage";
import { useAuth } from "../../hooks/useAuth";
import { useUnreadNotifications } from "../../hooks/useUnreadNotifications";
import type { Language } from "../../context/LanguageContext";
import { translations } from "../../i18n";

function Navbar() {
  const { theme, toggleTheme } = useTheme();
  const { language, setLanguage } = useLanguage();
  const { user, isAuthenticated, logout } = useAuth();
  const unreadNotifications = useUnreadNotifications(isAuthenticated);

  const t = translations[language].navbar;
  const a11y = translations[language].a11y;

  const location = useLocation();

  // A nav item is current when the URL is that page or lives under it, so
  // /recipes/beef-stew still marks Recipes. The longest match wins, which
  // keeps /admin/users from also lighting up /admin.
  const isCurrentPage = (href: string) =>
    href === "/"
      ? location.pathname === "/"
      : location.pathname === href ||
        location.pathname.startsWith(`${href}/`);


  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isMobileLanguageOpen, setIsMobileLanguageOpen] = useState(false);

  const profileRef = useRef<HTMLDivElement>(null);

  const navigation = !isAuthenticated
    ? [
        { label: t.discover, href: "/" },
        { label: t.recipes, href: "/recipes" },
        { label: t.chefs, href: "/chefs" },
        { label: t.about, href: "/about" },
        { label: t.contact, href: "/contact" },
      ]
    : user?.role === "admin"
      ? [
          { label: t.dashboard, href: "/admin" },
          { label: t.users, href: "/admin/users" },
        ]
      : user?.role === "chef"
        ? [
            { label: t.dashboard, href: "/chef" },
            { label: t.recipes, href: "/recipes" },
            { label: t.contact, href: "/contact" },
          ]
        : user?.role === "employer"
          ? [
              { label: "Hiring", href: "/hiring" },
              { label: "Careers", href: "/careers" },
              { label: t.contact, href: "/contact" },
            ]
        : [
            { label: t.dashboard, href: "/dashboard" },
            { label: t.recipes, href: "/recipes" },
            { label: t.chefs, href: "/chefs" },
            { label: t.contact, href: "/contact" },
          ];

  const currentHref = navigation.reduce<string | null>((best, navItem) => {
    if (!isCurrentPage(navItem.href)) return best;
    return !best || navItem.href.length > best.length ? navItem.href : best;
  }, null);

  // The mobile drawer always lists the public pages, whatever the role.
  const mobileNavigation = [
    { label: t.discover, href: "/" },
    { label: t.recipes, href: "/recipes" },
    { label: t.chefs, href: "/chefs" },
    { label: t.about, href: "/about" },
    { label: t.contact, href: "/contact" },
  ];

  const handleLanguageChange = (nextLanguage: Language) => {
    setLanguage(nextLanguage);
    setIsMobileLanguageOpen(false);
  };

  const closeMobileMenu = () => {
  setIsMenuOpen(false);
  setIsMobileLanguageOpen(false);
};

  const handleLogout = () => {
    logout();
    setIsProfileOpen(false);
    setIsMenuOpen(false);
  };

  // Close menus when pressing Escape
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsMenuOpen(false);
        setIsMobileLanguageOpen(false);
        setIsProfileOpen(false);
      }
    };

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  // Close profile dropdown when clicking outside
  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target as Node)
      ) {
        setIsProfileOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, []);

  // Prevent background scrolling while mobile menu is open
  useEffect(() => {
    if (isMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
    };
  }, [isMenuOpen]);

  return (
    <header className="sticky top-0 z-50 border-b border-stone-200 bg-stone-50/95 backdrop-blur dark:border-stone-800 dark:bg-stone-950/95">
      <nav
        className="page-container flex h-20 items-center justify-between gap-6"
        aria-label={a11y.mainNavigation}
      >
        {/* Logo */}
        <Link
          to="/"
          className="user-select-none shrink-0"
          aria-label={a11y.home}
          onClick={closeMobileMenu}
        >
          <img
            src={logoDark}
            srcSet={`${logoDarkSm} 160w, ${logoDark} 320w`}
            sizes="150px"
            alt="KinFeast"
            width={320}
            height={85}
            className="hidden h-auto w-[150px] dark:block"
          />

          <img
            src={logoLight}
            srcSet={`${logoLightSm} 160w, ${logoLight} 320w`}
            sizes="150px"
            alt="KinFeast"
            width={320}
            height={90}
            className="block h-auto w-[150px] dark:hidden"
          />
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden items-center gap-8 md:flex">
          {navigation.map((navItem) => {
            const isCurrent = navItem.href === currentHref;

            return (
              <Link
                key={navItem.href}
                to={navItem.href}
                aria-current={isCurrent ? "page" : undefined}
                className={`relative text-sm transition-colors duration-300 ${
                  isCurrent
                    ? "font-semibold text-orange-800 dark:text-orange-400"
                    : "font-medium text-stone-700 hover:text-orange-500 dark:text-stone-200 dark:hover:text-orange-500"
                }`}
              >
                {navItem.label}

                {isCurrent && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-2 h-0.5 rounded-full bg-orange-700 dark:bg-orange-400"
                  />
                )}
              </Link>
            );
          })}
        </div>

        {/* Right Side Actions */}
        <div className="flex items-center gap-1 sm:gap-2">
          {/* Search */}
          <button
            type="button"
            onClick={() => {
              setIsSearchOpen(true);
              setIsMenuOpen(false);
              setIsProfileOpen(false);
            }}
            aria-label={t.search}
            className="tap-target rounded-full p-2.5 text-stone-700 transition-colors hover:bg-stone-200 hover:text-stone-950 dark:text-stone-200 dark:hover:bg-stone-800 dark:hover:text-white"
          >
            <Search size={19} strokeWidth={2} />
          </button>

          {/* Language Selector */}
          <LanguageMenuButton label={t.language} className="hidden sm:block" />

          {/* Theme Toggle */}
          <ThemeToggleButton lightLabel={t.lightMode} darkLabel={t.darkMode} />

          {/* Notifications */}
          {isAuthenticated && (
            <Link
              to="/notifications"
              aria-label={translations[language].notifications.docTitle}
              className="relative tap-target rounded-full p-2.5 text-stone-700 transition-colors hover:bg-stone-200 hover:text-stone-950 dark:text-stone-200 dark:hover:bg-stone-800 dark:hover:text-white"
            >
              <Bell size={19} strokeWidth={2} />
              {unreadNotifications > 0 && (
                <span className="absolute -end-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-orange-600 px-1 text-[10px] font-bold leading-none text-white">
                  {unreadNotifications > 9 ? "9+" : unreadNotifications}
                </span>
              )}
            </Link>
          )}

          {/* Auth Actions */}
          {isAuthenticated && user ? (
            <div
              ref={profileRef}
              className="relative hidden sm:block"
            >
              <button
                type="button"
                onClick={() => setIsProfileOpen((current) => !current)}
                aria-label={t.profile}
                aria-expanded={isProfileOpen}
                aria-haspopup="true"
                className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border border-stone-200 bg-white text-stone-700 transition-all duration-200 hover:border-orange-300 hover:bg-orange-50 hover:text-orange-600 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 dark:hover:border-orange-500/50 dark:hover:bg-orange-500/10 dark:hover:text-orange-400"
              >
                {user.profile_image ? (
                  <img
                    src={user.profile_image}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <UserRound size={20} strokeWidth={2} />
                )}
              </button>

              <div
                className={`absolute end-0 top-full pt-2 transition-all duration-200 ${
                  isProfileOpen
                    ? "visible translate-y-0 opacity-100"
                    : "invisible -translate-y-1 opacity-0"
                }`}
              >
                <div className="w-72 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-stone-200 bg-white p-2 shadow-xl dark:border-stone-700 dark:bg-stone-900">
                  {/* Account Info */}
                  <div className="flex items-center gap-3 rounded-xl px-3 py-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-orange-500/10 text-orange-600 dark:bg-orange-400/10 dark:text-orange-400">
                      {user.profile_image ? (
                        <img
                          src={user.profile_image}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <UserRound size={18} strokeWidth={2} />
                      )}
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-stone-900 dark:text-white">
                        {user.name}
                      </p>

                      <p className="truncate text-xs text-stone-500 dark:text-stone-400">
                        {user.email}
                      </p>
                    </div>
                  </div>

                  <div className="my-1 border-t border-stone-100 dark:border-stone-800" />

                  <Link
                    to="/settings"
                    onClick={() => setIsProfileOpen(false)}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-100 hover:text-stone-900 dark:text-stone-200 dark:hover:bg-stone-800 dark:hover:text-white"
                  >
                    <Settings size={18} strokeWidth={2} />
                    <span>{translations[language].settings.docTitle}</span>
                  </Link>

                  {/* Logout */}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-stone-700 transition-colors hover:bg-red-50 hover:text-red-600 dark:text-stone-200 dark:hover:bg-red-500/10 dark:hover:text-red-400"
                  >
                    <LogOut size={18} strokeWidth={2} />
                    <span>{t.logout}</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Desktop Login */}
              <Link
                to="/login"
                className="hidden rounded-full px-4 py-2.5 text-sm font-semibold text-stone-700 transition-colors hover:bg-stone-200 dark:text-stone-200 dark:hover:bg-stone-800 sm:block"
              >
                {t.login}
              </Link>

              {/* Desktop Signup */}
              <Link
                to="/register"
                className="hidden rounded-full bg-stone-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-stone-700 dark:bg-white dark:text-stone-900 dark:hover:bg-stone-200 sm:block"
              >
                {t.signup}
              </Link>
            </>
          )}

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => {
              setIsMenuOpen((current) => !current);
              setIsProfileOpen(false);
            }}
            aria-label={t.menu}
            aria-expanded={isMenuOpen}
            aria-controls="mobile-navigation"
            className="relative tap-target rounded-full p-2.5 text-stone-700 transition-colors hover:bg-stone-200 hover:text-stone-950 dark:text-stone-200 dark:hover:bg-stone-800 dark:hover:text-white md:hidden"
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

      {/* Mobile Menu Overlay + Sidebar */}
      <div
        className={`fixed inset-0 z-50 md:hidden ${
          isMenuOpen ? "pointer-events-auto" : "pointer-events-none"
        }`}
        aria-hidden={!isMenuOpen}
        inert={!isMenuOpen}
      >
        {/* Backdrop */}
        <button
          type="button"
          aria-label={t.closeMenu}
          onClick={closeMobileMenu}
          className={`absolute inset-0 h-full w-full bg-black/40 backdrop-blur-[2px] transition-opacity duration-300 ${
            isMenuOpen ? "opacity-100" : "opacity-0"
          }`}
        />

        {/* Sidebar */}
        <aside
          id="mobile-navigation"
          aria-label={a11y.mobileNavigation}
          className={`absolute right-0 top-0 flex h-dvh w-full flex-col bg-stone-50 shadow-2xl transition-transform duration-300 ease-out dark:bg-stone-950 ${
            isMenuOpen ? "translate-x-0" : "translate-x-full"
          }`}
        >
          {/* Sidebar Header */}
          <div className="flex h-20 shrink-0 items-center justify-between border-b border-stone-200 px-5 dark:border-stone-800">
            <Link to="/" aria-label={a11y.home} onClick={closeMobileMenu}>
              <img
                src={logoDark}
                srcSet={`${logoDarkSm} 160w, ${logoDark} 320w`}
                sizes="150px"
                alt="KinFeast"
                width={320}
                height={85}
                className="hidden h-auto w-[150px] dark:block"
              />

              <img
                src={logoLight}
                srcSet={`${logoLightSm} 160w, ${logoLight} 320w`}
                sizes="150px"
                alt="KinFeast"
                width={320}
                height={90}
                className="block h-auto w-[150px] dark:hidden"
              />
            </Link>

            <button
              type="button"
              onClick={closeMobileMenu}
              aria-label={t.closeMenu}
              className="tap-target rounded-full p-2.5 text-stone-700 transition-colors hover:bg-stone-200 hover:text-stone-950 dark:text-stone-200 dark:hover:bg-stone-800 dark:hover:text-white"
            >
              <X size={22} strokeWidth={2} />
            </button>
          </div>

          {/* Sidebar Content */}
          <div className="flex flex-1 flex-col overflow-y-auto px-5 py-6">
            {/* Logged-in Account */}
            {isAuthenticated && user && (
              <>
                <div className="mb-5 flex items-center gap-3 rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-orange-500/10 text-orange-600 dark:bg-orange-400/10 dark:text-orange-400">
                    {user.profile_image ? (
                      <img
                        src={user.profile_image}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <UserRound size={20} strokeWidth={2} />
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-stone-900 dark:text-white">
                      {user.name}
                    </p>

                    <p className="truncate text-xs text-stone-500 dark:text-stone-400">
                      {user.email}
                    </p>
                  </div>
                </div>
              </>
            )}
            {/* Navigation Links */}
            <div className="flex flex-col gap-2">
              {mobileNavigation.map((navItem) => {
                const isCurrent = isCurrentPage(navItem.href);

                return (
                  <Link
                    key={navItem.href}
                    to={navItem.href}
                    onClick={closeMobileMenu}
                    tabIndex={isMenuOpen ? 0 : -1}
                    aria-current={isCurrent ? "page" : undefined}
                    className={`flex items-center justify-between rounded-2xl px-4 py-4 text-base transition-all duration-200 ${
                      isCurrent
                        ? "bg-orange-500/10 font-semibold text-orange-800 dark:bg-orange-400/10 dark:text-orange-400"
                        : "font-medium text-stone-700 hover:bg-orange-800 hover:text-orange-900 dark:text-stone-200 dark:hover:bg-orange-400/10 dark:hover:text-orange-400"
                    }`}
                  >
                    <span>{navItem.label}</span>

                    {isCurrent && (
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 rounded-full bg-orange-700 dark:bg-orange-400"
                      />
                    )}
                  </Link>
                );
              })}
            </div>
            {isAuthenticated && (
              <Link
                to="/settings"
                onClick={closeMobileMenu}
                tabIndex={isMenuOpen ? 0 : -1}
                className="mt-3 flex items-center justify-between rounded-2xl border border-stone-200 bg-white px-4 py-4 text-base font-medium text-stone-700 transition-colors hover:bg-stone-100 dark:border-stone-800 dark:bg-stone-900 dark:text-stone-200 dark:hover:bg-stone-800"
              >
                <span>{translations[language].settings.docTitle}</span>
                <Settings size={18} strokeWidth={2} />
              </Link>
            )}

            {/* Divider */}
            <div className="my-6 border-t border-stone-200 dark:border-stone-800" />
            {/* Mobile Auth Actions */}
            {isAuthenticated && user ? (
              <button
                type="button"
                onClick={handleLogout}
                tabIndex={isMenuOpen ? 0 : -1}
                className="flex items-center justify-center gap-2 rounded-full border border-red-200 px-5 py-3 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 dark:border-red-500/30 dark:text-red-400 dark:hover:bg-red-500/10"
              >
                <LogOut size={18} strokeWidth={2} />
                <span>{t.logout}</span>
              </button>
            ) : (
              <div className="flex flex-col gap-3">
                <Link
                  to="/login"
                  onClick={closeMobileMenu}
                  tabIndex={isMenuOpen ? 0 : -1}
                  className="rounded-full border border-stone-200 px-5 py-3 text-center text-sm font-semibold text-stone-700 transition-colors hover:bg-stone-100 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-900"
                >
                  {t.login}
                </Link>

                <Link
                  to="/register"
                  onClick={closeMobileMenu}
                  tabIndex={isMenuOpen ? 0 : -1}
                  className="rounded-full bg-stone-900 px-5 py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-stone-700 dark:bg-white dark:text-stone-900 dark:hover:bg-stone-200"
                >
                  {t.signup}
                </Link>
              </div>
            )}
            {/* Mobile Language Selector */}
<div className="mt-4">
  <button
    type="button"
    onClick={() =>
      setIsMobileLanguageOpen((current) => !current)
    }
    aria-expanded={isMobileLanguageOpen}
    aria-controls="mobile-language-options"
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
        {LANGUAGES.find((item) => item.code === language)?.label}
      </span>

      <svg
        viewBox="0 0 20 20"
        fill="none"
        className={`h-4 w-4 text-stone-400 transition-transform duration-200 ${
          isMobileLanguageOpen ? "rotate-180" : ""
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

  {/* Language Options */}
<div
  id="mobile-language-options"
  className={`grid transition-all duration-200 ease-out ${
    isMobileLanguageOpen
      ? "mt-2 grid-rows-[1fr] opacity-100"
      : "grid-rows-[0fr] opacity-0"
  }`}
>
  <div className="min-h-0 overflow-hidden">
    <div
      className="
        dashboard-scrollbar
        max-h-64
        overflow-y-auto
        rounded-2xl
        border border-stone-200
        bg-white
        p-1.5
        dark:border-stone-800
        dark:bg-stone-900
      "
    >
      {LANGUAGES.map((item) => (
        <button
          key={item.code}
          type="button"
          onClick={() => handleLanguageChange(item.code)}
          tabIndex={isMenuOpen && isMobileLanguageOpen ? 0 : -1}
          className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-sm transition-colors ${
            language === item.code
              ? "bg-orange-500/10 font-semibold text-orange-600 dark:bg-orange-400/10 dark:text-orange-400"
              : "text-stone-700 hover:bg-stone-100 dark:text-stone-200 dark:hover:bg-stone-800"
          }`}
        >
          <span>{item.label}</span>

          {language === item.code && (
            <span
              className="text-sm text-orange-500 dark:text-orange-400"
              aria-hidden="true"
            >
              ✓
            </span>
          )}
        </button>
      ))}
    </div>
  </div>
</div>
</div>

{/* Mobile Theme */}
<button
  type="button"
  onClick={toggleTheme}
  tabIndex={isMenuOpen ? 0 : -1}
  className="mt-4 flex items-center justify-center gap-2 rounded-full border border-stone-200 px-5 py-3 text-sm font-semibold text-stone-700 transition-colors hover:bg-stone-100 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-900"
>
  {theme === "dark" ? (
    <>
      <Sun size={18} strokeWidth={2} />
      <span>{t.lightMode}</span>
    </>
  ) : (
    <>
      <Moon size={18} strokeWidth={2} />
      <span>{t.darkMode}</span>
    </>
  )}
</button>
          </div>
        </aside>
      </div>

      <SearchOverlay
        open={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
      />
    </header>
  );
}

export default Navbar;
