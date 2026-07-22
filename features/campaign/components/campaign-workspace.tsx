"use client";

import { CampaignGenerateTab } from "@/features/campaign/components/campaign-generate-tab";
import { CampaignProductTab } from "@/features/campaign/components/campaign-product-tab";
import { CampaignReferenceTab } from "@/features/campaign/components/campaign-reference-tab";
import { CampaignStepIndicator } from "@/features/campaign/components/campaign-step-indicator";
import { useCampaignStore } from "@/features/campaign/store/campaign-store";

const tabViews = {
  reference: CampaignReferenceTab,
  product: CampaignProductTab,
  generate: CampaignGenerateTab,
} as const;

export function CampaignWorkspace() {
  const activeStep = useCampaignStore((state) => state.activeStep);
  const TabView = tabViews[activeStep];

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <CampaignStepIndicator />
      <TabView />
    </div>
  );
}
