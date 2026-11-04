"use client";

import { OnModelResultViews } from "@/features/on-model/components/on-model-result-views";
import { OnModelSessionItems } from "@/features/on-model/components/on-model-session-items";
import { useOnModelStudioGenerate } from "@/hooks/on-model-generations/use-on-model-studio-generate";

export function OnModelStudioColumn() {
  const { showGeneratedViews } = useOnModelStudioGenerate();

  if (showGeneratedViews) {
    return <OnModelResultViews />;
  }

  return <OnModelSessionItems />;
}
