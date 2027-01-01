import { Bookmark, Check, Heart, Printer, Share2 } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "../../../components/ui/Button";

interface RecipeActionsProps {
  isFavorited: boolean;
  isLiked: boolean;
  isActionLoading: boolean;
  shareCopied: boolean;
  onFavorite: () => void;
  onLike: () => void;
  onShare: () => void;
  onPrint: () => void;
  extraActions?: ReactNode;
  labels: {
    save: string;
    saved: string;
    like: string;
    liked: string;
    share: string;
    copied: string;
    print: string;
  };
}

export function RecipeActions({
  isFavorited,
  isLiked,
  isActionLoading,
  shareCopied,
  onFavorite,
  onLike,
  onShare,
  onPrint,
  extraActions,
  labels,
}: RecipeActionsProps) {
  return (
    <div className="mt-5 flex flex-wrap gap-3">
      <Button
        variant={isFavorited ? "primary" : "secondary"}
        onClick={onFavorite}
        disabled={isActionLoading}
        // A toggle: screen readers need to hear whether the recipe is saved,
        // not just read the label that changes.
        aria-pressed={isFavorited}
        leftIcon={
          <Bookmark
            size={18}
            className={isFavorited ? "fill-current" : ""}
          />
        }
      >
        {isFavorited ? labels.saved : labels.save}
      </Button>

      <Button
        variant={isLiked ? "danger" : "secondary"}
        onClick={onLike}
        disabled={isActionLoading}
        aria-pressed={isLiked}
        leftIcon={
          <Heart size={18} className={isLiked ? "fill-current" : ""} />
        }
        className="hover:border-rose-300 hover:text-rose-700 dark:hover:border-rose-800 dark:hover:text-rose-400"
      >
        {isLiked ? labels.liked : labels.like}
      </Button>

      <Button
        variant="secondary"
        onClick={onShare}
        leftIcon={
          shareCopied ? <Check size={18} /> : <Share2 size={18} />
        }
        className="hover:border-cyan-300 hover:text-cyan-700 dark:hover:border-cyan-800 dark:hover:text-cyan-400"
      >
        {shareCopied ? labels.copied : labels.share}
      </Button>

      <Button
        variant="secondary"
        onClick={onPrint}
        leftIcon={<Printer size={18} />}
      >
        {labels.print}
      </Button>

      {extraActions}
    </div>
  );
}