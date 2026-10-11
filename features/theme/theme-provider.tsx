"use client";

import { useLayoutEffect, useMemo, useState } from "react";
import { THEME_STORAGE_KEY, type ThemeChoice } from "@/features/theme/constants";
import { ThemeContext, type ThemeContextValue } from "@/features/theme/theme-context";

function readChoice(): ThemeChoice {
  const stored = localStorage.getItem(THEME_STORAGE_KEY);
  if (stored === "light" || stored === "dark" || stored === "system") {
    return stored;
  }
  return "system";
}

function systemPrefersDark() {
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function resolveTheme(choice: ThemeChoice) {
  if (choice === "system") {
    return systemPrefersDark() ? "dark" : "light";
  }
  return choice;
}

function applyTheme(resolved: "light" | "dark") {
  document.documentElement.classList.toggle("dark", resolved === "dark");
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [choice, setChoice] = useState<ThemeChoice>("system");
  const [resolved, setResolved] = useState<"light" | "dark">("light");

  useLayoutEffect(() => {
    const stored = readChoice();
    const nextResolved = resolveTheme(stored);
    setChoice(stored);
    setResolved(nextResolved);
    applyTheme(nextResolved);
  }, []);

  useLayoutEffect(() => {
    if (choice !== "system") return;

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      const nextResolved = media.matches ? "dark" : "light";
      setResolved(nextResolved);
      applyTheme(nextResolved);
    };

    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [choice]);

  const value = useMemo<ThemeContextValue>(() => {
    return {
      choice,
      resolved,
      setTheme(next) {
        const nextResolved = resolveTheme(next);
        localStorage.setItem(THEME_STORAGE_KEY, next);
        setChoice(next);
        setResolved(nextResolved);
        applyTheme(nextResolved);
      },
      toggle() {
        const next = document.documentElement.classList.contains("dark")
          ? "light"
          : "dark";
        const nextResolved = resolveTheme(next);
        localStorage.setItem(THEME_STORAGE_KEY, next);
        setChoice(next);
        setResolved(nextResolved);
        applyTheme(nextResolved);
      },
    };
  }, [choice, resolved]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
