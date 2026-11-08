import {
  LIBRARY_SEARCH_PARAM,
  LIBRARY_TOOL_PARAM,
  type LibraryToolFilter,
} from "@/features/library/constants";
import {
  buildLibraryHref,
  parseLibraryListFilters,
  type LibraryListFilters,
} from "@/features/library/list-filters";

type LibraryBrowseUrlListener = (filters: LibraryListFilters) => void;

const listeners = new Set<LibraryBrowseUrlListener>();

/** In-progress search box text (may be ahead of the URL while debouncing). */
let liveSearchDraft: string | null = null;

export function setLiveLibrarySearchDraft(draft: string) {
  liveSearchDraft = draft;
}

export function readLibraryBrowseUrl(): LibraryListFilters {
  const params = new URLSearchParams(window.location.search);
  return parseLibraryListFilters({
    tool: params.get(LIBRARY_TOOL_PARAM),
    q: params.get(LIBRARY_SEARCH_PARAM),
  });
}

export function replaceLibraryBrowseUrl(filters: LibraryListFilters) {
  liveSearchDraft = filters.q;
  window.history.replaceState(
    window.history.state,
    "",
    buildLibraryHref(filters),
  );
  for (const listener of listeners) {
    listener(filters);
  }
}

/** Instant tool tab change without waiting on Library SSR. */
export function replaceLibraryBrowseTool(tool: LibraryToolFilter) {
  const current = readLibraryBrowseUrl();
  const q = (liveSearchDraft ?? current.q).trim();
  replaceLibraryBrowseUrl({ tool, q });
}

export function subscribeLibraryBrowseUrl(listener: LibraryBrowseUrlListener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
