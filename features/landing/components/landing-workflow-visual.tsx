import Image from "next/image";
import { LANDING_ASSETS, LANDING_COPY } from "@/features/landing/constants";
import { cn } from "@/lib/utils";

/**
 * Hero under-visual — wireframe positions:
 *
 *   BUILT
 *   [TOP]  FOR
 *   E-COMMERCE  [BOTTOM]
 *   BUSINESSES
 *                    | tall model |
 */
export function LandingWorkflowVisual() {
  const { builtFor: copy } = LANDING_COPY;
  const { builtFor: assets } = LANDING_ASSETS;

  return (
    <div
      className="overflow-hidden border border-border bg-white"
      role="img"
      aria-label={copy.ariaLabel}
    >
      <div className="grid lg:grid-cols-[minmax(0,1.45fr)_minmax(12rem,0.55fr)]">
        <div
          className={cn(
            "grid items-start gap-x-5 gap-y-4 p-5 sm:gap-x-7 sm:gap-y-5 sm:p-7 lg:min-h-[28rem] lg:content-between lg:gap-x-8 lg:p-8",
            "[grid-template-columns:auto_auto]",
            "[grid-template-rows:auto_auto_auto]",
          )}
        >
          <div className="col-start-1 row-start-1 flex flex-col translate-y-4 sm:translate-y-6 lg:translate-y-8">
            <Word
              className="mb-2 flex w-[12rem] -translate-y-3 justify-center sm:mb-3 sm:w-[16rem] sm:-translate-y-4 lg:w-[18rem] lg:-translate-y-5"
              text={copy.line1}
            />
            <SquareImage
              className="size-[12rem] sm:size-[16rem] lg:size-[18rem]"
              src={assets.top.src}
              alt={assets.top.alt}
              sizes="(max-width: 640px) 192px, (max-width: 1024px) 256px, 288px"
              priority
            />
          </div>

          <Word
            className="col-start-1 row-start-2 -translate-y-10 self-center sm:-translate-y-14 lg:-translate-y-16"
            text={copy.line3}
          />
          <div className="col-start-2 row-start-2 flex -translate-y-28 flex-col sm:-translate-y-40 lg:-translate-y-48">
            <Word
              className="mb-2 flex w-[12rem] -translate-y-3 justify-center sm:mb-3 sm:w-[16rem] sm:-translate-y-4 lg:w-[18rem] lg:-translate-y-5"
              text={copy.line2}
            />
            <SquareImage
              className="size-[12rem] sm:size-[16rem] lg:size-[18rem]"
              src={assets.bottom.src}
              alt={assets.bottom.alt}
              sizes="(max-width: 640px) 192px, (max-width: 1024px) 256px, 288px"
            />
          </div>

          <Word
            className="col-start-2 row-start-3 -translate-y-16 justify-self-start sm:-translate-y-24 lg:-translate-y-28"
            text={copy.line4}
          />
        </div>

        <div className="relative min-h-[22rem] border-t border-border sm:min-h-[26rem] lg:min-h-0 lg:border-t-0 lg:border-l">
          <Image
            src={assets.model.src}
            alt={assets.model.alt}
            fill
            sizes="(max-width: 1024px) 100vw, 32vw"
            className="object-cover object-[center_18%]"
            priority
          />
        </div>
      </div>
    </div>
  );
}

function Word({ text, className }: { text: string; className?: string }) {
  return (
    <span
      className={cn(
        "font-display text-3xl font-bold tracking-tight whitespace-nowrap text-foreground uppercase sm:text-4xl lg:text-[2.75rem] lg:leading-none",
        className,
      )}
    >
      {text}
    </span>
  );
}

function SquareImage({
  src,
  alt,
  sizes,
  className,
  priority = false,
}: {
  src: string;
  alt: string;
  sizes: string;
  className?: string;
  priority?: boolean;
}) {
  return (
    <div
      className={cn(
        "relative size-[7.25rem] shrink-0 overflow-hidden border border-border bg-hover sm:size-[9.5rem] lg:size-[10.5rem]",
        className,
      )}
    >
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        className="object-cover"
        priority={priority}
      />
    </div>
  );
}
