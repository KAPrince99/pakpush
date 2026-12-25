export const APP_ROUTES = {
  home: "/",
  apps: "/apps",
  studio: "/studio",
  library: "/library",
  drafts: "/drafts",
  mediaPosts: "/media-posts",
  brand: "/brand",
  catalog: "/catalog",
  uploads: "/uploads",
  usage: "/usage",
  applyAi: "/applyai",
  applyAiCvs: "/applyai/cvs",
  applyAiProfile: "/applyai/profile",
  models: "/models",
  reference: "/reference",
  campaign: "/campaign",
  imageReference: "/image-reference",
  onModel: "/on-model",
  flatLay: "/flat-lay",
} as const;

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
  APP_ROUTES.drafts,
  APP_ROUTES.mediaPosts,
  APP_ROUTES.brand,
  APP_ROUTES.catalog,
  APP_ROUTES.uploads,
  APP_ROUTES.usage,
  APP_ROUTES.applyAi,
  APP_ROUTES.models,
  APP_ROUTES.reference,
  APP_ROUTES.campaign,
  APP_ROUTES.imageReference,
  APP_ROUTES.onModel,
  APP_ROUTES.flatLay,
  "/outfit",
] as const;

export function isPublicRoute(pathname: string) {
  return PUBLIC_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );
}

export function isProtectedRoute(pathname: string) {
  return PROTECTED_ROUTE_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

const STUDIO_ROUTE_PREFIXES = [
  APP_ROUTES.studio,
  APP_ROUTES.models,
  APP_ROUTES.reference,
  APP_ROUTES.campaign,
  APP_ROUTES.imageReference,
  APP_ROUTES.onModel,
  APP_ROUTES.flatLay,
  "/outfit",
] as const;

export function isStudioRoute(pathname: string) {
  return STUDIO_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function applyAiCvPath(id: string) {
  return `${APP_ROUTES.applyAiCvs}/${id}` as const;
}

export function isAuthRoute(pathname: string) {
  return (
    pathname === AUTH_ROUTES.signIn ||
    pathname.startsWith(`${AUTH_ROUTES.signIn}/`) ||
    pathname === AUTH_ROUTES.signUp ||
    pathname.startsWith(`${AUTH_ROUTES.signUp}/`)
  );
}
