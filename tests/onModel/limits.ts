import { describe, expect, it } from "vitest";
import {
  canStartOnModelGeneration,
  onModelCallsNeeded,
} from "@/services/on-model-generations/limits";
import {
  isRetryableOnModelProviderError,
  OnModelProviderBusyError,
  onModelProviderBusyRetrySeconds,
  onModelProviderRetryDelayMs,
} from "@/lib/ai/image-generation/on-model-retry";
import { onModelQueueRetryDelaySeconds } from "@/services/on-model-generations/queue";

describe("on-model limits", () => {
  it("counts the photos that are still missing", () => {
    expect(
      onModelCallsNeeded({
        output_url: null,
        output_back_url: null,
        output_choice: "front",
      }),
    ).toBe(1);
    expect(
      onModelCallsNeeded({
        output_url: null,
        output_back_url: null,
        output_choice: "front_and_back",
      }),
    ).toBe(2);
    expect(
      onModelCallsNeeded({
        output_url: "https://example.com/front.jpg",
        output_back_url: null,
        output_choice: "front_and_back",
      }),
    ).toBe(1);
  });

  it("holds a second job for the same person and extra calls past the cap", () => {
    expect(
      canStartOnModelGeneration({
        olderActiveCount: 1,
        inFlightCalls: 0,
        callsNeeded: 1,
      }),
    ).toBe(false);
    expect(
      canStartOnModelGeneration({
        olderActiveCount: 0,
        inFlightCalls: 3,
        callsNeeded: 2,
      }),
    ).toBe(false);
    expect(
      canStartOnModelGeneration({
        olderActiveCount: 0,
        inFlightCalls: 2,
        callsNeeded: 2,
      }),
    ).toBe(true);
  });

  it("retries a rate limit and a dropped connection, and fails a rejected prompt once", () => {
    expect(isRetryableOnModelProviderError({ status: 429, name: "RateLimitError" })).toBe(
      true,
    );
    expect(isRetryableOnModelProviderError({ status: 503 })).toBe(true);
    expect(
      isRetryableOnModelProviderError(
        Object.assign(new Error("fetch failed"), { name: "APIConnectionError" }),
      ),
    ).toBe(true);
    expect(isRetryableOnModelProviderError({ status: 400 })).toBe(false);
    expect(
      isRetryableOnModelProviderError({
        status: 400,
        code: "moderation_blocked",
      }),
    ).toBe(false);
    expect(
      isRetryableOnModelProviderError({
        status: 400,
        error: { code: "moderation_blocked" },
      }),
    ).toBe(false);
  });

  it("waits for the provider retry hint, then backs off", () => {
    expect(
      onModelProviderRetryDelayMs(
        { headers: { "retry-after": "12" } },
        1,
      ),
    ).toBe(12_000);
    expect(onModelProviderRetryDelayMs({}, 1)).toBe(2_000);
    expect(onModelProviderRetryDelayMs({}, 2)).toBe(4_000);
    expect(onModelProviderBusyRetrySeconds({ headers: { "retry-after": "2" } }, 1)).toBe(
      15,
    );
  });

  it("asks the queue to wait when the provider is busy", () => {
    expect(onModelQueueRetryDelaySeconds(new OnModelProviderBusyError(30))).toBe(30);
    expect(onModelQueueRetryDelaySeconds(new Error("boom"))).toBeUndefined();
  });
});
