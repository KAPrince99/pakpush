"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CampaignChangePrompt } from "@/features/campaign/components/campaign-change-prompt";
import { CampaignGenerateButton } from "@/features/campaign/components/campaign-generate-button";
import { CampaignGenerationPreview } from "@/features/campaign/components/campaign-generation-preview";
import { CampaignSelectedProductPanel } from "@/features/campaign/components/campaign-selected-product-panel";
import { CampaignSelectionBar } from "@/features/campaign/components/campaign-selection-bar";
import { useCampaignStore } from "@/features/campaign/store/campaign-store";
import { StudioTabLayout } from "@/features/studio/components/studio-tab-layout";
import { useCampaignStudioGenerate } from "@/hooks/campaign-generations/use-campaign-studio-generate";

export function CampaignGenerateTab() {
  const reference = useCampaignStore((state) => state.reference);
  const { activeGeneration, error, isGenerating } =
    useCampaignStudioGenerate();
  const showGenerated =
    activeGeneration?.status === "completed" &&
    !!activeGeneration.output_url &&
    !isGenerating;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <CampaignSelectionBar />
      <StudioTabLayout
      main={
        <Card className="flex h-full min-h-[740px] flex-col lg:min-h-[860px]">
          <CardHeader>
            <CardTitle>
              {showGenerated ? "Campaign shot" : "Preview"}
            </CardTitle>
            <CardDescription>
              {showGenerated
                ? "Describe what to change, then regenerate."
                : "Your glasses campaign still will appear here."}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex min-h-0 flex-1 flex-col justify-center">
            <CampaignGenerationPreview />
          </CardContent>
        </Card>
      }
      sidebar={
        <div className="space-y-4">
          {reference ? (
            <Card>
              <CardHeader>
                <CardTitle>Reference</CardTitle>
                <CardDescription>Pose lock for this run.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="relative mx-auto aspect-[3/4] w-full max-w-[180px] overflow-hidden rounded-xl bg-zinc-100 dark:bg-zinc-900">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={reference.previewUrl}
                    alt={reference.fileName}
                    className="h-full w-full object-contain p-1"
                  />
                </div>
                <p className="mt-3 truncate text-center text-xs text-zinc-500 dark:text-zinc-400">
                  {reference.fileName}
                </p>
              </CardContent>
            </Card>
          ) : null}
          <CampaignSelectedProductPanel />
          <Card>
            <CardHeader>
              <CardTitle>
                {showGenerated ? "Regenerate direction" : "Direction"}
              </CardTitle>
              <CardDescription>
                {showGenerated
                  ? "Tell the model what to adjust on the next take."
                  : "Optional notes before your first generate."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <CampaignChangePrompt
                mode={showGenerated ? "regenerate" : "generate"}
              />
            </CardContent>
          </Card>
          {error ? (
            <p className="text-sm text-red-600 dark:text-red-400">
              {error.message}
            </p>
          ) : null}
          <CampaignGenerateButton
            className="w-full"
            label={showGenerated ? "Regenerate" : "Generate campaign shot"}
          />
        </div>
      }
    />
    </div>
  );
}
