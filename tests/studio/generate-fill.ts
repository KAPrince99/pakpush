import { describe, expect, it } from "vitest";
import { studioGenerateFillWidth } from "@/features/studio-shell/generate-fill";

describe("studio generate fill", () => {
  it("stays short of full during every stage, including a long wait", () => {
    const elapsed = 10 * 60_000;

    expect(studioGenerateFillWidth("preparing", elapsed, 45_000)).toBeLessThan(0.2);
    expect(studioGenerateFillWidth("generating", elapsed, 45_000)).toBeLessThan(0.83);
    expect(studioGenerateFillWidth("saving", elapsed, 45_000)).toBeLessThan(0.95);
    expect(studioGenerateFillWidth("saving", elapsed, 90_000)).toBeGreaterThan(
      studioGenerateFillWidth("generating", elapsed, 90_000),
    );
  });

  it("starts a new job near the beginning of the bar", () => {
    expect(studioGenerateFillWidth("preparing", 0, 45_000)).toBeLessThan(0.1);
  });
});
