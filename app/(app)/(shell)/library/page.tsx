import { Suspense } from "react";
import { LIBRARY_PAGE_SIZE } from "@/features/library/constants";
import { LibrarySkeleton } from "@/features/library/components/library-skeleton";
import { LibraryView } from "@/features/library/components/library-view";
import {
  libraryListFiltersToQueryInput,
  parseLibraryListFilters,
  type LibraryListFilters,
} from "@/features/library/list-filters";
import type { LibraryItemsPage } from "@/features/library/types";
import { listLibraryItemsQuery } from "@/server/queries/library/list-library-items";

/** Keep Library in the tab until a generation or Library write refreshes it. */
export const unstable_dynamicStaleTime = 31536000;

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

function firstSearchParam(
  value: string | string[] | undefined,
): string | null {
  if (typeof value === "string") {
    return value;
  }
  if (Array.isArray(value) && typeof value[0] === "string") {
    return value[0];
  }
  return null;
}

async function loadInitialLibraryPage(filters: LibraryListFilters) {
  const queryInput = libraryListFiltersToQueryInput(filters);

  try {
    return await listLibraryItemsQuery({
      limit: LIBRARY_PAGE_SIZE,
      offset: 0,
      tools: [...queryInput.tools],
      search: queryInput.search,
    });
  } catch {
    return undefined;
  }
}

export default async function LibraryPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const initialFilters = parseLibraryListFilters({
    tool: firstSearchParam(params.tool),
    q: firstSearchParam(params.q),
  });
  const initialPage: LibraryItemsPage | undefined =
    await loadInitialLibraryPage(initialFilters);

  return (
    <Suspense fallback={<LibraryPageFallback />}>
      <LibraryView
        initialPage={initialPage}
        initialFilters={initialFilters}
      />
    </Suspense>
  );
}
