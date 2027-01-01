import { Moon, Sun } from "lucide-react";

import { useTheme } from "../../hooks/useTheme";

interface ThemeToggleButtonProps {
  /** Spoken label for the action, e.g. "Switch to dark mode". */
  lightLabel: string;
  darkLabel: string;
}

/** The icon-only light/dark switch used in both navbars. */
export function ThemeToggleButton({ lightLabel, darkLabel }: ThemeToggleButtonProps) {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={theme === "dark" ? lightLabel : darkLabel}
      className="tap-target rounded-full p-2.5 text-stone-700 transition-colors hover:bg-stone-200 hover:text-stone-950 dark:text-stone-200 dark:hover:bg-stone-800 dark:hover:text-white"
    >
      {theme === "dark" ? (
        <Sun size={19} strokeWidth={2} />
      ) : (
        <Moon size={19} strokeWidth={2} />
      )}
    </button>
  );
}
