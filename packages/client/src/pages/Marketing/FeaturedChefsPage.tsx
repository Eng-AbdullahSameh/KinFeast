import { ChefHat, Heart, Utensils } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { getFeaturedChefs, type FeaturedChef } from "../../api/chefs.api";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { useLanguage } from "../../hooks/useLanguage";
import { getAvatarImageSrc } from "../../utils/cardImage";
import { formatCount } from "../../utils/formatCount";

export default function FeaturedChefsPage() {
  const { language } = useLanguage();
  const isArabic = language === "ar";
  const tr = (en: string, ar: string) => (isArabic ? ar : en);
  useDocumentTitle(tr("Featured Chefs | KinFeast", "شيفات مميزين | KinFeast"));

  const [chefs, setChefs] = useState<FeaturedChef[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0 });
    getFeaturedChefs()
      .then(setChefs)
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  }, []);

  return (
    <main
      dir={isArabic ? "rtl" : "ltr"}
      className="min-h-screen bg-stone-50 dark:bg-stone-950"
    >
      <section className="border-b border-stone-200 bg-white px-4 py-14 dark:border-stone-800 dark:bg-stone-900">
        <div className="mx-auto max-w-5xl">
          <p className="text-sm font-bold uppercase tracking-widest text-orange-700 dark:text-orange-400">
            {tr("Featured chefs", "شيفات مميزين")}
          </p>
          <h1 className="mt-3 text-4xl font-extrabold text-stone-900 dark:text-white sm:text-5xl">
            {tr("The chefs the community loves most", "الشيفات الأكثر حباً في المجتمع")}
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-stone-600 dark:text-stone-300">
            {tr(
              "Ranked by total likes on their published recipes.",
              "مرتبين حسب إجمالي لايكات وصفاتهم المنشورة.",
            )}
          </p>
          <Link
            to="/chefs"
            className="mt-6 inline-flex rounded-xl border border-stone-300 px-5 py-2.5 text-sm font-bold text-stone-700 hover:border-orange-400 hover:text-orange-700 dark:border-stone-700 dark:text-stone-200"
          >
            {tr("Browse all chefs", "عرض كل الشيفات")}
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-10">
        {loading && (
          <p className="text-center text-stone-600 dark:text-stone-300">
            {tr("Loading...", "جاري التحميل...")}
          </p>
        )}
        {failed && (
          <p className="text-center text-rose-700 dark:text-rose-300">
            {tr("Could not load chefs.", "تعذّر تحميل الشيفات.")}
          </p>
        )}
        {!loading && !failed && chefs.length === 0 && (
          <p className="text-center text-stone-600 dark:text-stone-300">
            {tr("No featured chefs yet.", "لا يوجد شيفات مميزون بعد.")}
          </p>
        )}
        <ol className="space-y-4">
          {chefs.map((chef, i) => (
            <li key={chef.id}>
              <Link
                to={`/chefs/${chef.username}`}
                className="flex items-center gap-4 rounded-3xl border border-stone-200 bg-white p-5 shadow-sm transition hover:border-orange-400 dark:border-stone-800 dark:bg-stone-900"
              >
                <span className="w-8 text-center text-2xl font-black text-orange-700 dark:text-orange-400">
                  {i + 1}
                </span>
                {chef.profile_image ? (
                  <img
                    src={getAvatarImageSrc(chef.profile_image, 120)}
                    alt=""
                    loading="lazy"
                    className="h-16 w-16 rounded-2xl object-cover"
                  />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-100 text-orange-700">
                    <ChefHat size={26} />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-lg font-bold text-stone-900 dark:text-white">
                    {chef.name}
                  </h2>
                  {chef.bio && (
                    <p className="line-clamp-1 text-sm text-stone-600 dark:text-stone-300">
                      {chef.bio}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1 text-sm font-semibold text-stone-700 dark:text-stone-200">
                  <span className="inline-flex items-center gap-1">
                    <Heart size={14} aria-hidden="true" />
                    {chef.total_likes}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Utensils size={14} aria-hidden="true" />
                    {formatCount(chef.published_count)}
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
