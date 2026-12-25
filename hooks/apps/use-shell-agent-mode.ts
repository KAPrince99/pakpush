"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useTransition } from "react";
import {
  hydratePersistedAgentModeFromUrl,
  isAgentModeUrlHydrationSuppressed,
  writePersistedAgentMode,
} from "@/features/apps/agent-mode-persist";
import { usePersistedAgentMode } from "@/features/apps/components/agent-mode-provider";
import {
  AGENT_MODE_PARAM,
  AGENT_MODE_VALUE,
  DEFAULT_TOOL_TAB,
  isToolTab,
  TOOL_FILTER_PARAM,
} from "@/features/apps/constants";
import {
  APP_ROUTES,
  isProtectedRoute,
  isStudioRoute,
} from "@/features/auth/constants";

function buildAppsHref(toolParam: string | null, agentMode: boolean) {
  const params = new URLSearchParams();
  if (isToolTab(toolParam) && toolParam !== DEFAULT_TOOL_TAB) {
    params.set(TOOL_FILTER_PARAM, toolParam);
  }
  if (agentMode) {
    params.set(AGENT_MODE_PARAM, AGENT_MODE_VALUE);
  }
  const query = params.toString();
  return query ? `${APP_ROUTES.apps}?${query}` : APP_ROUTES.apps;
}

export function useShellAgentMode() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const persistedAgentMode = usePersistedAgentMode();
  const [isPending, startTransition] = useTransition();

  const signedIn = isProtectedRoute(pathname);
  const enabled = signedIn && !isStudioRoute(pathname);
  const urlAgentMode = searchParams.get(AGENT_MODE_PARAM) === AGENT_MODE_VALUE;
  const urlMayEnable = urlAgentMode && !isAgentModeUrlHydrationSuppressed();
  const agentMode = signedIn && (persistedAgentMode || urlMayEnable);

  useEffect(() => {
    if (enabled && urlAgentMode && !persistedAgentMode) {
      hydratePersistedAgentModeFromUrl();
    }
  }, [enabled, persistedAgentMode, urlAgentMode]);

  const setAgentMode = useCallback(
    (next: boolean) => {
      if (!enabled) {
        return;
      }

      writePersistedAgentMode(next);

      if (pathname !== APP_ROUTES.apps) {
        return;
      }

      startTransition(() => {
        router.replace(
          buildAppsHref(searchParams.get(TOOL_FILTER_PARAM), next),
          { scroll: false },
        );
      });
    },
    [enabled, pathname, router, searchParams, startTransition],
  );

  return { enabled, agentMode, isPending, setAgentMode };
}
