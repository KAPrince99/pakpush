"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/features/theme/theme-context";

export function ThemeToggle() {
  const { toggle } = useTheme();

  return (
    <button
      type="button"
      onClick={toggle}
      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-muted transition hover:bg-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/20"
    >
      <Sun
        aria-hidden="true"
        strokeWidth={1.4}
        className="hidden h-4 w-4 dark:block"
      />
      <Moon
        aria-hidden="true"
        strokeWidth={1.4}
        className="h-4 w-4 dark:hidden"
      />
      <span className="sr-only dark:hidden">Switch to dark mode</span>
      <span className="sr-only hidden dark:inline">Switch to light mode</span>
    </button>
  );
}
