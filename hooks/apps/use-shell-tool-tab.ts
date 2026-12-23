"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useTransition,
} from "react";
import { readPersistedAgentMode } from "@/features/apps/agent-mode-persist";
import {
  AGENT_MODE_PARAM,
  AGENT_MODE_VALUE,
  DEFAULT_TOOL_TAB,
  isToolTab,
  TOOL_FILTER_PARAM,
  type ToolTab,
} from "@/features/apps/constants";
import {
  replaceLibraryBrowseTool,
  subscribeLibraryBrowseUrl,
} from "@/features/library/library-browse-url";
import { APP_ROUTES } from "@/features/auth/constants";
import type { LibraryToolFilter } from "@/features/library/constants";

function buildAppsHref(tab: ToolTab) {
  const params = new URLSearchParams();
  if (tab !== DEFAULT_TOOL_TAB) {
    params.set(TOOL_FILTER_PARAM, tab);
  }
  if (readPersistedAgentMode()) {
    params.set(AGENT_MODE_PARAM, AGENT_MODE_VALUE);
  }
  const query = params.toString();
  return query ? `${APP_ROUTES.apps}?${query}` : APP_ROUTES.apps;
}

function toLibraryTool(tab: ToolTab): LibraryToolFilter {
  return tab;
}

export function useShellToolTab() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const enabled =
    pathname === APP_ROUTES.apps || pathname === APP_ROUTES.library;
  const isLibrary = pathname === APP_ROUTES.library;

  const urlTab = useMemo(() => {
    const value = searchParams.get(TOOL_FILTER_PARAM);
    return isToolTab(value) ? value : DEFAULT_TOOL_TAB;
  }, [searchParams]);

  const [tab, setTabState] = useState(urlTab);

  // Sync from Next URL when route/searchParams change (Apps nav, enter Library).
  useEffect(() => {
    setTabState(urlTab);
  }, [pathname, urlTab]);

  // Library tool tabs use replaceState — keep header in sync with browse URL.
  useEffect(() => {
    if (!isLibrary) return;
    return subscribeLibraryBrowseUrl((filters) => {
      setTabState(filters.tool);
    });
  }, [isLibrary]);

  const setTab = useCallback(
    (next: ToolTab) => {
      if (!enabled) return;

      setTabState(next);

      if (isLibrary) {
        // Avoid router.replace on Library: the page awaits list SSR and would
        // stall the tab until the filtered query finishes.
        replaceLibraryBrowseTool(toLibraryTool(next));
        return;
      }

      startTransition(() => {
        router.replace(buildAppsHref(next), { scroll: false });
      });
    },
    [enabled, isLibrary, router],
  );

  return { enabled, tab, isPending, setTab };
}
