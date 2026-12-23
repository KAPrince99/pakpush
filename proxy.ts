import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import {
  APP_ROUTES,
  AUTH_ROUTES,
} from "@/features/auth/constants";

const isProtectedRoute = createRouteMatcher([
  "/apps(.*)",
  "/studio(.*)",
  "/library(.*)",
  "/drafts(.*)",
  "/media-posts(.*)",
  "/brand(.*)",
  "/catalog(.*)",
  "/uploads(.*)",
  "/usage(.*)",
  "/applyai(.*)",
  "/models(.*)",
  "/reference(.*)",
  "/campaign(.*)",
  "/image-reference(.*)",
  "/on-model(.*)",
  "/flat-lay(.*)",
  "/outfit(.*)",
]);
const isAuthRoute = createRouteMatcher(["/sign-in(.*)", "/sign-up(.*)"]);

export default clerkMiddleware(
  async (auth, request) => {
    const { pathname } = request.nextUrl;

    if (pathname.startsWith("/__clerk")) {
      return;
    }

    const { userId } = await auth();

    if (userId && (pathname === APP_ROUTES.home || isAuthRoute(request))) {
      return NextResponse.redirect(new URL(APP_ROUTES.apps, request.url));
    }

    if (isProtectedRoute(request)) {
      await auth.protect({
        unauthenticatedUrl: new URL(AUTH_ROUTES.signIn, request.url).toString(),
      });
    }
  },
  {
    frontendApiProxy: {
      enabled: (url) => url.hostname.endsWith(".vercel.app"),
    },
  },
);

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
    "/__clerk/(.*)",
  ],
};
