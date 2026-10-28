import { NextResponse, type NextRequest } from "next/server";
import { AppError, logServerError } from "@/lib/errors";
import { getBufferOAuthConfig } from "@/lib/buffer/client";
import {
  buildBufferAuthorizationUrl,
  createOAuthState,
  createPkcePair,
} from "@/lib/buffer/oauth";
import {
  redirectToImageReference,
  redirectToSignIn,
  setBufferOAuthCookies,
} from "@/lib/buffer/redirect";
import { requireCurrentUser } from "@/services/users";

export async function GET(request: NextRequest) {
  try {
    const user = await requireCurrentUser();
    const config = getBufferOAuthConfig();
    const { codeVerifier, codeChallenge } = createPkcePair();
    const state = createOAuthState();
    const authorizationUrl = buildBufferAuthorizationUrl({
      clientId: config.clientId,
      redirectUri: config.redirectUri,
      state,
      codeChallenge,
    });
    const response = NextResponse.redirect(authorizationUrl);

    setBufferOAuthCookies(response, {
      state,
      verifier: codeVerifier,
      userId: user.id,
    });

    return response;
  } catch (error) {
    logServerError(error, "buffer.connect");

    if (error instanceof AppError && error.code === "UNAUTHORIZED") {
      return redirectToSignIn(request);
    }

    return redirectToImageReference(request, "error");
  }
}
