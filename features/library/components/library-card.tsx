import Image from "next/image";
import Link from "next/link";
import { APP_ROUTES } from "@/features/auth/constants";
import {
  formatGenerationDate,
  getCampaignProductName,
  getGenerationModelName,
  getGenerationProductName,
} from "@/features/library/utils";
import type { LibraryItem } from "@/features/library/types";
import { cn } from "@/lib/utils";

type LibraryCardProps = {
  item: LibraryItem;
  selected: boolean;
  selectionActive: boolean;
  onToggleSelect: () => void;
};

function CheckIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      className="h-3.5 w-3.5"
    >
      <path
        d="M3.5 8.5 6.5 11.5 12.5 4.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SelectionMark({ selected }: { selected: boolean }) {
  return (
    <span
      className={cn(
        "flex h-6 w-6 items-center justify-center rounded-full border-2 shadow-sm transition-colors",
        selected
          ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
          : "border-white/90 bg-black/30 text-white/0",
      )}
    >
      <CheckIcon />
    </span>
  );
}

function getCardCopy(item: LibraryItem) {
  const createdAt = formatGenerationDate(item.created_at);
  const dateSuffix = createdAt ? ` \u00b7 ${createdAt}` : "";

  if (item.kind === "model") {
    return {
      ariaLabel: "View studio model portrait",
      selectLabel: "studio model portrait",
      imageAlt: "Studio model portrait",
      title: "Studio portrait",
      subtitle: `Model Generation${dateSuffix}`,
    };
  }

  if (item.kind === "reference") {
    const productName = getGenerationProductName(item.generation);
    const modelName = getGenerationModelName(item.generation);

    return {
      ariaLabel: `View ${productName} reference shot`,
      selectLabel: `${productName} reference shot`,
      imageAlt: `${productName} reference shot`,
      title: productName,
      subtitle: `Reference \u00b7 ${modelName}${item.generation.clothing_image_url ? " \u00b7 Top" : ""}${dateSuffix}`,
    };
  }

  if (item.kind === "campaign") {
    const productName = getCampaignProductName(item.generation);

    return {
      ariaLabel: `View ${productName} campaign shot`,
      selectLabel: `${productName} campaign shot`,
      imageAlt: `${productName} campaign shot`,
      title: productName,
      subtitle: `Glasses Campaign${dateSuffix}`,
    };
  }

  const productName = getGenerationProductName(item.generation);
  const modelName = getGenerationModelName(item.generation);

  return {
    ariaLabel: `View ${productName} try-on`,
    selectLabel: `${productName} try-on`,
    imageAlt: `${productName} try-on`,
    title: productName,
    subtitle: `${modelName}${item.generation.clothing_image_url ? " \u00b7 Top" : ""}${dateSuffix}`,
  };
}

export function LibraryCard({
  item,
  selected,
  selectionActive,
  onToggleSelect,
}: LibraryCardProps) {
  const copy = getCardCopy(item);
  const href = `${APP_ROUTES.library}/${item.kind}/${item.id}`;

  const content = (
    <>
      <div className="relative aspect-[3/4] bg-zinc-100 dark:bg-zinc-900">
        <Image
          src={item.output_url}
          alt={copy.imageAlt}
          fill
          sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
          className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        {selectionActive ? (
          <span
            className={cn(
              "absolute left-2 top-2 transition-opacity",
              selected
                ? "opacity-100"
                : "opacity-0 group-hover:opacity-100",
            )}
          >
            <SelectionMark selected={selected} />
          </span>
        ) : null}
      </div>
      <div className="flex flex-col gap-0.5 border-t border-zinc-200 px-3 py-2.5 dark:border-zinc-800">
        <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
          {copy.title}
        </p>
        <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
          {copy.subtitle}
        </p>
      </div>
    </>
  );

  return (
    <div
      className={cn(
        "group relative overflow-hidden rounded-xl border bg-white text-left transition-all dark:bg-zinc-950",
        selected
          ? "border-zinc-900 ring-2 ring-zinc-900 dark:border-zinc-100 dark:ring-zinc-100"
          : "border-zinc-200 hover:border-zinc-400 hover:shadow-md dark:border-zinc-800 dark:hover:border-zinc-600",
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
