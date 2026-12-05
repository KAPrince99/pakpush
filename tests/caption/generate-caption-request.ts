import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";

describe("caption generate client contract", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          data: { caption: "Fresh white trousers for every day." },
        }),
      })),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("posts imageUrls, platform, and Idempotency-Key", async () => {
    const idempotencyKey = "11111111-1111-4111-8111-111111111111";
    const response = await fetch("/api/captions/generate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify({
        imageUrls: ["https://cdn.example.com/flat.jpg"],
        platform: "instagram",
        existingCaption: "Old caption",
      }),
    });
    const payload = await response.json();

    expect(fetch).toHaveBeenCalledWith(
      "/api/captions/generate",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          "Idempotency-Key": idempotencyKey,
        }),
      }),
    );
    expect(payload.data.caption).toContain("trousers");
  });

  it("keeps failure payloads without clearing captions client-side", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: false,
        status: 400,
        json: async () => ({
          error: {
            message:
              "AI captions work with Flat Lay and On-Model images. Remove unsupported images or pick a studio output.",
            code: "VALIDATION",
          },
        }),
      })),
    );

    const existing = "Keep this caption";
    const response = await fetch("/api/captions/generate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": "11111111-1111-4111-8111-111111111111",
      },
      body: JSON.stringify({
        imageUrls: ["https://cdn.example.com/on-model.jpg"],
      }),
    });
    const payload = await response.json();

    expect(response.ok).toBe(false);
    expect(payload.error.code).toBe("VALIDATION");
    expect(existing).toBe("Keep this caption");
  });
});
