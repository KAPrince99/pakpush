import { describe, expect, it } from "vitest";
import { resolveStudioGenerationNote } from "@/features/studio-shell/generation-options";

describe("resolveStudioGenerationNote", () => {
  it("prefers a non-empty change prompt over the setup note", () => {
    expect(
      resolveStudioGenerationNote("  softer shadows  ", "keep collar crisp"),
    ).toBe("softer shadows");
  });

  it("falls back to the setup note when refine text is empty", () => {
    expect(resolveStudioGenerationNote("   ", "keep collar crisp")).toBe(
      "keep collar crisp",
    );
    expect(resolveStudioGenerationNote("", "keep collar crisp")).toBe(
      "keep collar crisp",
    );
  });

  it("returns an empty string when both are blank", () => {
    expect(resolveStudioGenerationNote("  ", "")).toBe("");
  });
});
