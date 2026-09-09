export const APP_ROUTES = {
  home: "/",
  apps: "/apps",
  studio: "/studio",
  library: "/library",
  applyAi: "/applyai",
  applyAiProfile: "/applyai/profile",
  applyAiApplications: "/applyai/applications",
  applyAiApplicationNew: "/applyai/applications/new",
  models: "/models",
  reference: "/reference",
  campaign: "/campaign",
} as const;

export function applyAiApplicationPath(id: string) {
  return `${APP_ROUTES.applyAiApplications}/${id}`;
}

export const AUTH_ROUTES = {
  signIn: "/sign-in",
  signUp: "/sign-up",
} as const;

export const PUBLIC_ROUTES = [
  APP_ROUTES.home,
  AUTH_ROUTES.signIn,
  AUTH_ROUTES.signUp,
] as const;

export const PROTECTED_ROUTE_PREFIXES = [
  APP_ROUTES.apps,
  APP_ROUTES.studio,
  APP_ROUTES.library,
  APP_ROUTES.applyAi,
  APP_ROUTES.models,
  APP_ROUTES.reference,
  APP_ROUTES.campaign,
] as const;

export function isPublicRoute(pathname: string) {
  return PUBLIC_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );
}

export function isProtectedRoute(pathname: string) {
  return PROTECTED_ROUTE_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix),
  );
}

export function isAuthRoute(pathname: string) {
  return (
    pathname === AUTH_ROUTES.signIn ||
    pathname.startsWith(`${AUTH_ROUTES.signIn}/`) ||
    pathname === AUTH_ROUTES.signUp ||
    pathname.startsWith(`${AUTH_ROUTES.signUp}/`)
  );
}
