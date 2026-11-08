"use client";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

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
  return (
    <div className={cn("relative w-full max-w-2xl", className)}>
      <label htmlFor="library-project-search" className="sr-only">
        Search projects
      </label>
      <Input
        id="library-project-search"
        type="search"
        value={value}
        placeholder="Search projects"
        className={cn(
          "h-11 bg-surface",
          "[&::-webkit-search-cancel-button]:appearance-none",
          "[&::-webkit-search-decoration]:appearance-none",
        )}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            onClear();
            event.currentTarget.blur();
          }
        }}
      />
    </div>
  );
}
