import { Suspense, type ReactNode } from "react";
import { useLocation } from "react-router-dom";

import AdminShell from "./AdminShell";
import BusinessShell from "../business/BusinessShell";
import Footer from "./Footer";
import RouteTransitionOverlay, { RouteReadyMarker } from "./RouteTransitionOverlay";
import Navbar from "../navigation/Navbar";

import { useAuth } from "../../hooks/useAuth";
import { useLanguage } from "../../hooks/useLanguage";
import { useMetaDescription } from "../../hooks/useMetaDescription";
import { getPageDescription } from "../../lib/pageDescriptions";
import { translations } from "../../i18n";

interface AppShellProps {
  children: ReactNode;
}

function RouteLoadingFallback() {
  const { language } = useLanguage();

  return (
    <div
      // A full viewport keeps the footer below the fold while the page chunk
      // loads, so the footer does not jump into view and back out again.
      className="flex min-h-screen items-center justify-center"
      role="status"
      aria-label={translations[language].a11y.loadingPage}
    >
      <div
        className="h-8 w-8 motion-safe:animate-spin rounded-full border-2 border-stone-300 border-t-orange-500 dark:border-stone-700 dark:border-t-orange-400"
        aria-hidden="true"
      />
    </div>
  );
}

function AppShell({ children }: AppShellProps) {
  const { user, isLoading } = useAuth();
  const { language } = useLanguage();
  const a11y = translations[language].a11y;
  const location = useLocation();

  // Fixed routes get their own description from the map; pages built from the
  // database (a recipe, a chef, a collection, a job) set their own.
  useMetaDescription(getPageDescription(location.pathname, language));

  // The business section is its own site: own header, own nav, own footer.
  const isBusinessSection =
    location.pathname === "/business" ||
    location.pathname.startsWith("/business/");

  // The admin workspace is site administration only: it covers /admin and
  // nothing else. An admin account browsing the site gets the normal site.
  const isAdminSection =
    location.pathname === "/admin" ||
    location.pathname.startsWith("/admin/");

  const routeContent = (
    <>
      {children}
      <RouteReadyMarker locationKey={location.key} />
    </>
  );

  let shell;

  if (isBusinessSection) {
    shell = (
      <BusinessShell>
        <Suspense fallback={<RouteLoadingFallback />}>{routeContent}</Suspense>
      </BusinessShell>
    );
  } else if (!isLoading && user?.role === "admin" && isAdminSection) {
    shell = (
      <AdminShell>
        <Suspense fallback={<RouteLoadingFallback />}>{routeContent}</Suspense>
      </AdminShell>
    );
  } else {
    shell = (
      <div className="app-shell relative overflow-x-clip">
        <Navbar />

        <Suspense fallback={<RouteLoadingFallback />}>
          <main id="main-content" className="app-main">{routeContent}</main>
          <Footer />
        </Suspense>
      </div>
    );
  }

  return (
    <>
      {/* Keyboard users land here first: one Tab reveals it, Enter jumps the
          navigation and goes straight to the page content. */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-[60] focus:rounded-xl focus:bg-orange-700 focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-white focus:outline-none focus:ring-2 focus:ring-white"
      >
        {a11y.skipToContent}
      </a>
      <RouteTransitionOverlay />
      {shell}
    </>
  );
}

export default AppShell;
