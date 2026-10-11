import { LIBRARY_PAGE_SIZE } from "@/hooks/library/use-library-items";

export function LibrarySkeleton() {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: LIBRARY_PAGE_SIZE }).map((_, index) => (
        <div
          // eslint-disable-next-line react/no-array-index-key
          key={index}
          className="overflow-hidden rounded-xl border border-border bg-surface"
        >
          <div className="aspect-[3/4] animate-pulse bg-hover" />
          <div className="space-y-2 border-t border-border px-3 py-2.5">
            <div className="h-3.5 w-2/3 animate-pulse rounded bg-hover" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-hover" />
          </div>
        </div>
      ))}
    </div>
  );
}
