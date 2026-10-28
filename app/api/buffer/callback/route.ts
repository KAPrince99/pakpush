import type { NextRequest } from "next/server";
import { AppError, logServerError } from "@/lib/errors";
import { BUFFER_OAUTH_COOKIES } from "@/lib/buffer/oauth";
import {
  redirectToBufferChannels,
  redirectToImageReference,
  redirectToSignIn,
} from "@/lib/buffer/redirect";
import { classifyBufferReturnTicket } from "@/lib/buffer/return-ticket";
import { completeBufferConnection } from "@/services/buffer";
import { requireCurrentUser } from "@/services/users";

export async function GET(request: NextRequest) {
  try {
    const user = await requireCurrentUser();
    const state = request.nextUrl.searchParams.get("state") ?? "";
    const storedState = request.cookies.get(BUFFER_OAUTH_COOKIES.state)?.value;
    const codeVerifier = request.cookies.get(BUFFER_OAUTH_COOKIES.verifier)?.value;
    const storedUserId = request.cookies.get(BUFFER_OAUTH_COOKIES.userId)?.value;
    const ticket = classifyBufferReturnTicket({
      state,
      storedState,
      codeVerifier,
      storedUserId,
      currentUserId: user.id,
    });

    if (ticket !== "ok") {
      return redirectToImageReference(request, ticket);
    }

    if (!codeVerifier) {
      return redirectToImageReference(request, "expired");
    }

    const oauthError = request.nextUrl.searchParams.get("error");

    if (oauthError === "access_denied") {
      return redirectToImageReference(request, "denied");
    }

    if (oauthError) {
      logServerError({ error: oauthError }, "buffer.callback");
      return redirectToImageReference(request, "error");
    }

    const code = request.nextUrl.searchParams.get("code");

    if (!code) {
      return redirectToImageReference(request, "error");
    }

    await completeBufferConnection(user.id, { code, codeVerifier });
    return redirectToBufferChannels();
  } catch (error) {
    logServerError(error, "buffer.callback");

    if (error instanceof AppError && error.code === "UNAUTHORIZED") {
      return redirectToSignIn(request);
    }

    return redirectToImageReference(request, "error");
  }
}
