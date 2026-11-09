import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Quiet paper stage for product demos — Specsight-style proof surface. */
export function LandingProductStage({
  children,
  className,
  label,
}: {
  children: ReactNode;
  className?: string;
  label?: string;
}) {
  return (
    <div
      className={cn(
        "overflow-hidden border border-border bg-surface",
        className,
      )}
    >
      {label ? (
        <div className="border-b border-border px-3 py-2.5">
          <span className="text-xs text-muted">{label}</span>
        </div>
      ) : null}
      <div className="bg-background/30">{children}</div>
    </div>
  );
}
