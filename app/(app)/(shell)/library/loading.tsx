import { LibrarySkeleton } from "@/features/library/components/library-skeleton";

export default function LibraryLoading() {
  return (
    <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-y-contain bg-white">
      <div className="mx-auto w-full max-w-6xl px-4 pb-8 pt-0 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold tracking-tight">Library</h1>
        </div>
        <LibrarySkeleton />
      </div>
    </div>
  );
}
