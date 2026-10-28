import { NextResponse, type NextRequest } from "next/server";
import { APP_ROUTES, AUTH_ROUTES } from "@/features/auth/constants";
import { BUFFER_CHANNELS_URL } from "@/lib/buffer/channels";
import {
  BUFFER_OAUTH_COOKIES,
  oauthCookieOptions,
} from "@/lib/buffer/oauth";

export type BufferConnectResult =
  | "connected"
  | "denied"
  | "error"
  | "expired"
  | "mismatch";

export function setBufferOAuthCookies(
  response: NextResponse,
  values: { state: string; verifier: string; userId: string },
) {
  const options = oauthCookieOptions();

  response.cookies.set(BUFFER_OAUTH_COOKIES.state, values.state, options);
  response.cookies.set(BUFFER_OAUTH_COOKIES.verifier, values.verifier, options);
  response.cookies.set(BUFFER_OAUTH_COOKIES.userId, values.userId, options);
}

export function clearBufferOAuthCookies(response: NextResponse) {
  const options = { ...oauthCookieOptions(), maxAge: 0 };

  response.cookies.set(BUFFER_OAUTH_COOKIES.state, "", options);
  response.cookies.set(BUFFER_OAUTH_COOKIES.verifier, "", options);
  response.cookies.set(BUFFER_OAUTH_COOKIES.userId, "", options);
}

export function redirectToImageReference(
  request: NextRequest,
  result: BufferConnectResult,
) {
  const url = new URL(APP_ROUTES.imageReference, request.url);
  url.searchParams.set("buffer", result);
  const response = NextResponse.redirect(url);
  clearBufferOAuthCookies(response);
  return response;
}

export function redirectToBufferChannels() {
  const response = NextResponse.redirect(BUFFER_CHANNELS_URL);
  clearBufferOAuthCookies(response);
  return response;
}

export function redirectToSignIn(request: NextRequest) {
  return NextResponse.redirect(new URL(AUTH_ROUTES.signIn, request.url));
}
