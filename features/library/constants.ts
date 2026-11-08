import {
  DEFAULT_TOOL_TAB,
  isToolTab,
  TOOL_FILTER_PARAM,
  type ToolTab,
} from "@/features/apps/constants";
import { PROJECT_TOOLS, type ProjectTool } from "@/schemas/projects/project.schema";

export const LIBRARY_PAGE_SIZE = 12;

export const LIBRARY_ITEM_KINDS = [
  "try-on",
  "model",
  "reference",
  "campaign",
  "image-reference",
  "on-model",
  "flat-lay",
] as const;

export const LIBRARY_TOOL_PARAM = TOOL_FILTER_PARAM;
export const LIBRARY_SEARCH_PARAM = "q";

export type LibraryToolFilter = ToolTab;

export const DEFAULT_LIBRARY_TOOL_FILTER: LibraryToolFilter = DEFAULT_TOOL_TAB;

const TOOL_FILTER_TO_PROJECT_TOOLS: Record<
  Exclude<LibraryToolFilter, "all">,
  readonly ProjectTool[]
> = {
  "flat-lay": ["flat_lay"],
  "on-model": ["on_model"],
  "image-reference": ["image_reference"],
};

export function libraryToolFilterToProjectTools(
  tool: LibraryToolFilter,
): readonly ProjectTool[] {
  if (tool === "all") {
    return PROJECT_TOOLS;
  }

  return TOOL_FILTER_TO_PROJECT_TOOLS[tool];
}

export function isLibraryToolFilter(
  value: string | null,
): value is LibraryToolFilter {
  return isToolTab(value);
}
