import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BUFFER_CHANNELS_URL } from "@/lib/buffer/channels";
import { BUFFER_OAUTH_COOKIES } from "@/lib/buffer/oauth";

const { completeBufferConnection, requireCurrentUser } = vi.hoisted(() => ({
  completeBufferConnection: vi.fn(),
  requireCurrentUser: vi.fn(),
}));

vi.mock("@/services/buffer", () => ({
  completeBufferConnection,
}));

vi.mock("@/services/users", () => ({
  requireCurrentUser,
}));

import { GET } from "@/app/api/buffer/callback/route";

function callbackRequest(
  search: string,
  cookies?: Record<string, string>,
) {
  const request = new NextRequest(
    `https://localhost:3000/api/buffer/callback${search}`,
  );

  if (cookies) {
    for (const [name, value] of Object.entries(cookies)) {
      request.cookies.set(name, value);
    }
  }

  return request;
}

const savedTicket = {
  [BUFFER_OAUTH_COOKIES.state]: "state-1",
  [BUFFER_OAUTH_COOKIES.verifier]: "verifier-1",
  [BUFFER_OAUTH_COOKIES.userId]: "user-1",
};

describe("Buffer callback", () => {
  beforeEach(() => {
    completeBufferConnection.mockReset();
    requireCurrentUser.mockReset();
    requireCurrentUser.mockResolvedValue({ id: "user-1" });
    completeBufferConnection.mockResolvedValue({ id: "connection-1" });
  });

  it("saves the connection and sends the new tab to Buffer's channel page", async () => {
    const response = await GET(
      callbackRequest("?code=ticket&state=state-1", savedTicket),
    );
    const location = response.headers.get("location") ?? "";

    expect(completeBufferConnection).toHaveBeenCalledWith("user-1", {
      code: "ticket",
      codeVerifier: "verifier-1",
    });
    expect(location).toBe(BUFFER_CHANNELS_URL);
    expect(location).not.toContain("image-reference");
    expect(response.cookies.get(BUFFER_OAUTH_COOKIES.state)?.value).toBe("");
    expect(response.cookies.get(BUFFER_OAUTH_COOKIES.verifier)?.value).toBe("");
    expect(response.cookies.get(BUFFER_OAUTH_COOKIES.userId)?.value).toBe("");
  });

  it("keeps a denial on the studio in that same tab", async () => {
    const response = await GET(
      callbackRequest("?error=access_denied&state=state-1", savedTicket),
    );
    const location = response.headers.get("location") ?? "";

    expect(completeBufferConnection).not.toHaveBeenCalled();
    expect(location).toContain("/image-reference");
    expect(location).toContain("buffer=denied");
  });

  it("keeps an expired ticket on the studio", async () => {
    const response = await GET(callbackRequest("?code=ticket&state=state-1"));
    const location = response.headers.get("location") ?? "";

    expect(completeBufferConnection).not.toHaveBeenCalled();
    expect(location).toContain("/image-reference");
    expect(location).toContain("buffer=expired");
  });

  it("keeps a mismatched ticket on the studio", async () => {
    const response = await GET(
      callbackRequest("?code=ticket&state=other-state", savedTicket),
    );
    const location = response.headers.get("location") ?? "";

    expect(completeBufferConnection).not.toHaveBeenCalled();
    expect(location).toContain("/image-reference");
    expect(location).toContain("buffer=mismatch");
  });
});
