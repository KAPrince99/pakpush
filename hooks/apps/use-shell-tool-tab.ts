"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useTransition } from "react";
import {
  DEFAULT_TOOL_TAB,
  isToolTab,
  TOOL_FILTER_PARAM,
  type ToolTab,
} from "@/features/apps/constants";
import { LIBRARY_SEARCH_PARAM } from "@/features/library/constants";
import { APP_ROUTES } from "@/features/auth/constants";

function buildHref(pathname: string, tab: ToolTab, libraryQuery: string) {
  const params = new URLSearchParams();

  if (tab !== DEFAULT_TOOL_TAB) {
    params.set(TOOL_FILTER_PARAM, tab);
  }

  // Library keeps in-page project search (`q`); Apps has no search.
  if (pathname === APP_ROUTES.library) {
    const trimmed = libraryQuery.trim();
    if (trimmed) {
      params.set(LIBRARY_SEARCH_PARAM, trimmed);
    }
  }

  const serialized = params.toString();
  return serialized ? `${pathname}?${serialized}` : pathname;
}

export function useShellToolTab() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const enabled =
    pathname === APP_ROUTES.apps || pathname === APP_ROUTES.library;

  const tab = useMemo(() => {
    const value = searchParams.get(TOOL_FILTER_PARAM);
    return isToolTab(value) ? value : DEFAULT_TOOL_TAB;
  }, [searchParams]);

  const libraryQuery =
    pathname === APP_ROUTES.library
      ? (searchParams.get(LIBRARY_SEARCH_PARAM) ?? "")
      : "";

  const setTab = useCallback(
    (next: ToolTab) => {
      if (!enabled) return;
      startTransition(() => {
        router.replace(buildHref(pathname, next, libraryQuery), {
          scroll: false,
        });
      });
    },
    [enabled, libraryQuery, pathname, router],
  );

  return { enabled, tab, isPending, setTab };
}
