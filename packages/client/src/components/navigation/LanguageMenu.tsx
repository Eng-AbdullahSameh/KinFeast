import { Globe2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import type { Language } from "../../context/LanguageContext";
import { useLanguage } from "../../hooks/useLanguage";

/**
 * One list of languages for the whole app. Adding a language here adds it to
 * the recipe navbar, the business navbar and every drawer at once.
 */
export const LANGUAGES: { code: Language; label: string }[] = [
  { code: "en", label: "English" },
  { code: "ar", label: "العربية" },
];

interface LanguageMenuButtonProps {
  label: string;
  className?: string;
}

/** The globe button and its dropdown, as used in the recipe navbar. */
export function LanguageMenuButton({ label, className = "" }: LanguageMenuButtonProps) {
  const { language, setLanguage } = useLanguage();
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  return (
    <div className={`relative ${className}`} ref={wrapperRef}>
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-label={label}
        aria-expanded={open}
        className="tap-target rounded-full p-2.5 text-stone-700 transition-colors hover:bg-stone-200 hover:text-stone-950 dark:text-stone-200 dark:hover:bg-stone-800 dark:hover:text-white"
      >
        <Globe2 size={19} strokeWidth={2} />
      </button>

      {open && (
        <div className="absolute end-0 top-full z-50 mt-2 w-44 overflow-hidden rounded-2xl border border-stone-200 bg-white p-1.5 shadow-xl dark:border-stone-700 dark:bg-stone-900">
          {LANGUAGES.map((item) => (
            <button
              key={item.code}
              type="button"
              onClick={() => {
                setLanguage(item.code);
                setOpen(false);
              }}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm transition-colors ${
                language === item.code
                  ? "bg-orange-500/10 font-semibold text-orange-600 dark:bg-orange-400/10 dark:text-orange-400"
                  : "text-stone-700 hover:bg-stone-100 dark:text-stone-200 dark:hover:bg-stone-800"
              }`}
            >
              <span>{item.label}</span>

              {language === item.code && (
                <span
                  className="text-xs text-orange-500 dark:text-orange-400"
                  aria-hidden="true"
                >
                  ✓
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

interface LanguageListProps {
  onSelect?: () => void;
  /** -1 keeps the list out of the tab order while its drawer is closed. */
  tabIndex?: number;
}

/** The same choices as a stacked list, for drawers and panels. */
export function LanguageList({ onSelect, tabIndex = 0 }: LanguageListProps) {
  const { language, setLanguage } = useLanguage();

  return (
    <div className="dashboard-scrollbar max-h-64 overflow-y-auto rounded-2xl border border-stone-200 bg-white p-1.5 dark:border-stone-800 dark:bg-stone-900">
      {LANGUAGES.map((item) => (
        <button
          key={item.code}
          type="button"
          tabIndex={tabIndex}
          onClick={() => {
            setLanguage(item.code);
            onSelect?.();
          }}
          className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-sm transition-colors ${
            language === item.code
              ? "bg-orange-500/10 font-semibold text-orange-600 dark:bg-orange-400/10 dark:text-orange-400"
              : "text-stone-700 hover:bg-stone-100 dark:text-stone-200 dark:hover:bg-stone-800"
          }`}
        >
          <span>{item.label}</span>

          {language === item.code && (
            <span
              className="text-sm text-orange-500 dark:text-orange-400"
              aria-hidden="true"
            >
              ✓
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
