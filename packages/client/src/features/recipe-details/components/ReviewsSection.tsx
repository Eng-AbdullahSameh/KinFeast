import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { MessageCircle, ArrowLeft, MessagesSquare } from "lucide-react";
import { StarRating } from "./StarRating";
import { ReviewForm } from "./ReviewForm";
import { ReviewItem } from "./ReviewItem";
import { ReviewsModal } from "./ReviewsModal";
import { Card } from "../../../components/ui/Card";
import { formatCount as formatPluralCount } from "../utils";
import {
  type RecipeReview,
  type RecipeReviewStats,
} from "../../../api/recipe-details.api";
import { formatCount } from "../../../utils/formatCount";
import type { ReviewsPageRequest, ReviewsPageResult } from "./ReviewsModal";

interface ReviewsSectionProps {
  /** The first page only; the rest lives in the pop-up, one page at a time. */
  reviews: RecipeReview[];
  /** Count, average and per-star totals for the whole recipe. */
  reviewStats: RecipeReviewStats;
  /** Fetches one page of the pop-up's list, optionally for a single star. */
  fetchReviewsPage: (request: ReviewsPageRequest) => Promise<ReviewsPageResult>;
  /** Bumped after a review is written, changed or removed. */
  reviewsVersion: number;
  language: string;
  isAuthenticated: boolean;
  canReview: boolean;
  onReviewSubmit: (rating: number, comment: string) => Promise<void>;
  currentUserId?: string | number | null;
  onReviewUpdate?: (
    review: RecipeReview,
    rating: number,
    comment: string,
  ) => Promise<void>;
  onReviewDelete?: (review: RecipeReview) => Promise<void>;
  t: {
    reviews: {
      title: string;
      average: string;
      noReviews: string;
      beFirst: string;
      signIn: string;
      edit: string;
      save: string;
      cancel: string;
      saving: string;
      remove: string;
      confirmRemove: string;
      showAll: string;
      allTitle: string;
      pageOf: string;
      previousPage: string;
      nextPage: string;
      paginationLabel: string;
      close: string;
      filterLabel: string;
      filterAll: string;
      emptyRating: string;
      emptyRatingHint: string;
      loadingReviews: string;
      reviewsFailed: string;
      retry: string;
      [key: string]: string;
    };
    reviewCount: {
      zero: string;
      one: string;
      two: string;
      few: string;
      many: string;
      other: string;
    };
    starCount: {
      zero: string;
      one: string;
      two: string;
      few: string;
      many: string;
      other: string;
    };
    actions: {
      loginToLike: string;
    };
  };
}

export function ReviewsSection({
  reviews,
  reviewStats,
  fetchReviewsPage,
  reviewsVersion,
  language,
  isAuthenticated,
  canReview,
  onReviewSubmit,
  currentUserId,
  onReviewUpdate,
  onReviewDelete,
  t,
}: ReviewsSectionProps) {
  const showAllButtonRef = useRef<HTMLButtonElement>(null);

  // The whole recipe's average, not just this page's: the server sends the
  // sum and the count, and dividing them here keeps the figure identical to
  // what the page showed when it held every review.
  const averageRating = reviewStats.total
    ? reviewStats.rating_sum / reviewStats.total
    : 0;
  const [isAllOpen, setIsAllOpen] = useState(false);
  const visibleReviews = reviews;
  const hasMoreReviews = reviewStats.total > visibleReviews.length;

  return (
    <section className="page-container py-10 sm:py-14 lg:py-16">
      <div className="grid gap-8 lg:grid-cols-[0.72fr_1.28fr]">
        {/* Summary */}
        <Card variant="emerald" className="max-h-80">
          <MessageCircle
            size={24}
            className="text-emerald-600 dark:text-emerald-400"
          />
          <h2 className="mt-5 font-serif text-3xl font-semibold">
            {t.reviews.title}
          </h2>

          <div className="mt-7 flex items-end gap-3">
            <span className="font-serif text-5xl font-semibold">
              {averageRating > 0 ? averageRating.toFixed(1) : "—"}
            </span>
            <span className="pb-1 text-sm text-emerald-700 dark:text-emerald-300">
              {t.reviews.average}
            </span>
          </div>

          <div className="mt-4">
            <StarRating
              value={Math.round(averageRating)}
              size={19}
            />
          </div>

          <p className="mt-4 text-sm text-emerald-800 dark:text-emerald-200">
            {formatPluralCount(reviewStats.total, t.reviewCount, language)}
          </p>
        </Card>

        {/* List + Form */}
        <div>
          {reviews.length === 0 ? (
            <div className="rounded-[2rem] border border-dashed border-stone-300 p-8 text-center dark:border-stone-700">
              <MessageCircle
                size={26}
                className="mx-auto text-stone-400 dark:text-stone-500"
              />
              <h3 className="mt-4 font-semibold text-stone-900 dark:text-stone-100">
                {t.reviews.noReviews}
              </h3>
              <p className="mt-2 text-sm text-stone-500 dark:text-stone-400">
                {t.reviews.beFirst}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {visibleReviews.map((review) => (
                <ReviewItem
                  key={review.id}
                  review={review}
                  language={language}
                  isOwn={
                    currentUserId !== undefined &&
                    currentUserId !== null &&
                    String(currentUserId) === String(review.user_id)
                  }
                  labels={t.reviews}
                  canReport={isAuthenticated}
                  onUpdate={onReviewUpdate}
                  onDelete={onReviewDelete}
                />
              ))}
            </div>
          )}

          {hasMoreReviews && (
            <button
              ref={showAllButtonRef}
              type="button"
              onClick={() => setIsAllOpen(true)}
              aria-haspopup="dialog"
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm font-semibold text-stone-700 transition-colors hover:border-orange-300 hover:text-orange-700 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 dark:hover:border-orange-500/50 dark:hover:text-orange-400"
            >
              <MessagesSquare size={17} strokeWidth={2} />
              {t.reviews.showAll.replace(
                "{{count}}",
                formatCount(reviewStats.total),
              )}
            </button>
          )}

          {isAuthenticated && canReview && (
            <ReviewForm onSubmit={onReviewSubmit} labels={{
                write: t.reviews.write,
                rating: t.reviews.rating,
                placeholder: t.reviews.placeholder,
                submit: t.reviews.submit,
                submitting: t.reviews.submitting,
            }} />
          )}

          {!isAuthenticated && (
            <div className="mt-6 rounded-[1.5rem] border border-stone-300 bg-white p-6 dark:border-stone-700 dark:bg-stone-900">
              <p className="text-sm text-stone-500 dark:text-stone-400">
                {t.reviews.signIn}
              </p>
              <Link
                to="/login"
                className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-orange-700 hover:text-orange-800 dark:text-orange-300 dark:hover:text-orange-200"
              >
                {t.actions.loginToLike}
                <ArrowLeft size={15} className="rtl:rotate-180" />
              </Link>
            </div>
          )}
        </div>
      </div>

      {isAllOpen && (
        <ReviewsModal
          fetchPage={fetchReviewsPage}
          reviewsVersion={reviewsVersion}
          language={language}
          currentUserId={currentUserId}
          canReport={isAuthenticated}
          labels={t.reviews}
          countForms={t.reviewCount}
          starForms={t.starCount}
          onUpdate={onReviewUpdate}
          onDelete={onReviewDelete}
          onClose={() => setIsAllOpen(false)}
          returnFocusTo={showAllButtonRef}
        />
      )}
    </section>
  );
}
