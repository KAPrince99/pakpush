import { describe, expect, it } from "vitest";
import { bufferChannelLabel } from "@/features/image-reference/lib/buffer-channel-label";

describe("Buffer channel label", () => {
  it("shows Instagram and Twitter by network instead of the username", () => {
    expect(
      bufferChannelLabel({ name: "pak.studios", service: "instagram" }),
    ).toBe("Instagram");
    expect(
      bufferChannelLabel({ name: "pakstudios", service: "twitter" }),
    ).toBe("Twitter (x)");
    expect(bufferChannelLabel({ name: "pakstudios", service: "x" })).toBe(
      "Twitter (x)",
    );
  });

  it("keeps the account name for other networks", () => {
    expect(
      bufferChannelLabel({ name: "Pak Studios", service: "linkedin" }),
    ).toBe("Pak Studios");
  });
});
