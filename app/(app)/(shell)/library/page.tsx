import { Suspense } from "react";
import { LibrarySkeleton } from "@/features/library/components/library-skeleton";
import { LibraryView } from "@/features/library/components/library-view";

function LibraryPageFallback() {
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

export default function LibraryPage() {
  return (
    <Suspense fallback={<LibraryPageFallback />}>
      <LibraryView />
    </Suspense>
  );
}
