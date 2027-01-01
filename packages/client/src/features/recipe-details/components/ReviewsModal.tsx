import { useEffect, useMemo, useRef, useState } from "react";
import { X } from "lucide-react";
import { ReviewItem, type ReviewItemProps } from "./ReviewItem";
import Pagination from "../../../components/ui/Pagination";
import type { RecipeReview } from "../../../api/recipe-details.api";
import { formatCount } from "../../../utils/formatCount";

const REVIEWS_PER_PAGE = 10;

type ReviewsModalLabels = ReviewItemProps["labels"] & {
  allTitle: string;
  close: string;
  pageOf: string;
  previousPage: string;
  nextPage: string;
  paginationLabel: string;
};

interface ReviewsModalProps {
  reviews: RecipeReview[];
  language: string;
  currentUserId?: string | number | null;
  canReport: boolean;
  labels: ReviewsModalLabels;
  onUpdate?: (
    review: RecipeReview,
    rating: number,
    comment: string,
  ) => Promise<void>;
  onDelete?: (review: RecipeReview) => Promise<void>;
  onClose: () => void;
}

/**
 * Full review list in a pop-up, ten per page, so a recipe with hundreds of
 * reviews does not stretch the page.
 */
export function ReviewsModal({
  reviews,
  language,
  currentUserId,
  canReport,
  labels,
  onUpdate,
  onDelete,
  onClose,
}: ReviewsModalProps) {
  const [page, setPage] = useState(1);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const totalPages = Math.max(1, Math.ceil(reviews.length / REVIEWS_PER_PAGE));

  const pageReviews = useMemo(() => {
    const start = (page - 1) * REVIEWS_PER_PAGE;
    return reviews.slice(start, start + REVIEWS_PER_PAGE);
  }, [page, reviews]);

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
      previouslyFocused?.focus();
    };
  }, [onClose]);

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
              {labels.pageOf
                .replace("{{page}}", String(page))
                .replace("{{total}}", String(totalPages))}
              {" · "}
              {formatCount(reviews.length)}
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

        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          <div className="space-y-4">
            {pageReviews.map((review) => (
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
                onUpdate={onUpdate}
                onDelete={onDelete}
              />
            ))}
          </div>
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
