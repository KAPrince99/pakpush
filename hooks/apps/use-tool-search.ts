"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState, useTransition } from "react";
import { TOOL_SEARCH_PARAM } from "@/features/apps/constants";
import { APP_ROUTES } from "@/features/auth/constants";

function appsHref(query: string) {
  const trimmed = query.trim();
  return trimmed
    ? `${APP_ROUTES.apps}?${TOOL_SEARCH_PARAM}=${encodeURIComponent(trimmed)}`
    : APP_ROUTES.apps;
}

export function useToolSearch() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const isApps = pathname === APP_ROUTES.apps;
  const urlQuery = isApps ? (searchParams.get(TOOL_SEARCH_PARAM) ?? "") : "";

  const [query, setQuery] = useState(urlQuery);
  const [syncedUrlQuery, setSyncedUrlQuery] = useState(urlQuery);

  if (urlQuery !== syncedUrlQuery) {
    setSyncedUrlQuery(urlQuery);
    setQuery(urlQuery);
  }

  const changeQuery = useCallback(
    (next: string) => {
      setQuery(next);
      if (!isApps) return;
      startTransition(() => {
        router.replace(appsHref(next), { scroll: false });
      });
    },
    [isApps, router],
  );

  const clearQuery = useCallback(() => changeQuery(""), [changeQuery]);

  const submitQuery = useCallback(() => {
    if (isApps) return;
    startTransition(() => {
      router.push(appsHref(query));
    });
  }, [isApps, query, router]);

  return { query, isPending, changeQuery, clearQuery, submitQuery };
}
