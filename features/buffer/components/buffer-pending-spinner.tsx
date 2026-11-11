import { PakpushSpinner } from "@/components/brand/pakpush-spinner";

/** Pending action spinner — same border spinner used app-wide. */
export function BufferPendingSpinner({
  className,
  tone = "onPrimary",
}: {
  className?: string;
  tone?: "onPrimary" | "onSurface";
}) {
  return <PakpushSpinner className={className} tone={tone} />;
}
