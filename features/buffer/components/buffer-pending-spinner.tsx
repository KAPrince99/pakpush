import { cn } from "@/lib/utils";

/** Same border spinner used by Queue/Generate/Library delete actions. */
export function BufferPendingSpinner({
  className,
  tone = "onPrimary",
}: {
  className?: string;
  tone?: "onPrimary" | "onSurface";
}) {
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
