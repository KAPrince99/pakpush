"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import {
  arrivalClass,
  buildArrivalSteps,
  homeArrivalPlayedOnClient,
  homeArrivalPlayedOnServer,
  markHomeArrivalPlayed,
  subscribeHomeArrival,
} from "@/features/apps/arrival";
import { ToolResults } from "@/features/apps/components/tool-results";
import {
  DEFAULT_TOOL_TAB,
  isToolTab,
  TOOL_FILTER_PARAM,
} from "@/features/apps/constants";
import { filterShowcaseSections } from "@/features/apps/filter-tools";
import { APP_SHOWCASE_SECTIONS } from "@/features/apps/showcase";

export function AppsPage() {
  const searchParams = useSearchParams();
  const toolParam = searchParams.get(TOOL_FILTER_PARAM);
  const tab = isToolTab(toolParam) ? toolParam : DEFAULT_TOOL_TAB;
  const [arrivalSteps] = useState(() =>
    buildArrivalSteps(filterShowcaseSections(APP_SHOWCASE_SECTIONS, tab)),
  );
  const arrivalAlreadyPlayed = useSyncExternalStore(
    subscribeHomeArrival,
    homeArrivalPlayedOnClient,
    homeArrivalPlayedOnServer,
  );

  useEffect(() => {
    return () => {
      markHomeArrivalPlayed();
    };
  }, []);

  const introArrival = useCallback(
    (id: string) => {
      if (arrivalAlreadyPlayed) {
        return undefined;
      }
      const step = arrivalSteps.get(id);
      return step === undefined ? undefined : arrivalClass(step);
    },
    [arrivalAlreadyPlayed, arrivalSteps],
  );

  return (
    <main className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-white outline-none">
      <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-y-contain px-4 pb-24 pt-0 sm:px-6 sm:pb-24 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <ToolResults tab={tab} arrivalClassFor={introArrival} />
        </div>
      </div>
    </main>
  );
}
