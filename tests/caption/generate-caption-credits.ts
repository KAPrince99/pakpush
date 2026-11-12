import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const {
  resolveCaptionContext,
  generateProductCaption,
  reserveCreditsForGeneration,
  chargeSuccessfulImageCredit,
  releaseGenerationReservation,
  getUserPlan,
} = vi.hoisted(() => ({
  resolveCaptionContext: vi.fn(),
  generateProductCaption: vi.fn(),
  reserveCreditsForGeneration: vi.fn(),
  chargeSuccessfulImageCredit: vi.fn(),
  releaseGenerationReservation: vi.fn(),
  getUserPlan: vi.fn(),
}));

vi.mock("@/lib/ai/caption/resolve-caption-context", () => ({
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

import { generateCaptionForUser } from "@/services/captions/generate-caption.service";
import { AppError } from "@/lib/errors";

describe("generateCaptionForUser credits", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resolveCaptionContext.mockResolvedValue({
      productImageUrls: ["https://cdn.example.com/out.jpg"],
      studio: "flat_lay",
    });
    generateProductCaption.mockResolvedValue("A clean caption.");
    reserveCreditsForGeneration.mockResolvedValue({
      id: "res-1",
      generationId: "charge-1",
      tool: "ai_caption",
      amountReserved: 1,
      amountSettled: 0,
      billingPlan: "free",
      availableBalance: 19,
      alreadyReserved: false,
    });
    chargeSuccessfulImageCredit.mockResolvedValue(undefined);
    releaseGenerationReservation.mockResolvedValue({
      reservationId: "res-1",
      availableBalance: 20,
      amountReleased: 1,
      alreadyReleased: false,
      status: "released",
    });
    getUserPlan.mockResolvedValue("free");
  });

  it("reserves then settles one AI caption credit on success", async () => {
    const result = await generateCaptionForUser("user-1", {
      imageUrls: ["https://cdn.example.com/out.jpg"],
    });

    expect(result.caption).toBe("A clean caption.");
    expect(reserveCreditsForGeneration).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: "user-1",
        tool: "ai_caption",
        amount: 1,
        billingPlan: "free",
      }),
    );
    expect(generateProductCaption).toHaveBeenCalled();
    expect(chargeSuccessfulImageCredit).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: "user-1",
        tool: "ai_caption",
        imageSlot: "output",
        amount: 1,
      }),
    );
    expect(releaseGenerationReservation).not.toHaveBeenCalled();
  });

  it("releases the reservation when caption generation fails", async () => {
    generateProductCaption.mockRejectedValue(new Error("vision failed"));

    await expect(
      generateCaptionForUser("user-1", {
        imageUrls: ["https://cdn.example.com/out.jpg"],
      }),
    ).rejects.toThrow("vision failed");

    expect(reserveCreditsForGeneration).toHaveBeenCalled();
    expect(chargeSuccessfulImageCredit).not.toHaveBeenCalled();
    expect(releaseGenerationReservation).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: "user-1",
        tool: "ai_caption",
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
      generateCaptionForUser("user-1", {
        imageUrls: ["https://cdn.example.com/out.jpg"],
      }),
    ).rejects.toThrow(/Not enough credits/);

    expect(generateProductCaption).not.toHaveBeenCalled();
    expect(chargeSuccessfulImageCredit).not.toHaveBeenCalled();
    expect(releaseGenerationReservation).not.toHaveBeenCalled();
  });
});
