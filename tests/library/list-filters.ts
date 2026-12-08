import { describe, expect, it } from "vitest";
import {
  buildLibraryHref,
  hasActiveLibraryListFilters,
  libraryListFiltersToQueryInput,
  parseLibraryListFilters,
} from "@/features/library/list-filters";

describe("library list filters", () => {
  it("parses URL params with defaults", () => {
    expect(parseLibraryListFilters({ tool: null, q: null })).toEqual({
      tool: "all",
      q: "",
    });

    expect(
      parseLibraryListFilters({
        tool: "on-model",
        q: "  denim  ",
      }),
    ).toEqual({
      tool: "on-model",
      q: "denim",
    });
  });

  it("maps filters into list query input", () => {
    expect(
      libraryListFiltersToQueryInput({
        tool: "flat-lay",
        q: "lookbook",
      }),
    ).toEqual({
      tools: ["flat_lay"],
      search: "lookbook",
    });

    expect(
      libraryListFiltersToQueryInput({
        tool: "all",
        q: "",
      }).tools,
    ).toEqual(["image_reference", "on_model", "flat_lay", "virtual_try_on"]);
  });

  it("builds shareable library hrefs", () => {
    expect(buildLibraryHref({ tool: "all", q: "" })).toBe("/library");

    expect(
      buildLibraryHref({
        tool: "image-reference",
        q: "summer",
      }),
    ).toBe("/library?tool=image-reference&q=summer");
  });

  it("detects active browse filters", () => {
    expect(hasActiveLibraryListFilters({ tool: "all", q: "" })).toBe(false);

    expect(hasActiveLibraryListFilters({ tool: "flat-lay", q: "" })).toBe(true);
  });
});
