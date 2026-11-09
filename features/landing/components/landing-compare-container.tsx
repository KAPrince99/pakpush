import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Shared deep-grey stage for studio before/after demos — fixed size for FlatLay, On-Model, etc. */
export function LandingCompareContainer({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative mx-auto aspect-[5/4] w-full max-w-xl overflow-hidden bg-[#e0e0df] p-4 sm:p-6 dark:bg-[#1a1d1f]",
        className,
      )}
    >
      {children}
    </div>
  );
}
