"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";
import { arrivalClass, buildArrivalSteps } from "@/features/apps/arrival";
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

  const introArrival = useCallback(
    (id: string) => {
      const step = arrivalSteps.get(id);
      return step === undefined ? undefined : arrivalClass(step);
    },
    [arrivalSteps],
  );

  return (
    <main className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-y-contain bg-white outline-none [scrollbar-width:none] px-4 pb-8 pt-0 sm:px-6 sm:pb-10 lg:px-8 [&::-webkit-scrollbar]:hidden">
      <div className="mx-auto max-w-6xl">
        <ToolResults tab={tab} arrivalClassFor={introArrival} />
      </div>
    </main>
  );
}
