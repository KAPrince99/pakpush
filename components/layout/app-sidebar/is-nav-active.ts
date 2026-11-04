import { APP_ROUTES } from "@/features/auth/constants";

export function isNavActive(pathname: string, href: string) {
  if (href === APP_ROUTES.apps) return pathname === APP_ROUTES.apps;
  return pathname === href || pathname.startsWith(`${href}/`);
}
