"use client";

import { useCallback, useEffect, useState } from "react";
import { TOOL_TAB_SWITCH_MS, type ToolTab } from "@/features/apps/constants";

export function useToolTabTransition(initialTab: ToolTab = "all") {
  const [tab, setTab] = useState<ToolTab>(initialTab);
  const [outgoingTab, setOutgoingTab] = useState<ToolTab | null>(null);
  const [hasSwitched, setHasSwitched] = useState(false);

  useEffect(() => {
    if (!outgoingTab) return;
    const timeout = window.setTimeout(
      () => setOutgoingTab(null),
      TOOL_TAB_SWITCH_MS,
    );
    return () => window.clearTimeout(timeout);
  }, [outgoingTab, tab]);

  const selectTab = useCallback(
    (next: ToolTab) => {
      if (next === tab) return;
      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;

      setHasSwitched(true);
      setOutgoingTab(reduceMotion ? null : tab);
      setTab(next);
    },
    [tab],
  );

  return { tab, outgoingTab, hasSwitched, selectTab };
}
