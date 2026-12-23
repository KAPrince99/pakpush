import type { ReactNode } from "react";
import { FLAT_LAY_LAB_LABEL } from "@/features/flat-lay/constants";
import { IMAGE_REFERENCE_LAB_LABEL } from "@/features/image-reference/constants";
import { ON_MODEL_LAB_LABEL } from "@/features/on-model/constants";
import { cn } from "@/lib/utils";

function Pulse({ className }: { className?: string }) {
  return <div className={cn("animate-pulse bg-hover", className)} />;
}

function CardChrome({
  children,
  title,
}: {
  children: ReactNode;
  title: string;
}) {
  return (
    <div className="flex h-full flex-col overflow-hidden border border-transparent bg-surface">
      {children}
      <div className="flex items-center justify-between gap-3 p-3 sm:p-4">
        <h3 className="min-w-0 text-base font-semibold tracking-tight text-foreground sm:text-lg">
          {title}
        </h3>
        <span
          aria-hidden
          className="shrink-0 text-lg leading-none text-foreground"
        >
          →
        </span>
      </div>
    </div>
  );
}

/** Flat Lay inset: result + bottom-left input square */
function InsetCardSkeleton({ title = FLAT_LAY_LAB_LABEL }: { title?: string }) {
  return (
    <CardChrome title={title}>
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
    <CardChrome title={ON_MODEL_LAB_LABEL}>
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
    <CardChrome title={ON_MODEL_LAB_LABEL}>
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
    <CardChrome title={IMAGE_REFERENCE_LAB_LABEL}>
      <div className="relative aspect-[5/4] overflow-hidden bg-hover">
        <div className="grid h-full grid-cols-2">
          <Pulse className="h-full w-full" />
          <Pulse className="h-full w-full" />
        </div>
      </div>
    </CardChrome>
  );
}

function SectionSkeleton({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-5">
      <h2 className="font-display text-lg font-bold uppercase leading-tight tracking-[0.12em] text-foreground sm:text-xl sm:tracking-[0.14em] md:text-2xl lg:text-2xl lg:tracking-[0.16em]">
        {title}
      </h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
        {children}
      </div>
    </section>
  );
}

export function AppsSkeleton() {
  return (
    <div className="space-y-10" aria-busy="true" aria-live="polite">
      <SectionSkeleton title="Create Flat lay products, sell instantly">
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

      <SectionSkeleton title="See the fit on a model, sell the look">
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

      <SectionSkeleton title="Keep the scene, change the model and clothes">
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
