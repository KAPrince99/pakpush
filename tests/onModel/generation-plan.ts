import { describe, expect, it } from "vitest";
import {
  isOnModelGenerationReady,
  planOnModelViews,
} from "@/services/on-model-generations/generation-plan";

const empty = {
  output_url: null,
  output_back_url: null,
  output_choice: "front" as const,
};

describe("on-model generation plan", () => {
  it("generates only the front photo when that is the choice", () => {
    expect(planOnModelViews(empty)).toEqual({
      generateFront: true,
      generateBack: false,
    });
    expect(isOnModelGenerationReady(empty)).toBe(false);
    expect(
      isOnModelGenerationReady({
        ...empty,
        output_url: "https://example.com/front.jpg",
      }),
    ).toBe(true);
  });

  it("generates the back only when the front photo is already saved", () => {
    const generation = {
      output_url: "https://example.com/front.jpg",
      output_back_url: null,
      output_choice: "front_and_back" as const,
    };

    expect(planOnModelViews(generation)).toEqual({
      generateFront: false,
      generateBack: true,
    });
    expect(isOnModelGenerationReady(generation)).toBe(false);
  });

  it("waits for both photos before a front and back job is ready", () => {
    const generation = {
      output_url: "https://example.com/front.jpg",
      output_back_url: "https://example.com/back.jpg",
      output_choice: "front_and_back" as const,
    };

    expect(planOnModelViews(generation)).toEqual({
      generateFront: false,
      generateBack: false,
    });
    expect(isOnModelGenerationReady(generation)).toBe(true);
  });
});