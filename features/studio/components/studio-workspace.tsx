"use client";

import { StudioClothingTab } from "@/features/studio/components/studio-clothing-tab";
import { StudioGenerateTab } from "@/features/studio/components/studio-generate-tab";
import { StudioModelTab } from "@/features/studio/components/studio-model-tab";
import { StudioProductTab } from "@/features/studio/components/studio-product-tab";
import { StudioStepIndicator } from "@/features/studio/components/studio-step-indicator";
import { useStudioStore } from "@/features/studio/store/studio-store";

const tabViews = {
  model: StudioModelTab,
  product: StudioProductTab,
  clothing: StudioClothingTab,
  generate: StudioGenerateTab,
} as const;

export function StudioWorkspace() {
  const activeStep = useStudioStore((state) => state.activeStep);
  const TabView = tabViews[activeStep];

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <StudioStepIndicator />
      <TabView />
    </div>
  );
}
