import Link from "next/link";
import { Check } from "lucide-react";
import { APP_ROUTES } from "@/features/auth/constants";
import { FLAT_LAY_LAB_LABEL } from "@/features/flat-lay/constants";
import { IMAGE_REFERENCE_LAB_LABEL } from "@/features/image-reference/constants";
import { ON_MODEL_LAB_LABEL } from "@/features/on-model/constants";
import { LibraryImage } from "@/features/library/components/library-image";
import {
  formatGenerationDate,
  getCampaignProductName,
  getGenerationModelName,
  getGenerationProductName,
  getOptionalGenerationModelName,
  getImageReferenceGarmentSummary,
} from "@/features/library/utils";
import type { LibraryItem } from "@/features/library/types";
import { cn } from "@/lib/utils";

type LibraryCardProps = {
  item: LibraryItem;
  selected: boolean;
  selectionActive: boolean;
  onToggleSelect: () => void;
  eager?: boolean;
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

  if (item.kind === "on-model") {
    const modelName = getOptionalGenerationModelName(item.generation);
    const garments = getImageReferenceGarmentSummary(item.generation);
    const details = [ON_MODEL_LAB_LABEL, modelName, garments || null]
      .filter(Boolean)
      .join(" \u00b7 ");

    return {
      ariaLabel: `View ${ON_MODEL_LAB_LABEL}`,
      selectLabel: ON_MODEL_LAB_LABEL,
      imageAlt: `Generated ${ON_MODEL_LAB_LABEL}`,
      title: ON_MODEL_LAB_LABEL,
      subtitle: `${details}${dateSuffix}`,
    };
  }

  if (item.kind === "image-reference") {
    const modelName = getOptionalGenerationModelName(item.generation);
    const garments = getImageReferenceGarmentSummary(item.generation);
    const details = [
      IMAGE_REFERENCE_LAB_LABEL,
      modelName,
      garments || null,
    ]
      .filter(Boolean)
      .join(" \u00b7 ");

    return {
      ariaLabel: `View ${IMAGE_REFERENCE_LAB_LABEL}`,
      selectLabel: IMAGE_REFERENCE_LAB_LABEL,
      imageAlt: `Generated ${IMAGE_REFERENCE_LAB_LABEL}`,
      title: IMAGE_REFERENCE_LAB_LABEL,
      subtitle: `${details}${dateSuffix}`,
    };
  }

  if (item.kind === "flat-lay") {
    const garments = getImageReferenceGarmentSummary(item.generation);
    const details = [FLAT_LAY_LAB_LABEL, garments || null]
      .filter(Boolean)
      .join(" \u00b7 ");

    return {
      ariaLabel: `View ${FLAT_LAY_LAB_LABEL}`,
      selectLabel: FLAT_LAY_LAB_LABEL,
      imageAlt: `Generated ${FLAT_LAY_LAB_LABEL}`,
      title: FLAT_LAY_LAB_LABEL,
      subtitle: `${details}${dateSuffix}`,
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
  eager = false,
}: LibraryCardProps) {
  const copy = getCardCopy(item);
  const href = `${APP_ROUTES.library}/${item.kind}/${item.id}`;

  const content = (
    <>
      <div className="relative aspect-[3/4] bg-hover">
        <LibraryImage
          src={item.output_url}
          alt={copy.imageAlt}
          eager={eager}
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
      <div className="flex flex-col gap-0.5 border-t border-border px-3 py-2.5">
        <p className="truncate text-sm font-medium text-foreground">
          {copy.title}
        </p>
        <p className="truncate text-xs text-muted">
          {copy.subtitle}
        </p>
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
