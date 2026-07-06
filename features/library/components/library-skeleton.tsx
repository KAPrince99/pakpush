import { LIBRARY_PAGE_SIZE } from "@/hooks/generations/use-library-generations";

export function LibrarySkeleton() {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: LIBRARY_PAGE_SIZE }).map((_, index) => (
        <div
          // eslint-disable-next-line react/no-array-index-key
          key={index}
          className="overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950"
        >
          <div className="aspect-[3/4] animate-pulse bg-zinc-100 dark:bg-zinc-900" />
          <div className="space-y-2 border-t border-zinc-200 px-3 py-2.5 dark:border-zinc-800">
            <div className="h-3.5 w-2/3 animate-pulse rounded bg-zinc-100 dark:bg-zinc-900" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-zinc-100 dark:bg-zinc-900" />
          </div>
        </div>
      ))}
    </div>
  );
}
