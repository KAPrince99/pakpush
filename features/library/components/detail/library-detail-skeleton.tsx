import { cn } from "@/lib/utils";

/**
 * Matches LibraryDetailFrame: image column + aside (heading, assets, actions).
 */
export function LibraryDetailSkeleton({
  aspectClassName = "aspect-[3/4]",
}: {
  aspectClassName?: string;
}) {
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]" aria-busy="true">
      <div
        className={cn(
          "relative w-full overflow-hidden rounded-2xl border border-border bg-hover",
          aspectClassName,
        )}
      >
        <div className="absolute inset-0 animate-pulse bg-hover" />
      </div>
      <aside className="flex flex-col gap-6">
        <div className="space-y-2">
          <div className="h-3 w-20 animate-pulse rounded bg-hover" />
          <div className="h-7 w-48 max-w-full animate-pulse rounded bg-hover" />
          <div className="h-4 w-36 animate-pulse rounded bg-hover" />
        </div>
        <div className="space-y-3">
          <div className="h-16 w-full animate-pulse rounded-xl border border-border bg-hover" />
          <div className="h-16 w-full animate-pulse rounded-xl border border-border bg-hover" />
          <div className="h-16 w-full animate-pulse rounded-xl border border-border bg-hover" />
        </div>
        <div className="mt-auto space-y-2">
          <div className="h-10 w-full animate-pulse rounded-lg bg-hover" />
          <div className="h-10 w-full animate-pulse rounded-lg bg-hover" />
          <div className="h-10 w-full animate-pulse rounded-lg bg-hover" />
        </div>
      </aside>
    </div>
  );
}
