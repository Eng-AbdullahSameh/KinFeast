import { useState } from "react";
import { Link } from "react-router-dom";
import { MessageCircle, ArrowLeft } from "lucide-react";
import { StarRating } from "./StarRating";
import { ReviewForm } from "./ReviewForm";
import { Card } from "../../../components/ui/Card";
import { computeAverageRating, formatRecipeDate } from "../utils";
import {
  reportReview,
  type RecipeReview,
  type ReviewReportReason,
} from "../../../api/recipe-details.api";
import { formatCount } from "../../../utils/formatCount";

interface ReviewsSectionProps {
  reviews: RecipeReview[];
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
      [key: string]: string;
    };
    actions: {
      loginToLike: string;
    };
  };
}

export function ReviewsSection({
  reviews,
  language,
  isAuthenticated,
  canReview,
  onReviewSubmit,
  currentUserId,
  onReviewUpdate,
  onReviewDelete,
  t,
}: ReviewsSectionProps) {
  const averageRating = computeAverageRating(reviews);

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
            {formatCount(reviews.length)}{" "}
            {reviews.length === 1 ? "review" : "reviews"}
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
                  labels={t.reviews}
                  canReport={isAuthenticated}
                  onUpdate={onReviewUpdate}
                  onDelete={onReviewDelete}
                />
              ))}
            </div>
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
    </section>
  );
}
interface ReviewItemProps {
  review: RecipeReview;
  language: string;
  isOwn: boolean;
  canReport: boolean;
  labels: {
    edit: string;
    save: string;
    cancel: string;
    saving: string;
    remove: string;
    confirmRemove: string;
    [key: string]: string;
  };
  onUpdate?: (
    review: RecipeReview,
    rating: number,
    comment: string,
  ) => Promise<void>;
  onDelete?: (review: RecipeReview) => Promise<void>;
}

function ReviewItem({
  review,
  language,
  isOwn,
  canReport,
  labels,
  onUpdate,
  onDelete,
}: ReviewItemProps) {
  const [reportOpen, setReportOpen] = useState(false);
  const [reportMessage, setReportMessage] = useState("");
  const [reportError, setReportError] = useState("");
  const [isReporting, setIsReporting] = useState(false);

  const sendReport = async (reason: ReviewReportReason) => {
    setIsReporting(true);
    setReportError("");
    setReportMessage("");

    try {
      const result = await reportReview(String(review.id), reason);

      setReportMessage(result.message || labels.reportSent);
      setReportOpen(false);
    } catch {
      setReportError(labels.reportFailed);
    } finally {
      setIsReporting(false);
    }
  };
  const [isEditing, setIsEditing] = useState(false);
  const [rating, setRating] = useState(review.rating);
  const [comment, setComment] = useState(review.comment ?? "");
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    if (!onUpdate || !rating) return;

    setIsSaving(true);

    try {
      await onUpdate(review, rating, comment);
      setIsEditing(false);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!onDelete) return;

    if (!window.confirm(labels.confirmRemove)) return;

    await onDelete(review);
  };

  return (
    <article className="rounded-[1.5rem] bg-white p-5 ring-1 ring-stone-900/10 dark:bg-stone-900 dark:ring-white/10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-semibold text-stone-900 dark:text-stone-100">
            {review.user_name}
          </p>
          <p className="mt-1 text-xs text-stone-600 dark:text-stone-300">
            {formatRecipeDate(review.created_at, language)}
          </p>
        </div>

        {!isEditing && <StarRating value={review.rating} />}
      </div>

      {isEditing ? (
        <div className="mt-4">
          <StarRating
            value={rating}
            size={24}
            interactive
            onChange={setRating}
          />

          <textarea
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            rows={3}
            aria-label={labels.edit}
            className="mt-3 w-full resize-none rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-500/10 dark:border-stone-700 dark:bg-stone-950 dark:text-white"
          />

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={!rating || isSaving}
              className="rounded-xl bg-orange-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-orange-800 disabled:opacity-60"
            >
              {isSaving ? labels.saving : labels.save}
            </button>

            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="rounded-xl border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-600 transition hover:border-stone-300 dark:border-stone-700 dark:text-stone-300"
            >
              {labels.cancel}
            </button>
          </div>
        </div>
      ) : (
        <>
          {review.comment && (
            <p className="mt-4 text-sm leading-7 text-stone-600 dark:text-stone-400">
              {review.comment}
            </p>
          )}

          {isOwn && onUpdate && onDelete && (
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setRating(review.rating);
                  setComment(review.comment ?? "");
                  setIsEditing(true);
                }}
                className="rounded-xl border border-stone-200 px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:border-orange-300 hover:text-orange-700 dark:border-stone-700 dark:text-stone-200"
              >
                {labels.edit}
              </button>

              <button
                type="button"
                onClick={() => void handleDelete()}
                className="rounded-xl border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/40"
              >
                {labels.remove}
              </button>
            </div>
          )}

          {!isOwn && canReport && (
            <div className="mt-4">
              {!reportOpen && (
                <button
                  type="button"
                  onClick={() => {
                    setReportOpen(true);
                    setReportMessage("");
                    setReportError("");
                  }}
                  className="text-xs font-semibold text-stone-500 underline-offset-4 transition hover:text-red-600 hover:underline dark:text-stone-400 dark:hover:text-red-400"
                >
                  {labels.report}
                </button>
              )}

              {reportOpen && (
                <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4 dark:border-stone-700 dark:bg-stone-950">
                  <p className="text-xs font-semibold text-stone-700 dark:text-stone-300">
                    {labels.reportTitle}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {(
                      [
                        ["spam", labels.reportSpam],
                        ["abuse", labels.reportAbuse],
                        ["off-topic", labels.reportOffTopic],
                        ["other", labels.reportOther],
                      ] as const
                    ).map(([reason, label]) => (
                      <button
                        key={reason}
                        type="button"
                        disabled={isReporting}
                        onClick={() => void sendReport(reason)}
                        className="rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:border-red-300 hover:text-red-600 disabled:opacity-60 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200"
                      >
                        {label}
                      </button>
                    ))}

                    <button
                      type="button"
                      onClick={() => setReportOpen(false)}
                      className="rounded-xl px-3 py-1.5 text-xs font-semibold text-stone-500 transition hover:text-stone-700 dark:text-stone-400"
                    >
                      {labels.cancelReport}
                    </button>
                  </div>
                </div>
              )}

              {reportMessage && (
                <p className="mt-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  {reportMessage}
                </p>
              )}

              {reportError && (
                <p className="mt-2 text-xs font-semibold text-red-600 dark:text-red-400">
                  {reportError}
                </p>
              )}
            </div>
          )}
        </>
      )}
    </article>
  );
}
