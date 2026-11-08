"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  LIBRARY_SEARCH_PARAM,
  LIBRARY_TOOL_PARAM,
} from "@/features/library/constants";
import {
  replaceLibraryBrowseUrl,
  setLiveLibrarySearchDraft,
  subscribeLibraryBrowseUrl,
} from "@/features/library/library-browse-url";
import {
  parseLibraryListFilters,
  type LibraryListFilters,
} from "@/features/library/list-filters";
import { APP_ROUTES } from "@/features/auth/constants";

const SEARCH_DEBOUNCE_MS = 400;

export function useLibraryListFilters(
  seedFilters?: LibraryListFilters,
) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isLibrary = pathname === APP_ROUTES.library;
  const searchParamsKey = searchParams.toString();

  const urlFilters = useMemo(
    () =>
      parseLibraryListFilters({
        tool: searchParams.get(LIBRARY_TOOL_PARAM),
        q: searchParams.get(LIBRARY_SEARCH_PARAM),
      }),
    [searchParams],
  );

  // Prefer SSR-provided filters on the first paint so the list seed matches
  // before useSearchParams hydrates.
  const [tool, setTool] = useState(seedFilters?.tool ?? urlFilters.tool);
  const [searchDraft, setSearchDraft] = useState(seedFilters?.q ?? urlFilters.q);
  const [committedQ, setCommittedQ] = useState(seedFilters?.q ?? urlFilters.q);

  // Next soft-nav into Library (sidebar, shared links). Tab/search typing use
  // replaceState and notify via subscribeLibraryBrowseUrl instead.
  useEffect(() => {
    if (!isLibrary) return;
    const next = parseLibraryListFilters({
      tool: searchParams.get(LIBRARY_TOOL_PARAM),
      q: searchParams.get(LIBRARY_SEARCH_PARAM),
    });
    setTool(next.tool);
    setSearchDraft(next.q);
    setCommittedQ(next.q);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- searchParamsKey tracks Next updates
  }, [isLibrary, searchParamsKey]);

  useEffect(() => {
    if (!isLibrary) return;
    return subscribeLibraryBrowseUrl((next) => {
      setTool(next.tool);
      setSearchDraft(next.q);
      setCommittedQ(next.q);
    });
  }, [isLibrary]);

  const filters = useMemo(
    (): LibraryListFilters => ({
      tool,
      q: committedQ,
    }),
    [committedQ, tool],
  );

  useEffect(() => {
    if (!isLibrary) return;

    const nextQ = searchDraft.trim();
    if (nextQ === committedQ) return;

    const timeoutId = window.setTimeout(() => {
      setCommittedQ(nextQ);
      replaceLibraryBrowseUrl({ tool, q: nextQ });
    }, SEARCH_DEBOUNCE_MS);

    return () => window.clearTimeout(timeoutId);
  }, [committedQ, isLibrary, searchDraft, tool]);

  const changeSearch = useCallback((next: string) => {
    setLiveLibrarySearchDraft(next);
    setSearchDraft(next);
  }, []);

  const clearSearch = useCallback(() => {
    setLiveLibrarySearchDraft("");
    setSearchDraft("");
    setCommittedQ("");
    replaceLibraryBrowseUrl({ tool, q: "" });
  }, [tool]);

  return {
    filters,
    searchDraft,
    isPending: false,
    changeSearch,
    clearSearch,
  };
}
