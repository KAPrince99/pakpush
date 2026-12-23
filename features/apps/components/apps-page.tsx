"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";
import { arrivalClass, buildArrivalSteps } from "@/features/apps/arrival";
import { AgentChatShell } from "@/features/apps/components/agent-chat-shell";
import { usePersistedAgentMode } from "@/features/apps/components/agent-mode-provider";
import { ToolResults } from "@/features/apps/components/tool-results";
import {
  AGENT_MODE_PARAM,
  AGENT_MODE_VALUE,
  DEFAULT_TOOL_TAB,
  isToolTab,
  TOOL_FILTER_PARAM,
} from "@/features/apps/constants";
import { filterShowcaseSections } from "@/features/apps/filter-tools";
import { APP_SHOWCASE_SECTIONS } from "@/features/apps/showcase";

export function AppsPage() {
  const searchParams = useSearchParams();
  const persistedAgentMode = usePersistedAgentMode();
  const toolParam = searchParams.get(TOOL_FILTER_PARAM);
  const tab = isToolTab(toolParam) ? toolParam : DEFAULT_TOOL_TAB;
  const agentMode =
    searchParams.get(AGENT_MODE_PARAM) === AGENT_MODE_VALUE ||
    persistedAgentMode;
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

  if (agentMode) {
    return (
      <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-white outline-none">
        <AgentChatShell />
      </main>
    );
  }

  return (
    <main className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-y-contain bg-white outline-none px-4 pb-8 pt-0 sm:px-6 sm:pb-10 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <ToolResults tab={tab} arrivalClassFor={introArrival} />
      </div>
    </main>
  );
}
