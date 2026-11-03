import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  BUFFER_OAUTH_SCOPES,
  buildBufferAuthorizationUrl,
  createPkcePair,
  safeEqual,
} from "@/lib/buffer/oauth";
import {
  bufferTokenResponseSchema,
  isPublicImageUrl,
  queueBufferPostInputSchema,
} from "@/schemas/buffer/buffer.schema";

describe("Buffer OAuth", () => {
  it("builds an S256 challenge from the verifier", () => {
    const { codeVerifier, codeChallenge } = createPkcePair();
    const expected = createHash("sha256").update(codeVerifier).digest("base64url");

    expect(codeChallenge).toBe(expected);
    expect(codeVerifier).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it("asks Buffer for post, account, and offline access", () => {
    const url = buildBufferAuthorizationUrl({
      clientId: "client-id",
      redirectUri: "http://localhost:3000/api/buffer/callback",
      state: "state-value",
      codeChallenge: "challenge-value",
    });

    expect(url.origin).toBe("https://auth.buffer.com");
    expect(url.pathname).toBe("/auth");
    expect(url.searchParams.get("client_id")).toBe("client-id");
    expect(url.searchParams.get("redirect_uri")).toBe(
      "http://localhost:3000/api/buffer/callback",
    );
    expect(url.searchParams.get("response_type")).toBe("code");
    expect(url.searchParams.get("scope")).toBe(BUFFER_OAUTH_SCOPES.join(" "));
    expect(url.searchParams.get("state")).toBe("state-value");
    expect(url.searchParams.get("code_challenge")).toBe("challenge-value");
    expect(url.searchParams.get("code_challenge_method")).toBe("S256");
    expect(url.searchParams.get("client_secret")).toBeNull();
  });

  it("accepts a token response only when a refresh token is present", () => {
    const tokens = bufferTokenResponseSchema.safeParse({
      access_token: "access",
      refresh_token: "refresh",
      expires_in: "3600",
      token_type: "Bearer",
    });
    const missingRefresh = bufferTokenResponseSchema.safeParse({
      access_token: "access",
      expires_in: 3600,
      token_type: "Bearer",
    });

    expect(tokens.success).toBe(true);
    if (tokens.success) {
      expect(tokens.data.expires_in).toBe(3600);
    }
    expect(missingRefresh.success).toBe(false);
  });

  it("accepts a public image for the queue and rejects a local preview", () => {
    expect(isPublicImageUrl("https://cdn.example.com/look.jpg")).toBe(true);
    expect(isPublicImageUrl("/dummy/front.jpeg")).toBe(false);
    expect(isPublicImageUrl("https://localhost:3000/dummy/front.jpeg")).toBe(
      false,
    );

    const queued = queueBufferPostInputSchema.safeParse({
      caption: "Look 1",
      channelId: "channel-1",
      imageUrls: ["https://cdn.example.com/look.jpg"],
      mode: "queue",
    });
    const local = queueBufferPostInputSchema.safeParse({
      caption: "Look 1",
      channelId: "channel-1",
      imageUrls: ["/dummy/front.jpeg"],
      mode: "queue",
    });

    expect(queued.success).toBe(true);
    expect(local.success).toBe(false);
  });

  it("rejects a schedule time that is already past", () => {
    const past = queueBufferPostInputSchema.safeParse({
      caption: "Look 1",
      channelId: "channel-1",
      imageUrls: ["https://cdn.example.com/look.jpg"],
      mode: "schedule",
      scheduledAt: new Date(Date.now() - 60_000).toISOString(),
    });
    const future = queueBufferPostInputSchema.safeParse({
      caption: "Look 1",
      channelId: "channel-1",
      imageUrls: ["https://cdn.example.com/look.jpg"],
      mode: "schedule",
      scheduledAt: new Date(Date.now() + 60_000).toISOString(),
    });

    expect(past.success).toBe(false);
    if (!past.success) {
      expect(past.error.issues[0]?.message).toBe("Choose a future time.");
    }
    expect(future.success).toBe(true);
  });

  it("compares oauth values without treating different lengths as equal", () => {
    expect(safeEqual("same-value", "same-value")).toBe(true);
    expect(safeEqual("short", "longer-value")).toBe(false);
  });
});
