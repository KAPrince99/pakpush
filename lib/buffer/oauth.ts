import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

export const BUFFER_AUTHORIZATION_URL = "https://auth.buffer.com/auth";
export const BUFFER_TOKEN_URL = "https://auth.buffer.com/token";
export const BUFFER_API_URL = "https://api.buffer.com";

export const BUFFER_OAUTH_SCOPES = [
  "posts:write",
  "account:read",
  "offline_access",
] as const;

export const BUFFER_OAUTH_COOKIES = {
  state: "buffer_oauth_state",
  verifier: "buffer_oauth_verifier",
  userId: "buffer_oauth_user",
} as const;

const OAUTH_COOKIE_MAX_AGE_SECONDS = 10 * 60;

export function createPkcePair() {
  const codeVerifier = randomBytes(32).toString("base64url");
  const codeChallenge = createHash("sha256")
    .update(codeVerifier)
    .digest("base64url");

  return { codeVerifier, codeChallenge };
}

export function createOAuthState() {
  return randomBytes(32).toString("base64url");
}

export function oauthCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/api/buffer",
    maxAge: OAUTH_COOKIE_MAX_AGE_SECONDS,
  };
}

export function safeEqual(left: string, right: string) {
  const leftBytes = Buffer.from(left);
  const rightBytes = Buffer.from(right);

  if (leftBytes.length !== rightBytes.length) {
    return false;
  }

  return timingSafeEqual(leftBytes, rightBytes);
}

export function buildBufferAuthorizationUrl(input: {
  clientId: string;
  redirectUri: string;
  state: string;
  codeChallenge: string;
}) {
  const url = new URL(BUFFER_AUTHORIZATION_URL);

  url.searchParams.set("client_id", input.clientId);
  url.searchParams.set("redirect_uri", input.redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", BUFFER_OAUTH_SCOPES.join(" "));
  url.searchParams.set("state", input.state);
  url.searchParams.set("code_challenge", input.codeChallenge);
  url.searchParams.set("code_challenge_method", "S256");
  url.searchParams.set("prompt", "consent");

  return url;
}
