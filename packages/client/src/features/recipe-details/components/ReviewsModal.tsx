import { useEffect, useRef, useState } from "react";
import { Star, X } from "lucide-react";
import { ReviewItem, type ReviewItemProps } from "./ReviewItem";
import Pagination from "../../../components/ui/Pagination";
import type { RecipeReview } from "../../../api/recipe-details.api";
import { formatCount as formatPluralCount, type CountForms } from "../utils";
import { MAX_RATING } from "../constants";

/** "all" keeps every review; a number keeps only that star rating. */
type StarFilter = "all" | number;

/** One page of the pop-up's list, and optionally a single star only. */
export interface ReviewsPageRequest {
  page: number;
  rating: StarFilter;
}

export interface ReviewsPageResult {
  reviews: RecipeReview[];
  total: number;
  totalPages: number;
}

type ReviewsModalLabels = ReviewItemProps["labels"] & {
  allTitle: string;
  close: string;
  pageOf: string;
  previousPage: string;
  nextPage: string;
  paginationLabel: string;
  filterLabel: string;
  filterAll: string;
  emptyRating: string;
  emptyRatingHint: string;
  loadingReviews: string;
  reviewsFailed: string;
  retry: string;
};

interface ReviewsModalProps {
  /**
   * Fetches one page from the server. The pop-up never holds the whole list:
   * a popular recipe can carry hundreds of reviews, and the page above it
   * only needs a count and an average.
   */
  fetchPage: (request: ReviewsPageRequest) => Promise<ReviewsPageResult>;
  /** Bumped by the page after a review is written, changed or removed. */
  reviewsVersion: number;
  language: string;
  currentUserId?: string | number | null;
  canReport: boolean;
  labels: ReviewsModalLabels;
  countForms: CountForms;
  starForms: CountForms;
  onUpdate?: (
    review: RecipeReview,
    rating: number,
    comment: string,
  ) => Promise<void>;
  onDelete?: (review: RecipeReview) => Promise<void>;
  onClose: () => void;
  /** The control that opened the pop-up; focus goes back to it on close. */
  returnFocusTo?: React.RefObject<HTMLElement | null>;
}

const chipClass = (active: boolean) =>
  [
    "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-stone-950",
    active
      ? "border-orange-700 bg-orange-700 text-white"
      : "border-stone-200 bg-white text-stone-600 hover:border-orange-300 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-300 dark:hover:border-orange-700",
  ].join(" ");

/**
 * Full review list in a pop-up, ten per page, so a recipe with hundreds of
 * reviews does not stretch the page. A star row above the list keeps only the
 * rating that was picked; the list, the paging and the count all follow it,
 * and every page comes from the server.
 */
export function ReviewsModal({
  fetchPage,
  reviewsVersion,
  language,
  currentUserId,
  canReport,
  labels,
  countForms,
  starForms,
  onUpdate,
  onDelete,
  onClose,
  returnFocusTo,
}: ReviewsModalProps) {
  const [page, setPage] = useState(1);
  const [starFilter, setStarFilter] = useState<StarFilter>("all");
  const [reviews, setReviews] = useState<RecipeReview[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [reloadToken, setReloadToken] = useState(0);

  // What the list should be showing right now. Loading and failure are read
  // off which of those keys has already been answered, so the effect below
  // only ever sets state from a callback.
  const requestKey = `${starFilter}:${page}:${reviewsVersion}:${reloadToken}`;
  const [answeredKey, setAnsweredKey] = useState("");
  const [failedKey, setFailedKey] = useState("");
  const isLoading = answeredKey !== requestKey;
  const failed = failedKey === requestKey;

  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let isCurrent = true;

    fetchPage({ page, rating: starFilter })
      .then((result) => {
        if (!isCurrent) return;

        const pages = Math.max(1, result.totalPages);

        setReviews(result.reviews);
        setTotal(result.total);
        setTotalPages(pages);
        setAnsweredKey(requestKey);

        // A review can disappear while the pop-up is open; never sit on a
        // page past the end of the list.
        if (page > pages) setPage(pages);
      })
      .catch((error) => {
        console.error("Reviews page loading error:", error);

        if (!isCurrent) return;

        setFailedKey(requestKey);
        setAnsweredKey(requestKey);
      });

    return () => {
      isCurrent = false;
    };
  }, [fetchPage, page, requestKey, starFilter]);

  const chooseStarFilter = (value: StarFilter) => {
    setStarFilter(value);
    setPage(1);
  };

  const handleUpdate = async (
    review: RecipeReview,
    rating: number,
    comment: string,
  ) => {
    await onUpdate?.(review, rating, comment);
    setReloadToken((token) => token + 1);
  };

  const handleDelete = async (review: RecipeReview) => {
    await onDelete?.(review);
    setReloadToken((token) => token + 1);
  };

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;

    closeButtonRef.current?.focus();
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }

      if (event.key !== "Tab" || !dialogRef.current) return;

      const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])',
      );

      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
      // Back to the button that opened the pop-up, not the top of the page.
      const returnTarget = returnFocusTo?.current ?? previouslyFocused;
      returnTarget?.focus();
    };
  }, [onClose, returnFocusTo]);

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-stone-950/60 backdrop-blur-sm sm:items-center sm:p-6"
      role="presentation"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="all-reviews-title"
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[2rem] bg-[#fbf7f0] shadow-2xl dark:bg-stone-950 sm:max-h-[85vh] sm:rounded-[2rem]"
      >
        <header className="flex items-start justify-between gap-4 border-b border-stone-200 px-5 py-4 dark:border-stone-800 sm:px-6">
          <div className="min-w-0">
            <h2
              id="all-reviews-title"
              className="font-serif text-xl font-semibold text-stone-900 dark:text-stone-100"
            >
              {labels.allTitle}
            </h2>
            <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
              {total > 0 && (
                <>
                  {labels.pageOf
                    .replace("{{page}}", String(page))
                    .replace("{{total}}", String(totalPages))}
                  {" · "}
                </>
              )}
              {formatPluralCount(total, countForms, language)}
            </p>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label={labels.close}
            className="rounded-full p-2 text-stone-600 transition hover:bg-stone-200 dark:text-stone-300 dark:hover:bg-stone-800"
          >
            <X size={20} strokeWidth={2} />
          </button>
        </header>

        <div className="shrink-0 border-b border-stone-200 px-5 py-3 dark:border-stone-800 sm:px-6">
          <div
            role="group"
            aria-label={labels.filterLabel}
            className="flex flex-wrap items-center gap-2"
          >
            <button
              type="button"
              onClick={() => chooseStarFilter("all")}
              aria-pressed={starFilter === "all"}
              className={chipClass(starFilter === "all")}
            >
              {labels.filterAll}
            </button>

            {Array.from({ length: MAX_RATING }, (_, i) => i + 1).map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => chooseStarFilter(star)}
                aria-pressed={starFilter === star}
                aria-label={formatPluralCount(star, starForms, language)}
                className={chipClass(starFilter === star)}
              >
                <span>{star}</span>
                <Star
                  size={13}
                  className={
                    starFilter === star
                      ? "fill-current"
                      : "fill-orange-400 text-orange-400"
                  }
                />
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {failed ? (
            <div className="rounded-[1.5rem] border border-dashed border-stone-300 p-8 text-center dark:border-stone-700">
              <p className="text-sm text-stone-600 dark:text-stone-400">
                {labels.reviewsFailed}
              </p>
              <button
                type="button"
                onClick={() => setReloadToken((token) => token + 1)}
                className="mt-4 inline-flex h-10 items-center justify-center rounded-xl bg-orange-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-orange-800"
              >
                {labels.retry}
              </button>
            </div>
          ) : isLoading && reviews.length === 0 ? (
            <div className="space-y-4" aria-busy="true">
              <p className="text-sm text-stone-500 dark:text-stone-400">
                {labels.loadingReviews}
              </p>
              {Array.from({ length: 3 }).map((_, index) => (
                <div
                  key={index}
                  className="h-24 animate-pulse rounded-[1.5rem] bg-stone-200/70 dark:bg-stone-800/60"
                />
              ))}
            </div>
          ) : reviews.length === 0 ? (
            <div className="rounded-[1.5rem] border border-dashed border-stone-300 p-8 text-center dark:border-stone-700">
              <Star
                size={24}
                className="mx-auto text-stone-400 dark:text-stone-500"
              />
              <p className="mt-3 font-semibold text-stone-900 dark:text-stone-100">
                {labels.emptyRating}
              </p>
              <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                {labels.emptyRatingHint}
              </p>
            </div>
          ) : (
            <div
              className={
                isLoading ? "space-y-4 opacity-60 transition-opacity" : "space-y-4"
              }
            >
              {reviews.map((review) => (
                <ReviewItem
                  key={review.id}
                  review={review}
                  language={language}
                  isOwn={
                    currentUserId !== undefined &&
                    currentUserId !== null &&
                    String(currentUserId) === String(review.user_id)
                  }
                  labels={labels}
                  canReport={canReport}
                  onUpdate={handleUpdate}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          )}
        </div>

        {totalPages > 1 && (
          <div className="border-t border-stone-200 px-5 py-3 dark:border-stone-800 sm:px-6">
            <div className="[&>nav]:mt-0">
              <Pagination
                currentPage={page}
                totalPages={totalPages}
                onPageChange={setPage}
                previousLabel={labels.previousPage}
                nextLabel={labels.nextPage}
                ariaLabel={labels.paginationLabel}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
