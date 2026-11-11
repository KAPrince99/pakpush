import { cn } from "@/lib/utils";

type PakpushSpinnerProps = {
  className?: string;
  /** Outline contrast: white on filled/primary buttons, foreground on surfaces. */
  tone?: "onPrimary" | "onSurface";
};

/** Classic border spinner for pending actions (not skeleton placeholders). */
export function PakpushSpinner({
  className,
  tone = "onPrimary",
}: PakpushSpinnerProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "size-4 shrink-0 animate-spin rounded-full border-2",
        tone === "onPrimary"
          ? "border-white/40 border-t-white"
          : "border-foreground/30 border-t-foreground",
        className,
      )}
    />
  );
}
