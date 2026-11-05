"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";
import { arrivalClass, buildArrivalSteps } from "@/features/apps/arrival";
import { ToolResults } from "@/features/apps/components/tool-results";
import { ToolTabs } from "@/features/apps/components/tool-tabs";
import {
  CAREER_APPS,
  GENERATION_APPS,
  TOOL_SEARCH_PARAM,
} from "@/features/apps/constants";
import { filterTools } from "@/features/apps/filter-tools";
import { useToolTabTransition } from "@/hooks/apps/use-tool-tab-transition";
import { cn } from "@/lib/utils";

export function AppsPage() {
  const searchParams = useSearchParams();
  const query = searchParams.get(TOOL_SEARCH_PARAM) ?? "";
  const { tab, outgoingTab, hasSwitched, selectTab } = useToolTabTransition();
  const [arrivalSteps] = useState(() =>
    buildArrivalSteps(
      filterTools(GENERATION_APPS, query),
      filterTools(CAREER_APPS, query),
    ),
  );

  const introArrival = useCallback(
    (id: string) => {
      if (hasSwitched) return undefined;
      const step = arrivalSteps.get(id);
      return step === undefined ? undefined : arrivalClass(step);
    },
    [arrivalSteps, hasSwitched],
  );

  return (
    <main className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-y-contain [scrollbar-width:none] px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:pt-6 [&::-webkit-scrollbar]:hidden">
      <div className="mx-auto max-w-6xl space-y-10">
        <ToolTabs tab={tab} onSelect={selectTab} className={arrivalClass(0)} />

        <div className="grid">
          {outgoingTab ? (
            <div
              aria-hidden
              className="pointer-events-none col-start-1 row-start-1 apps-tab-out"
            >
              <ToolResults tab={outgoingTab} query={query} />
            </div>
          ) : null}
          <div
            className={cn(
              "col-start-1 row-start-1",
              outgoingTab && "pointer-events-none apps-tab-in",
            )}
          >
            <ToolResults
              tab={tab}
              query={query}
              arrivalClassFor={introArrival}
            />
          </div>
        </div>
      </div>
    </main>
  );
}
