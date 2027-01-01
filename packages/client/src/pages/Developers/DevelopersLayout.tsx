import { Download, KeyRound } from "lucide-react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useEffect } from "react";

import { useLanguage } from "../../hooks/useLanguage";
import { SPEC_URL, docsChrome } from "./chrome";

function DevelopersLayout() {
  const { language } = useLanguage();
  const t = docsChrome[language];
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  const groups = [
    {
      title: t.groups.start,
      items: [
        { to: "/developers", label: t.links.introduction, end: true },
        {
          to: "/developers/authentication",
          label: t.links.authentication,
          end: false,
        },
      ],
    },
    {
      title: t.groups.api,
      items: [
        { to: "/developers/api-reference", label: t.links.reference, end: false },
      ],
    },
    {
      title: t.groups.guides,
      items: [
        {
          to: "/developers/guides/rate-limits",
          label: t.links.rateLimits,
          end: false,
        },
        { to: "/developers/guides/errors", label: t.links.errors, end: false },
        {
          to: "/developers/guides/pagination",
          label: t.links.pagination,
          end: false,
        },
      ],
    },
    {
      title: "",
      items: [{ to: "/developers/changelog", label: t.links.changelog, end: false }],
    },
  ];

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `block rounded-xl px-3 py-2 text-sm font-semibold transition ${
      isActive
        ? "bg-orange-700 text-white shadow-sm"
        : "text-stone-600 hover:bg-orange-50 hover:text-orange-800 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-orange-300"
    }`;

  const nav = (
    <nav aria-label={t.sidebarTitle} className="space-y-6">
      {groups.map((group) => (
        <div key={group.title || "more"}>
          {group.title && (
            <h2 className="mb-2 px-1 text-xs font-bold uppercase tracking-wide text-stone-500 dark:text-stone-400">
              {group.title}
            </h2>
          )}

          <ul className="space-y-1">
            {group.items.map((item) => (
              <li key={item.to}>
                <NavLink to={item.to} end={item.end} className={linkClass}>
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="min-h-[calc(100vh-5rem)] bg-stone-50 dark:bg-stone-950">
      <div className="border-b border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
        <div className="page-container py-10 sm:py-12">
          <span className="inline-flex rounded-full bg-orange-500/10 px-3 py-1.5 text-xs font-semibold text-orange-700 dark:text-orange-400">
            {t.badge}
          </span>

          {/* The page's own title is the h1 on every docs page; this is the
              section header, so it is not a second one. */}
          <p className="mt-4 text-3xl font-bold tracking-tight text-stone-950 dark:text-white sm:text-4xl">
            {t.title}
          </p>

          <p className="mt-3 max-w-2xl text-stone-600 dark:text-stone-400">
            {t.subtitle}
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href={SPEC_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-2xl bg-orange-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-orange-800"
            >
              <Download size={16} />
              {t.downloadSpec}
            </a>

            <Link
              to="/settings"
              className="inline-flex items-center gap-2 rounded-2xl border border-stone-300 bg-white px-5 py-3 text-sm font-semibold text-stone-700 transition hover:border-stone-400 hover:text-stone-900 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 dark:hover:border-stone-500 dark:hover:text-white"
            >
              <KeyRound size={16} />
              {t.keysLink}
            </Link>
          </div>
        </div>
      </div>

      <div className="page-container py-8 sm:py-10">
        <div className="flex flex-col gap-8 lg:flex-row lg:gap-12">
          <aside className="w-full shrink-0 lg:sticky lg:top-24 lg:w-[260px] lg:self-start">
            <div className="lg:hidden">
              <details className="rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                <summary className="cursor-pointer text-sm font-bold text-stone-800 dark:text-stone-200">
                  {t.menuLabel}
                </summary>

                <div className="mt-4">{nav}</div>
              </details>
            </div>

            <div className="hidden lg:block">{nav}</div>
          </aside>

          <div className="min-w-0 flex-1">
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  );
}

export default DevelopersLayout;
