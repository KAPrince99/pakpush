import {
  DEFAULT_LIBRARY_TOOL_FILTER,
  isLibraryToolFilter,
  LIBRARY_SEARCH_PARAM,
  LIBRARY_TOOL_PARAM,
  libraryToolFilterToProjectTools,
  type LibraryToolFilter,
} from "@/features/library/constants";
import type { LibraryListQueryKeyFilters } from "@/lib/query/keys";
import type { ProjectTool } from "@/schemas/projects/project.schema";

export type LibraryListFilters = {
  tool: LibraryToolFilter;
  q: string;
};

export const DEFAULT_LIBRARY_LIST_FILTERS: LibraryListFilters = {
  tool: DEFAULT_LIBRARY_TOOL_FILTER,
  q: "",
};

export function parseLibraryListFilters(params: {
  tool: string | null;
  q: string | null;
}): LibraryListFilters {
  return {
    tool: isLibraryToolFilter(params.tool)
      ? params.tool
      : DEFAULT_LIBRARY_TOOL_FILTER,
    q: params.q?.trim() ?? "",
  };
}

export function libraryListFiltersToQueryKey(
  filters: LibraryListFilters,
): LibraryListQueryKeyFilters {
  return {
    tool: filters.tool,
    q: filters.q,
  };
}

export function libraryListFiltersToQueryInput(filters: LibraryListFilters): {
  tools: readonly ProjectTool[];
  search?: string;
} {
  return {
    tools: libraryToolFilterToProjectTools(filters.tool),
    search: filters.q || undefined,
  };
}

export function hasActiveLibraryListFilters(filters: LibraryListFilters) {
  return (
    filters.tool !== DEFAULT_LIBRARY_TOOL_FILTER || filters.q.length > 0
  );
}

export function buildLibraryHref(filters: LibraryListFilters) {
  const params = new URLSearchParams();

  if (filters.tool !== DEFAULT_LIBRARY_TOOL_FILTER) {
    params.set(LIBRARY_TOOL_PARAM, filters.tool);
  }

  if (filters.q) {
    params.set(LIBRARY_SEARCH_PARAM, filters.q);
  }

  const query = params.toString();
  return query ? `/library?${query}` : "/library";
}
