import { AppComingSoonBadge } from "@/features/apps/components/app-coming-soon-badge";
import type { AppShowcaseCard } from "@/features/apps/showcase";
import { cn } from "@/lib/utils";

function PanelImage({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      className={cn("h-full w-full object-cover object-center", className)}
    />
  );
}

function ComingSoon({ card }: { card: AppShowcaseCard }) {
  return card.status !== "live" ? <AppComingSoonBadge /> : null;
}

function InsetThumbnail({ card }: { card: AppShowcaseCard }) {
  if (!card.thumbnailSrc || !card.inputSrc) return null;

  return (
    <div className="relative aspect-[4/5] overflow-hidden bg-surface">
      <PanelImage src={card.thumbnailSrc} alt={card.thumbnailAlt ?? ""} />

      <div className="absolute bottom-0 left-0 z-10 w-[32%] border-2 border-white bg-white">
        <div className="aspect-square w-full overflow-hidden">
          <PanelImage src={card.inputSrc} alt={card.inputAlt ?? ""} />
        </div>
      </div>

      <ComingSoon card={card} />
    </div>
  );
}

/**
 * Wide: TOP over BOTTOM | ON MODEL FRONT | ON MODEL BACK
 */
function OnModelWideThumbnail({ card }: { card: AppShowcaseCard }) {
  if (!card.topSrc || !card.bottomSrc || !card.frontSrc || !card.backSrc) {
    return null;
  }

  const studioBg = card.studioBg ?? "#e2e6e9";

  return (
    <div
      className="relative aspect-[5/2] overflow-hidden"
      style={{ backgroundColor: studioBg }}
    >
      <div className="grid h-full grid-cols-[0.85fr_1.35fr_1.35fr]">
        <div className="grid min-h-0 min-w-0 grid-rows-2">
          <div className="min-h-0 min-w-0 overflow-hidden p-1 sm:p-1.5">
            <PanelImage
              src={card.topSrc}
              alt={card.topAlt ?? ""}
              className="object-contain"
            />
          </div>
          <div className="min-h-0 min-w-0 overflow-hidden p-1 sm:p-1.5">
            <PanelImage
              src={card.bottomSrc}
              alt={card.bottomAlt ?? ""}
              className="object-contain"
            />
          </div>
        </div>
        <div className="min-h-0 min-w-0 overflow-hidden p-0.5 sm:p-1">
          <PanelImage
            src={card.frontSrc}
            alt={card.frontAlt ?? ""}
            className="object-contain"
          />
        </div>
        <div className="min-h-0 min-w-0 overflow-hidden p-0.5 sm:p-1">
          <PanelImage
            src={card.backSrc}
            alt={card.backAlt ?? ""}
            className="object-contain"
          />
        </div>
      </div>

      <ComingSoon card={card} />
    </div>
  );
}

/**
 * Stack / garment: TOP only | one ON MODEL
 */
function OnModelStackThumbnail({ card }: { card: AppShowcaseCard }) {
  const garmentSrc = card.topSrc ?? card.dressSrc;
  const garmentAlt = card.topAlt ?? card.dressAlt ?? "";
  if (!garmentSrc || !card.frontSrc) {
    return null;
  }

  const studioBg = card.studioBg ?? "#e2e6e9";

  return (
    <div
      className="relative aspect-[5/4] overflow-hidden"
      style={{ backgroundColor: studioBg }}
    >
      <div className="grid h-full grid-cols-[0.9fr_1.45fr]">
        <div className="min-h-0 min-w-0 overflow-hidden p-1 sm:p-1.5">
          <PanelImage
            src={garmentSrc}
            alt={garmentAlt}
            className="object-contain"
          />
        </div>
        <div className="min-h-0 min-w-0 overflow-hidden p-0.5 sm:p-1">
          <PanelImage
            src={card.frontSrc}
            alt={card.frontAlt ?? ""}
            className="object-contain"
          />
        </div>
      </div>

      <ComingSoon card={card} />
    </div>
  );
}

/**
 * Image Reference: REFERENCE | GENERATED (equal split)
 */
function ImageReferenceThumbnail({ card }: { card: AppShowcaseCard }) {
  if (!card.referenceSrc || !card.generatedSrc) {
    return null;
  }

  return (
    <div className="relative aspect-[5/4] overflow-hidden bg-surface">
      <div className="grid h-full grid-cols-2">
        <div className="min-h-0 min-w-0 overflow-hidden">
          <PanelImage
            src={card.referenceSrc}
            alt={card.referenceAlt ?? ""}
          />
        </div>
        <div className="min-h-0 min-w-0 overflow-hidden">
          <PanelImage
            src={card.generatedSrc}
            alt={card.generatedAlt ?? ""}
          />
        </div>
      </div>

      <ComingSoon card={card} />
    </div>
  );
}

export function AppThumbnail({
  card,
  className,
}: {
  card: AppShowcaseCard;
  className?: string;
}) {
  const layout = card.layout ?? "inset";

  return (
    <div className={cn("w-full", className)}>
      {layout === "on-model-wide" ? (
        <OnModelWideThumbnail card={card} />
      ) : layout === "on-model-stack" || layout === "on-model-dress" ? (
        <OnModelStackThumbnail card={card} />
      ) : layout === "image-reference" ? (
        <ImageReferenceThumbnail card={card} />
      ) : (
        <InsetThumbnail card={card} />
      )}
    </div>
  );
}
