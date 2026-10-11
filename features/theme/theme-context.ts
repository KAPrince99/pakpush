"use client";

import { createContext, useContext } from "react";
import type { ThemeChoice } from "@/features/theme/constants";

export type ThemeContextValue = {
  choice: ThemeChoice;
  resolved: "light" | "dark";
  setTheme: (choice: ThemeChoice) => void;
  toggle: () => void;
};

export const ThemeContext = createContext<ThemeContextValue | null>(null);

export function useTheme() {
  const value = useContext(ThemeContext);
  if (!value) {
    throw new Error("useTheme must be used within ThemeProvider");
  }
  return value;
}
