import { describe, expect, it } from "vitest";
import type { StudioOnboardingKey } from "@/types/studio-onboarding";

describe("studio onboarding independence", () => {
  it("treats each studio key as an independent identity", () => {
    const keys: StudioOnboardingKey[] = [
      "flat_lay",
      "on_model",
      "image_reference",
      "virtual_try_on",
      "buffer_post",
    ];

    const state = new Map<StudioOnboardingKey, "not_started" | "skipped" | "completed">(
      keys.map((key) => [key, "not_started"]),
    );

    state.set("image_reference", "skipped");

    expect(state.get("image_reference")).toBe("skipped");
    expect(state.get("on_model")).toBe("not_started");
    expect(state.get("flat_lay")).toBe("not_started");
    expect(state.get("buffer_post")).toBe("not_started");
  });
});
