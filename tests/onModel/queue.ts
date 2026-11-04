import { describe, expect, it } from "vitest";
import { AppError } from "@/lib/errors";
import {
  canClaimOnModelGeneration,
  onModelGenerationQueueKey,
  onModelQueueFailureAction,
  onModelQueueMessageSchema,
  shouldUseOnModelQueue,
} from "@/services/on-model-generations/queue";

const generationId = "6d9f5c2e-1b4a-4e7d-9c31-0a6b8e2f4d17";

describe("on-model queue", () => {
  it("dedupes a second publish of the same attempt", () => {
    const generation = {
      id: generationId,
      updated_at: "2026-10-31T18:00:00.000Z",
    };

    expect(onModelGenerationQueueKey(generation)).toBe(
      `${generationId}:2026-10-31T18:00:00.000Z`,
    );
    expect(onModelGenerationQueueKey(generation).length).toBeLessThanOrEqual(256);
  });

  it("accepts a generation id and rejects anything else", () => {
    expect(onModelQueueMessageSchema.parse({ generationId })).toEqual({
      generationId,
    });
    expect(onModelQueueMessageSchema.safeParse({ generationId: "nope" }).success).toBe(
      false,
    );
  });

  it("uses the queue outside local development, and locally only with credentials", () => {
    expect(
      shouldUseOnModelQueue({ nodeEnv: "production", hasCredentials: false }),
    ).toBe(true);
    expect(
      shouldUseOnModelQueue({ nodeEnv: "development", hasCredentials: false }),
    ).toBe(false);
    expect(
      shouldUseOnModelQueue({ nodeEnv: "development", hasCredentials: true }),
    ).toBe(true);
  });

  it("lets a new attempt claim the job and blocks a fresh generating claim", () => {
    const now = Date.parse("2026-10-31T18:05:00.000Z");

    expect(
      canClaimOnModelGeneration({
        stage: "preparing",
        updatedAt: "2026-10-31T18:04:50.000Z",
        now,
      }),
    ).toBe(true);
    expect(
      canClaimOnModelGeneration({
        stage: "generating",
        updatedAt: "2026-10-31T18:04:50.000Z",
        now,
      }),
    ).toBe(false);
    expect(
      canClaimOnModelGeneration({
        stage: "generating",
        updatedAt: "2026-10-31T18:00:00.000Z",
        now,
      }),
    ).toBe(true);
  });

  it("acks a missing job, retries a busy job, and fails only the last unexpected crash", () => {
    expect(
      onModelQueueFailureAction({
        error: AppError.notFound("Generation not found."),
        deliveryCount: 1,
      }),
    ).toBe("acknowledge");
    expect(
      onModelQueueFailureAction({
        error: AppError.conflict("Generation is already running."),
        deliveryCount: 2,
      }),
    ).toBe("retry");
    expect(
      onModelQueueFailureAction({
        error: AppError.conflict("Generation is already running."),
        deliveryCount: 8,
      }),
    ).toBe("acknowledge");
    expect(
      onModelQueueFailureAction({
        error: new Error("boom"),
        deliveryCount: 1,
      }),
    ).toBe("retry");
    expect(
      onModelQueueFailureAction({
        error: new Error("boom"),
        deliveryCount: 8,
      }),
    ).toBe("fail");
  });
});
