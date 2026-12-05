import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const {
  resolveCaptionContext,
  generateProductCaption,
  reserveCreditsForGeneration,
  chargeSuccessfulImageCredit,
  releaseGenerationReservation,
  getUserPlan,
  claimCaptionOperation,
  markCaptionOperationSucceeded,
  markCaptionOperationFailed,
  fingerprintCaptionInput,
} = vi.hoisted(() => ({
  resolveCaptionContext: vi.fn(),
  generateProductCaption: vi.fn(),
  reserveCreditsForGeneration: vi.fn(),
  chargeSuccessfulImageCredit: vi.fn(),
  releaseGenerationReservation: vi.fn(),
  getUserPlan: vi.fn(),
  claimCaptionOperation: vi.fn(),
  markCaptionOperationSucceeded: vi.fn(),
  markCaptionOperationFailed: vi.fn(),
  fingerprintCaptionInput: vi.fn(),
}));

vi.mock("@/services/captions/resolve-caption-context", () => ({
  resolveCaptionContext,
}));

vi.mock("@/lib/ai/caption/generate", () => ({
  generateProductCaption,
}));

vi.mock("@/services/usage", () => ({
  reserveCreditsForGeneration,
  chargeSuccessfulImageCredit,
  releaseGenerationReservation,
  getUserPlan,
}));

vi.mock("@/services/captions/caption-operations.service", () => ({
  claimCaptionOperation,
  markCaptionOperationSucceeded,
  markCaptionOperationFailed,
  fingerprintCaptionInput,
}));

import { generateCaptionForActor } from "@/services/captions/generate-caption.service";
import { AppError } from "@/lib/errors";

const actor = {
  userId: "user-1",
  kind: "user" as const,
  source: "ui" as const,
};

const idempotencyKey = "11111111-1111-4111-8111-111111111111";
const operationId = "22222222-2222-4222-8222-222222222222";

describe("generateCaptionForActor credits", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fingerprintCaptionInput.mockReturnValue("fingerprint-1");
    claimCaptionOperation.mockResolvedValue({
      kind: "run",
      operation: {
        id: operationId,
        user_id: actor.userId,
        idempotency_key: idempotencyKey,
        input_fingerprint: "fingerprint-1",
        status: "pending",
        caption: null,
        error_code: null,
        error_message: null,
        actor_kind: "user",
        actor_source: "ui",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    });
    resolveCaptionContext.mockResolvedValue({
      productImageUrls: ["https://cdn.example.com/out.jpg"],
      studio: "flat_lay",
    });
    generateProductCaption.mockResolvedValue("A clean caption.");
    reserveCreditsForGeneration.mockResolvedValue({
      id: "res-1",
      generationId: operationId,
      tool: "ai_caption",
      amountReserved: 1,
      amountSettled: 0,
      billingPlan: "free",
      availableBalance: 19,
      alreadyReserved: false,
    });
    chargeSuccessfulImageCredit.mockResolvedValue(undefined);
    markCaptionOperationSucceeded.mockResolvedValue(undefined);
    markCaptionOperationFailed.mockResolvedValue(undefined);
    releaseGenerationReservation.mockResolvedValue({
      reservationId: "res-1",
      availableBalance: 20,
      amountReleased: 1,
      alreadyReleased: false,
      status: "released",
    });
    getUserPlan.mockResolvedValue("free");
  });

  it("reserves then settles one AI caption credit on success using operation id", async () => {
    const result = await generateCaptionForActor(
      actor,
      { imageUrls: ["https://cdn.example.com/out.jpg"] },
      idempotencyKey,
    );

    expect(result.caption).toBe("A clean caption.");
    expect(reserveCreditsForGeneration).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: "user-1",
        tool: "ai_caption",
        generationId: operationId,
        amount: 1,
        billingPlan: "free",
      }),
    );
    expect(generateProductCaption).toHaveBeenCalled();
    expect(chargeSuccessfulImageCredit).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: "user-1",
        tool: "ai_caption",
        generationId: operationId,
        imageSlot: "output",
        amount: 1,
      }),
    );
    expect(markCaptionOperationSucceeded).toHaveBeenCalledWith({
      operationId,
      caption: "A clean caption.",
    });
    expect(releaseGenerationReservation).not.toHaveBeenCalled();
  });

  it("replays a succeeded operation without charging again", async () => {
    claimCaptionOperation.mockResolvedValue({
      kind: "replay",
      caption: "Stored caption.",
    });

    const result = await generateCaptionForActor(
      actor,
      { imageUrls: ["https://cdn.example.com/out.jpg"] },
      idempotencyKey,
    );

    expect(result.caption).toBe("Stored caption.");
    expect(resolveCaptionContext).not.toHaveBeenCalled();
    expect(reserveCreditsForGeneration).not.toHaveBeenCalled();
    expect(generateProductCaption).not.toHaveBeenCalled();
    expect(chargeSuccessfulImageCredit).not.toHaveBeenCalled();
  });

  it("releases the reservation when caption generation fails", async () => {
    generateProductCaption.mockRejectedValue(new Error("vision failed"));

    await expect(
      generateCaptionForActor(
        actor,
        { imageUrls: ["https://cdn.example.com/out.jpg"] },
        idempotencyKey,
      ),
    ).rejects.toThrow("vision failed");

    expect(reserveCreditsForGeneration).toHaveBeenCalled();
    expect(chargeSuccessfulImageCredit).not.toHaveBeenCalled();
    expect(markCaptionOperationFailed).toHaveBeenCalledWith(
      expect.objectContaining({
        operationId,
      }),
    );
    expect(releaseGenerationReservation).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: "user-1",
        tool: "ai_caption",
        generationId: operationId,
      }),
    );
  });

  it("does not call OpenAI when credits are insufficient", async () => {
    reserveCreditsForGeneration.mockRejectedValue(
      AppError.validation(
        "Not enough credits. This needs 1 credit, and you have 0.",
      ),
    );

    await expect(
      generateCaptionForActor(
        actor,
        { imageUrls: ["https://cdn.example.com/out.jpg"] },
        idempotencyKey,
      ),
    ).rejects.toThrow(/Not enough credits/);

    expect(generateProductCaption).not.toHaveBeenCalled();
    expect(chargeSuccessfulImageCredit).not.toHaveBeenCalled();
    expect(releaseGenerationReservation).not.toHaveBeenCalled();
    expect(markCaptionOperationFailed).toHaveBeenCalled();
  });
});
