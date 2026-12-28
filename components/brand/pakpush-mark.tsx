import { cn } from "@/lib/utils";

type PakpushMarkProps = {
  className?: string;
  title?: string;
};

/** Diamond mark with a blue accent on the upper-left edge. */
export function PakpushMark({ className, title }: PakpushMarkProps) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={cn("shrink-0 overflow-visible", className)}
      fill="none"
      aria-hidden={title ? undefined : true}
      role={title ? "img" : undefined}
    >
      {title ? <title>{title}</title> : null}
      <path
        d="M50 10 L90 50 L50 90 L10 50 Z"
        className="pakpush-mark-diamond stroke-foreground"
        strokeWidth="7"
        strokeLinejoin="round"
      />
      <path
        d="M50 10 L10 50"
        className="pakpush-mark-accent"
        stroke="var(--link)"
        strokeWidth="11"
        strokeLinecap="round"
      />
    </svg>
  );
}
