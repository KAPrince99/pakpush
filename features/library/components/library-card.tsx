import Link from "next/link";
import { Check } from "lucide-react";
import { APP_ROUTES } from "@/features/auth/constants";
import { getLibraryCardCopy } from "@/features/library/components/library-card-copy";
import { LibraryImage } from "@/features/library/components/library-image";
import type { LibraryItem } from "@/features/library/types";
import { cn } from "@/lib/utils";

type LibraryCardProps = {
  item: LibraryItem;
  selected: boolean;
  selectionActive: boolean;
  onToggleSelect: () => void;
  eager?: boolean;
  highPriority?: boolean;
  className?: string;
};

function CheckIcon() {
  return (
    <Check aria-hidden="true" strokeWidth={1.8} className="h-3.5 w-3.5" />
  );
}

function SelectionMark({ selected }: { selected: boolean }) {
  return (
    <span
      className={cn(
        "flex h-6 w-6 items-center justify-center rounded-full border-2 shadow-sm transition-colors",
        selected
          ? "border-foreground bg-primary text-primary-foreground"
          : "border-white/90 bg-black/30 text-white/0",
      )}
    >
      <CheckIcon />
    </span>
  );
}

export function LibraryCard({
  item,
  selected,
  selectionActive,
  onToggleSelect,
  eager = false,
  highPriority = false,
  className,
}: LibraryCardProps) {
  const copy = getLibraryCardCopy(item);
  const href = `${APP_ROUTES.library}/${item.kind}/${item.id}`;

  const content = (
    <>
      <div className="relative aspect-[3/4] bg-hover">
        <LibraryImage
          src={item.outputUrl}
          alt={copy.imageAlt}
          eager={eager}
          highPriority={highPriority}
          className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        {selectionActive ? (
          <span
            className={cn(
              "absolute left-2 top-2 transition-opacity",
              selected ? "opacity-100" : "opacity-0 group-hover:opacity-100",
            )}
          >
            <SelectionMark selected={selected} />
          </span>
        ) : null}
      </div>
      <div className="flex flex-col gap-0.5 border-t border-border px-3 py-2.5">
        <p className="truncate text-sm font-medium text-foreground">
          {copy.title}
        </p>
        <p className="truncate text-xs text-muted">{copy.subtitle}</p>
      </div>
    </>
  );

  return (
    <div
      className={cn(
        "group relative overflow-hidden rounded-xl border bg-surface text-left transition-all ",
        selected
          ? "border-accent ring-2 ring-accent"
          : "border-border hover:border-foreground/25 hover:shadow-md",
        className,
      )}
    >
      {selectionActive ? (
        <button
          type="button"
          aria-pressed={selected}
          aria-label={
            selected
              ? `Deselect ${copy.selectLabel}`
              : `Select ${copy.selectLabel}`
          }
          onClick={onToggleSelect}
          className="flex w-full cursor-pointer flex-col"
        >
          {content}
        </button>
      ) : (
        <Link
          href={href}
          aria-label={copy.ariaLabel}
          className="flex cursor-pointer flex-col"
        >
          {content}
        </Link>
      )}

      {selectionActive ? null : (
        <button
          type="button"
          aria-label={`Select ${copy.selectLabel}`}
          onClick={onToggleSelect}
          className="absolute left-1 top-1 z-10 flex h-10 w-10 items-center justify-center opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
        >
          <SelectionMark selected={false} />
        </button>
      )}
    </div>
  );
}
