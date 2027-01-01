import { ArrowLeft, ArrowRight, ChefHat, Utensils } from "lucide-react";
import { Link } from "react-router-dom";

import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { useLanguage } from "../hooks/useLanguage";

/**
 * Shown on pages that are built but not ready to be seen yet: their content
 * would be empty or repetitive with demo data. The routes and their components
 * stay in place, so a page can be brought back by pointing its route here again.
 */
function UnderDevelopmentPage() {
  const { language } = useLanguage();
  const isArabic = language === "ar";
  const Arrow = isArabic ? ArrowLeft : ArrowRight;

  const t = isArabic
    ? {
        docTitle: "قيد التطوير | KinFeast",
        badge: "قيد التطوير",
        title: "هذه الصفحة قيد التطوير",
        body: "نعمل على هذه الصفحة الآن، وسنفتحها بمجرد أن يصبح محتواها جاهزًا. في هذه الأثناء يمكنك استكشاف الوصفات والطهاة على KinFeast.",
        primary: "استكشف الوصفات",
        secondary: "العودة إلى الصفحة الرئيسية",
      }
    : {
        docTitle: "Under development | KinFeast",
        badge: "Under development",
        title: "This page is being built",
        body: "We are working on this page and will open it as soon as its content is ready. In the meantime you can explore recipes and chefs on KinFeast.",
        primary: "Explore recipes",
        secondary: "Back to the home page",
      };

  useDocumentTitle(t.docTitle);

  return (
    <div
      dir={isArabic ? "rtl" : "ltr"}
      className="flex min-h-[calc(100vh-5rem)] items-center justify-center bg-stone-50 px-4 py-16 dark:bg-stone-950"
    >
      <div className="w-full max-w-xl rounded-3xl border border-stone-200 bg-white p-8 text-center shadow-sm dark:border-stone-800 dark:bg-stone-900 sm:p-12">
        <span className="inline-flex items-center gap-2 rounded-full bg-orange-500/10 px-3 py-1.5 text-xs font-semibold text-orange-700 dark:text-orange-400">
          <ChefHat size={14} aria-hidden="true" />
          {t.badge}
        </span>

        <h1 className="mt-5 text-3xl font-bold tracking-tight text-stone-950 dark:text-white sm:text-4xl">
          {t.title}
        </h1>

        <p className="mt-4 text-stone-600 dark:text-stone-300">{t.body}</p>

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            to="/recipes"
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-orange-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-orange-800"
          >
            <Utensils size={16} aria-hidden="true" />
            {t.primary}
          </Link>

          <Link
            to="/"
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-stone-300 px-5 py-3 text-sm font-bold text-stone-800 transition hover:border-orange-400 hover:text-orange-700 dark:border-stone-700 dark:text-stone-100"
          >
            {t.secondary}
            <Arrow size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}

export default UnderDevelopmentPage;
