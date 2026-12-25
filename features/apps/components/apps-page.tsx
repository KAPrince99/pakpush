"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { arrivalClass, buildArrivalSteps } from "@/features/apps/arrival";
import { AgentChatShell } from "@/features/apps/components/agent-chat-shell";
import { PushLauncher } from "@/features/apps/components/push-launcher";
import { ToolResults } from "@/features/apps/components/tool-results";
import {
  DEFAULT_TOOL_TAB,
  isToolTab,
  TOOL_FILTER_PARAM,
} from "@/features/apps/constants";
import { filterShowcaseSections } from "@/features/apps/filter-tools";
import { APP_SHOWCASE_SECTIONS } from "@/features/apps/showcase";
import { useShellAgentMode } from "@/hooks/apps/use-shell-agent-mode";

export function AppsPage() {
  const searchParams = useSearchParams();
  const { agentMode, setAgentMode } = useShellAgentMode();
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

  useEffect(() => {
    if (agentMode) {
      document.documentElement.dataset.pushOpen = "true";
    } else {
      delete document.documentElement.dataset.pushOpen;
    }

    return () => {
      delete document.documentElement.dataset.pushOpen;
    };
  }, [agentMode]);

  return (
    <main className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-white outline-none">
      <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-y-contain px-4 pb-24 pt-0 sm:px-6 sm:pb-24 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <ToolResults tab={tab} arrivalClassFor={introArrival} />
        </div>
      </div>

      {agentMode ? (
        <div className="push-box-in absolute top-3 right-3 bottom-3 z-10 flex w-[min(30rem,calc(100%-1.5rem))]">
          <AgentChatShell onClose={() => setAgentMode(false)} />
        </div>
      ) : (
        <PushLauncher open={false} onToggle={() => setAgentMode(true)} />
      )}
    </main>
  );
}
