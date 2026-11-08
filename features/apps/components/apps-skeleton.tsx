import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

function Pulse({ className }: { className?: string }) {
  return <div className={cn("animate-pulse bg-hover", className)} />;
}

function CardChrome({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex h-full flex-col overflow-hidden border border-border bg-surface",
        className,
      )}
    >
      {children}
      <div className="flex flex-1 flex-col gap-1.5 p-3 sm:p-4">
        <div className="flex items-start justify-between gap-3">
          <Pulse className="h-5 w-28 rounded sm:h-6 sm:w-32" />
          <Pulse className="mt-0.5 h-5 w-5 shrink-0 rounded" />
        </div>
        <Pulse className="h-4 w-full max-w-[90%] rounded" />
        <Pulse className="h-4 w-3/5 rounded" />
      </div>
    </div>
  );
}

function SectionHeadingSkeleton() {
  return <Pulse className="h-6 w-72 max-w-full rounded sm:h-7 md:h-8" />;
}

/** Flat Lay inset: result + bottom-left input square */
function InsetCardSkeleton() {
  return (
    <CardChrome>
      <div className="relative aspect-[4/5] overflow-hidden bg-hover">
        <Pulse className="absolute inset-0" />
        <div className="absolute bottom-0 left-0 z-10 w-[32%] border-2 border-white bg-white">
          <Pulse className="aspect-square w-full" />
        </div>
      </div>
    </CardChrome>
  );
}

/** On-Model wide: TOP|BOTTOM stack + FRONT + BACK */
function OnModelWideSkeleton() {
  return (
    <CardChrome>
      <div className="relative aspect-[5/2] overflow-hidden bg-[#e2e6e9]">
        <div className="grid h-full grid-cols-[0.85fr_1.35fr_1.35fr]">
          <div className="grid min-h-0 grid-rows-2">
            <div className="min-h-0 p-1 sm:p-1.5">
              <Pulse className="h-full w-full rounded-sm" />
            </div>
            <div className="min-h-0 p-1 sm:p-1.5">
              <Pulse className="h-full w-full rounded-sm" />
            </div>
          </div>
          <div className="min-h-0 p-0.5 sm:p-1">
            <Pulse className="h-full w-full rounded-sm" />
          </div>
          <div className="min-h-0 p-0.5 sm:p-1">
            <Pulse className="h-full w-full rounded-sm" />
          </div>
        </div>
      </div>
    </CardChrome>
  );
}

/** On-Model stack/dress: garment | model */
function OnModelStackSkeleton() {
  return (
    <CardChrome>
      <div className="relative aspect-[5/4] overflow-hidden bg-hover">
        <div className="grid h-full grid-cols-[0.9fr_1.45fr]">
          <div className="min-h-0 p-1 sm:p-1.5">
            <Pulse className="h-full w-full rounded-sm" />
          </div>
          <div className="min-h-0 p-0.5 sm:p-1">
            <Pulse className="h-full w-full rounded-sm" />
          </div>
        </div>
      </div>
    </CardChrome>
  );
}

/** Image Reference: REFERENCE | GENERATED */
function ImageReferenceSkeleton() {
  return (
    <CardChrome>
      <div className="relative aspect-[5/4] overflow-hidden bg-hover">
        <div className="grid h-full grid-cols-2">
          <Pulse className="h-full w-full" />
          <Pulse className="h-full w-full" />
        </div>
      </div>
    </CardChrome>
  );
}

function SectionSkeleton({ children }: { children: ReactNode }) {
  return (
    <section className="space-y-5">
      <SectionHeadingSkeleton />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
        {children}
      </div>
    </section>
  );
}

export function AppsSkeleton() {
  return (
    <div className="space-y-10" aria-hidden>
      <SectionSkeleton>
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            // eslint-disable-next-line react/no-array-index-key
            key={`flat-lay-${index}`}
            className="lg:col-span-2"
          >
            <InsetCardSkeleton />
          </div>
        ))}
      </SectionSkeleton>

      <SectionSkeleton>
        <div className="sm:col-span-2 lg:col-span-6">
          <OnModelWideSkeleton />
        </div>
        <div className="lg:col-span-3">
          <OnModelStackSkeleton />
        </div>
        <div className="lg:col-span-3">
          <OnModelStackSkeleton />
        </div>
      </SectionSkeleton>

      <SectionSkeleton>
        <div className="lg:col-span-3">
          <ImageReferenceSkeleton />
        </div>
        <div className="lg:col-span-3">
          <ImageReferenceSkeleton />
        </div>
      </SectionSkeleton>
    </div>
  );
}
