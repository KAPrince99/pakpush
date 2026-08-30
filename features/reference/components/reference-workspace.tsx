"use client";

import { ReferenceClothingTab } from "@/features/reference/components/reference-clothing-tab";
import { ReferenceGenerateTab } from "@/features/reference/components/reference-generate-tab";
import { ReferenceModelTab } from "@/features/reference/components/reference-model-tab";
import { ReferenceProductTab } from "@/features/reference/components/reference-product-tab";
import { ReferenceReferenceTab } from "@/features/reference/components/reference-reference-tab";
import { ReferenceStepIndicator } from "@/features/reference/components/reference-step-indicator";
import { useReferenceStore } from "@/features/reference/store/reference-store";

const tabViews = {
  reference: ReferenceReferenceTab,
  model: ReferenceModelTab,
  product: ReferenceProductTab,
  clothing: ReferenceClothingTab,
  generate: ReferenceGenerateTab,
} as const;

export function ReferenceWorkspace() {
  const activeStep = useReferenceStore((state) => state.activeStep);
  const TabView = tabViews[activeStep];

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ReferenceStepIndicator />
      <TabView />
    </div>
  );
}
