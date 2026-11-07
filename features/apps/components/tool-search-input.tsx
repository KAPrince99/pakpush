"use client";

import { useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";
import { ToolSearchShortcutHint } from "@/features/apps/components/tool-search-shortcut-hint";
import { useToolSearch } from "@/hooks/apps/use-tool-search";
import { cn } from "@/lib/utils";

function isEditableTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(
    target.closest("input, textarea, select, [contenteditable=true]"),
  );
}

export function ToolSearchInput() {
  const { query, changeQuery, clearQuery, submitQuery } = useToolSearch();
  const inputRef = useRef<HTMLInputElement>(null);
  const hasQuery = query.trim().length > 0;

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key.toLowerCase() !== "f") return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (isEditableTarget(event.target)) return;

      event.preventDefault();
      const input = inputRef.current;
      if (!input) return;
      input.focus();
      input.select();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="relative mx-auto min-w-0 max-w-2xl flex-1 lg:mx-0 lg:max-w-2xl">
      <label htmlFor="app-tool-search" className="sr-only">
        Search tools
      </label>
      <Input
        ref={inputRef}
        id="app-tool-search"
        type="search"
        value={query}
        placeholder="Search tools"
        className={cn(
          "h-11 bg-surface pr-12",
          "[&::-webkit-search-cancel-button]:appearance-none",
          "[&::-webkit-search-decoration]:appearance-none",
        )}
        aria-keyshortcuts="F Escape"
        onChange={(event) => changeQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            clearQuery();
            event.currentTarget.blur();
            return;
          }
          if (event.key === "Enter") {
            event.preventDefault();
            submitQuery();
          }
        }}
      />
      <ToolSearchShortcutHint showEsc={hasQuery} />
    </div>
  );
}
