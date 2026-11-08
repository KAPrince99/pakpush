"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useTransition,
} from "react";
import {
  LIBRARY_SEARCH_PARAM,
  LIBRARY_TOOL_PARAM,
} from "@/features/library/constants";
import {
  buildLibraryHref,
  parseLibraryListFilters,
  type LibraryListFilters,
} from "@/features/library/list-filters";
import { APP_ROUTES } from "@/features/auth/constants";

const SEARCH_DEBOUNCE_MS = 300;

export function useLibraryListFilters() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const isLibrary = pathname === APP_ROUTES.library;

  const filters = useMemo(
    () =>
      parseLibraryListFilters({
        tool: searchParams.get(LIBRARY_TOOL_PARAM),
        q: searchParams.get(LIBRARY_SEARCH_PARAM),
      }),
    [searchParams],
  );

  const [searchDraft, setSearchDraft] = useState(filters.q);
  const [syncedSearch, setSyncedSearch] = useState(filters.q);

  if (filters.q !== syncedSearch) {
    setSyncedSearch(filters.q);
    setSearchDraft(filters.q);
  }

  const replaceFilters = useCallback(
    (next: LibraryListFilters) => {
      if (!isLibrary) return;
      startTransition(() => {
        router.replace(buildLibraryHref(next), { scroll: false });
      });
    },
    [isLibrary, router],
  );

  useEffect(() => {
    if (!isLibrary) return;
    if (searchDraft === filters.q) return;

    const timeoutId = window.setTimeout(() => {
      replaceFilters({ ...filters, q: searchDraft.trim() });
    }, SEARCH_DEBOUNCE_MS);

    return () => window.clearTimeout(timeoutId);
  }, [filters, isLibrary, replaceFilters, searchDraft]);

  const changeSearch = useCallback((next: string) => {
    setSearchDraft(next);
  }, []);

  const clearSearch = useCallback(() => {
    setSearchDraft("");
    replaceFilters({ ...filters, q: "" });
  }, [filters, replaceFilters]);

  return {
    filters,
    searchDraft,
    isPending,
    changeSearch,
    clearSearch,
  };
}
