import Image from "next/image";
import { cn } from "@/lib/utils";

export function LandingBeforeAfter({
  inputSrc,
  inputAlt,
  resultSrc,
  resultAlt,
  label,
  className,
}: {
  inputSrc: string;
  inputAlt: string;
  resultSrc: string;
  resultAlt: string;
  label?: string;
  className?: string;
}) {
  return (
    <figure className={cn("space-y-3", className)}>
      {label ? (
        <figcaption className="text-xs font-medium tracking-[0.14em] text-muted uppercase">
          {label}
        </figcaption>
      ) : null}
      <div className="grid grid-cols-2 gap-2 sm:gap-3">
        <div className="relative aspect-[4/5] overflow-hidden bg-surface">
          <Image
            src={inputSrc}
            alt={inputAlt}
            fill
            sizes="(max-width: 768px) 45vw, 240px"
            className="object-cover"
          />
          <span className="absolute bottom-2 left-2 bg-background/90 px-2 py-1 text-[10px] font-medium tracking-wide text-foreground uppercase">
            Before
          </span>
        </div>
        <div className="relative aspect-[4/5] overflow-hidden bg-surface">
          <Image
            src={resultSrc}
            alt={resultAlt}
            fill
            sizes="(max-width: 768px) 45vw, 240px"
            className="object-cover"
          />
          <span className="absolute bottom-2 left-2 bg-background/90 px-2 py-1 text-[10px] font-medium tracking-wide text-foreground uppercase">
            After
          </span>
        </div>
      </div>
    </figure>
  );
}
