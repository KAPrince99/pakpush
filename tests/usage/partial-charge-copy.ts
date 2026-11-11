import { describe, expect, it } from "vitest";
import {
  formatPartialChargeNotice,
  joinGenerationNotices,
} from "@/features/usage/partial-charge-copy";

describe("partial charge copy", () => {
  it("formats a free-plan partial charge notice", () => {
    expect(
      formatPartialChargeNotice({
        tool: "on_model",
        successCount: 1,
        totalCount: 2,
      }),
    ).toBe("Charged 3 credits for 1 of 2 images.");
  });

  it("formats a free-plan flat lay partial charge notice", () => {
    expect(
      formatPartialChargeNotice({
        tool: "flat_lay",
        successCount: 2,
        totalCount: 4,
      }),
    ).toBe("Charged 4 credits for 2 of 4 images.");
  });

  it("omits credits for pro partial success", () => {
    expect(
      formatPartialChargeNotice({
        tool: "on_model",
        successCount: 1,
        totalCount: 2,
        isPro: true,
      }),
    ).toBe("1 of 2 images saved. Failed images are not charged.");
  });

  it("returns null for full success or full failure", () => {
    expect(
      formatPartialChargeNotice({
        tool: "on_model",
        successCount: 2,
        totalCount: 2,
      }),
    ).toBeNull();
    expect(
      formatPartialChargeNotice({
        tool: "on_model",
        successCount: 0,
        totalCount: 2,
      }),
    ).toBeNull();
  });

  it("joins generation notices without empty fragments", () => {
    expect(
      joinGenerationNotices(
        "The back photo could not be generated.",
        "Charged 3 credits for 1 of 2 images.",
      ),
    ).toBe(
      "The back photo could not be generated. Charged 3 credits for 1 of 2 images.",
    );
    expect(joinGenerationNotices(null, undefined, "")).toBeNull();
  });
});
