"use client";

import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
    return true;
  }

  return target.isContentEditable;
}

export function LibrarySearchInput({
  value,
  onChange,
  onClear,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  onClear: () => void;
  className?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);
  const hasValue = value.trim().length > 0;

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }

      if (event.key.toLowerCase() !== "p") {
        return;
      }

      if (isTypingTarget(event.target)) {
        return;
      }

      event.preventDefault();
      const input = inputRef.current;
      if (!input) {
        return;
      }

      input.scrollIntoView({ behavior: "smooth", block: "nearest" });
      input.focus({ preventScroll: true });
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className={cn("relative w-full max-w-2xl", className)}>
      <label htmlFor="library-project-search" className="sr-only">
        Search projects
      </label>
      <Input
        ref={inputRef}
        id="library-project-search"
        type="search"
        value={value}
        placeholder="Search projects"
        className={cn(
          "h-11 bg-surface",
          focused ? (hasValue ? "pr-20" : "pr-14") : "pr-10",
          "[&::-webkit-search-cancel-button]:appearance-none",
          "[&::-webkit-search-decoration]:appearance-none",
        )}
        onChange={(event) => onChange(event.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            onClear();
            event.currentTarget.blur();
          }
        }}
      />
      <div className="absolute top-1/2 right-2 flex -translate-y-1/2 items-center gap-1">
        {focused && hasValue ? (
          <button
            type="button"
            aria-label="Clear search"
            className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-muted transition-colors hover:bg-hover hover:text-foreground"
            onMouseDown={(event) => {
              // Keep focus on the input while clearing.
              event.preventDefault();
            }}
            onClick={() => {
              onClear();
              inputRef.current?.focus();
            }}
          >
            <X className="size-4" aria-hidden />
          </button>
        ) : null}
        {focused ? (
          <kbd className="rounded border border-border bg-background px-1.5 py-0.5 text-[11px] font-medium leading-none text-muted">
            Esc
          </kbd>
        ) : (
          <kbd className="rounded border border-border bg-background px-1.5 py-0.5 text-[11px] font-medium leading-none text-muted">
            P
          </kbd>
        )}
      </div>
    </div>
  );
}
