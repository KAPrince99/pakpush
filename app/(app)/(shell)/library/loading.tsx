import { LibrarySkeleton } from "@/features/library/components/library-skeleton";

export default function LibraryLoading() {
  return (
    <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-y-contain">
      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold tracking-tight">Library</h1>
          <p className="mt-1 text-sm text-muted">
            Your completed try-ons, portraits, and image references.
          </p>
        </div>
        <LibrarySkeleton />
      </div>
    </div>
  );
}
