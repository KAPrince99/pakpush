import { LibrarySkeleton } from "@/features/library/components/library-skeleton";

export default function LibraryLoading() {
  return (
    <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
      <div className="mb-6">
        <div className="h-8 w-28 animate-pulse rounded bg-hover" />
        <div className="mt-2 h-4 w-72 animate-pulse rounded bg-hover" />
      </div>
      <LibrarySkeleton />
    </div>
  );
}
