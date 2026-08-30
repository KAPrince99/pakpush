"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getGenerationOutputByAngle } from "@/features/generations/get-generation-outputs";
import { SelectedClothingPanel } from "@/features/studio/components/selected-clothing-panel";
import { SelectedModelPanel } from "@/features/studio/components/selected-model-panel";
import { SelectedProductPanel } from "@/features/studio/components/selected-product-panel";
import { StudioGenerateButton } from "@/features/studio/components/studio-generate-button";
import { StudioGenerationOutputsPanel } from "@/features/studio/components/studio-generation-outputs-panel";
import { StudioGenerationPreview } from "@/features/studio/components/studio-generation-preview";
import { StudioSelectionBar } from "@/features/studio/components/studio-selection-bar";
import { StudioTabLayout } from "@/features/studio/components/studio-tab-layout";
import { useStudioStore } from "@/features/studio/store/studio-store";
import { useStudioGenerate } from "@/hooks/generations/use-studio-generate";

function getPreviewTitle(
  showGeneratedOutputs: boolean,
  selectedAngleLabel: string | undefined,
) {
  if (showGeneratedOutputs && selectedAngleLabel) {
    return `${selectedAngleLabel} view`;
  }

  return "Preview";
}

export function StudioGenerateTab() {
  const { activeGeneration, error, isGenerating } = useStudioGenerate();
  const selectedGenerationAngle = useStudioStore(
    (state) => state.selectedGenerationAngle,
  );
  const showGeneratedOutputs =
    activeGeneration?.status === "completed" && !isGenerating;
  const selectedOutput = showGeneratedOutputs
    ? getGenerationOutputByAngle(activeGeneration, selectedGenerationAngle)
    : undefined;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <StudioSelectionBar />
      <StudioTabLayout
        main={
          <Card className="flex h-full min-h-[740px] flex-col lg:min-h-[860px]">
            <CardHeader>
              <CardTitle>
                {getPreviewTitle(showGeneratedOutputs, selectedOutput?.label)}
              </CardTitle>
              <CardDescription>
                {showGeneratedOutputs
                  ? "Not happy with the fit? Regenerate for another take."
                  : "Generated campaign photo will appear here."}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex min-h-0 flex-1 flex-col justify-center">
              <StudioGenerationPreview />
            </CardContent>
          </Card>
        }
        sidebar={
          showGeneratedOutputs ? (
            <StudioGenerationOutputsPanel />
          ) : (
            <div className="space-y-4">
              <SelectedModelPanel />
              <SelectedProductPanel />
              <SelectedClothingPanel />
              {error ? (
                <p className="text-sm text-red-600 dark:text-red-400">
                  {error.message}
                </p>
              ) : null}
              <StudioGenerateButton className="w-full" />
            </div>
          )
        }
      />
    </div>
  );
}
