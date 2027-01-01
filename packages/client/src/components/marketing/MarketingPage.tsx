import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { useEffect } from "react";

import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { useLanguage } from "../../hooks/useLanguage";

export interface MarketingAction {
  label: string;
  to: string;
}

export interface MarketingContent {
  docTitle: string;
  badge: string;
  title: string;
  subtitle: string;
  primary: MarketingAction;
  secondary?: MarketingAction;
  sections: {
    icon: LucideIcon;
    title: string;
    description: string;
    points?: string[];
  }[];
  stepsTitle?: string;
  steps?: { title: string; description: string }[];
  closing: {
    title: string;
    text: string;
    cta: MarketingAction;
  };
}

interface MarketingPageProps {
  icon: LucideIcon;
  content: { en: MarketingContent; ar: MarketingContent };
  /** When set, a breadcrumb back to this path is shown above the hero. */
  backTo?: string;
  children?: React.ReactNode;
}

function MarketingPage({
  icon: HeroIcon,
  content,
  backTo,
  children,
}: MarketingPageProps) {
  const { language } = useLanguage();
  const isArabic = language === "ar";
  const t = content[language];
  const Arrow = isArabic ? ArrowLeft : ArrowRight;
  const BackArrow = isArabic ? ArrowRight : ArrowLeft;

  useDocumentTitle(t.docTitle);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  return (
    <div
      dir={isArabic ? "rtl" : "ltr"}
      className="min-h-screen overflow-hidden bg-stone-50 text-stone-900 dark:bg-stone-950 dark:text-stone-100"
    >
      <section className="relative isolate overflow-hidden border-b border-stone-200 dark:border-stone-800">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
        >
          <div className="absolute -top-28 left-1/4 h-80 w-80 rounded-full bg-orange-300/20 blur-3xl dark:bg-orange-500/10" />
          <div className="absolute -right-20 bottom-0 h-80 w-80 rounded-full bg-amber-300/20 blur-3xl dark:bg-amber-500/10" />
        </div>

        <div className="page-container py-16 sm:py-24">
          <div className="mx-auto max-w-4xl text-center">
            {backTo && (
              <div className="mb-7">
                <Link
                  to={backTo}
                  className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white/80 px-4 py-2 text-xs font-semibold text-stone-700 transition-colors hover:border-orange-300 hover:text-orange-800 dark:border-stone-700 dark:bg-stone-900/80 dark:text-stone-300 dark:hover:border-orange-500/50 dark:hover:text-orange-400"
                >
                  <BackArrow size={14} aria-hidden="true" />
                  {isArabic
                    ? "رجوع إلى KinFeast Business"
                    : "Back to KinFeast Business"}
                </Link>
              </div>
            )}

            <span className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white/80 px-4 py-2 text-xs font-bold uppercase tracking-wider text-orange-700 shadow-sm dark:border-orange-900 dark:bg-stone-900/80 dark:text-orange-300">
              <HeroIcon size={15} />
              {t.badge}
            </span>

            <h1 className="mt-7 text-4xl font-black tracking-tight text-stone-950 dark:text-white sm:text-5xl lg:text-6xl">
              {t.title}
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-stone-600 dark:text-stone-300 sm:text-lg">
              {t.subtitle}
            </p>

            <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
              <Link
                to={t.primary.to}
                className="inline-flex items-center gap-2 rounded-xl bg-orange-700 px-6 py-3 font-bold text-white shadow-lg shadow-orange-700/20 transition hover:-translate-y-0.5 hover:bg-orange-800"
              >
                {t.primary.label}
                <Arrow size={17} />
              </Link>
              {t.secondary && (
                <Link
                  to={t.secondary.to}
                  className="inline-flex items-center gap-2 rounded-xl border border-stone-300 bg-white/80 px-6 py-3 font-bold text-stone-700 transition hover:border-orange-300 hover:text-orange-700 dark:border-stone-700 dark:bg-stone-900/80 dark:text-stone-200 dark:hover:text-orange-300"
                >
                  {t.secondary.label}
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="page-container py-12 sm:py-16">
        <div className="mx-auto max-w-5xl">
          <div className="grid gap-5 md:grid-cols-2">
            {t.sections.map((section) => {
              const Icon = section.icon;

              return (
                <article
                  key={section.title}
                  className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm transition hover:border-orange-200 hover:shadow-md dark:border-stone-800 dark:bg-stone-900 dark:hover:border-orange-900/70 sm:p-8"
                >
                  <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-orange-700 dark:bg-orange-950/50 dark:text-orange-300">
                    <Icon size={23} />
                  </div>
                  <h2 className="text-xl font-extrabold">
                    {section.title}
                  </h2>
                  <p className="mt-3 leading-7 text-stone-600 dark:text-stone-300">
                    {section.description}
                  </p>
                  {section.points && (
                    <ul className="mt-4 space-y-2.5">
                      {section.points.map((point) => (
                        <li
                          key={point}
                          className="flex items-start gap-3 text-sm leading-6 text-stone-600 dark:text-stone-300"
                        >
                          <Check
                            size={16}
                            className="mt-1 shrink-0 text-orange-700 dark:text-orange-400"
                          />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              );
            })}
          </div>

          {children}

          {t.steps && (
            <div className="mt-14">
              {t.stepsTitle && (
                <h2 className="text-center text-2xl font-black sm:text-3xl">
                  {t.stepsTitle}
                </h2>
              )}
              <ol className="mt-8 grid gap-5 md:grid-cols-3">
                {t.steps.map((step, index) => (
                  <li
                    key={step.title}
                    className="rounded-3xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900"
                  >
                    <span className="text-xs font-black tracking-widest text-orange-700 dark:text-orange-400">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <h3 className="mt-2 text-lg font-extrabold">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-sm leading-7 text-stone-600 dark:text-stone-300">
                      {step.description}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          )}

          <section className="relative mt-14 overflow-hidden rounded-3xl bg-stone-900 p-8 text-white sm:p-12">
            <div
              aria-hidden="true"
              className="absolute -right-10 -top-20 h-64 w-64 rounded-full bg-orange-500/20 blur-3xl"
            />
            <div className="relative">
              <h2 className="max-w-2xl text-2xl font-black sm:text-3xl">
                {t.closing.title}
              </h2>
              <p className="mt-4 max-w-3xl leading-8 text-stone-300">
                {t.closing.text}
              </p>
              <Link
                to={t.closing.cta.to}
                className="mt-7 inline-flex items-center gap-2 rounded-xl bg-orange-700 px-6 py-3 font-bold text-white transition hover:bg-orange-800"
              >
                {t.closing.cta.label}
                <Arrow size={17} />
              </Link>
            </div>
          </section>
        </div>
      </section>
    </div>
  );
}

export default MarketingPage;
