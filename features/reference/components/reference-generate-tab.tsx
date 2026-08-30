"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ReferenceChangePrompt } from "@/features/reference/components/reference-change-prompt";
import { ReferenceGenerateButton } from "@/features/reference/components/reference-generate-button";
import { ReferenceGenerationPreview } from "@/features/reference/components/reference-generation-preview";
import { ReferenceSelectedClothingPanel } from "@/features/reference/components/reference-selected-clothing-panel";
import { ReferenceSelectionBar } from "@/features/reference/components/reference-selection-bar";
import { ReferenceSelectedModelPanel } from "@/features/reference/components/reference-selected-model-panel";
import { ReferenceSelectedProductPanel } from "@/features/reference/components/reference-selected-product-panel";
import { useReferenceStore } from "@/features/reference/store/reference-store";
import { StudioTabLayout } from "@/features/studio/components/studio-tab-layout";
import { useReferenceStudioGenerate } from "@/hooks/reference-generations/use-reference-studio-generate";

export function ReferenceGenerateTab() {
  const reference = useReferenceStore((state) => state.reference);
  const { activeGeneration, error, isGenerating } =
    useReferenceStudioGenerate();
  const showGenerated =
    activeGeneration?.status === "completed" &&
    !!activeGeneration.output_url &&
    !isGenerating;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ReferenceSelectionBar />
      <StudioTabLayout
        main={
          <Card className="flex h-full min-h-[740px] flex-col lg:min-h-[860px]">
            <CardHeader>
              <CardTitle>
                {showGenerated ? "Campaign photo" : "Preview"}
              </CardTitle>
              <CardDescription>
                {showGenerated
                  ? "Describe what to change, then regenerate."
                  : "Your scene-locked campaign photo will appear here."}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex min-h-0 flex-1 flex-col justify-center">
              <ReferenceGenerationPreview />
            </CardContent>
          </Card>
        }
        sidebar={
          <div className="space-y-4">
            {reference ? (
              <Card>
                <CardHeader>
                  <CardTitle>Reference</CardTitle>
                  <CardDescription>Scene lock for this run.</CardDescription>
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
            <ReferenceSelectedModelPanel />
            <ReferenceSelectedProductPanel />
            <ReferenceSelectedClothingPanel />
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
                <ReferenceChangePrompt
                  mode={showGenerated ? "regenerate" : "generate"}
                />
              </CardContent>
            </Card>
            {error ? (
              <p className="text-sm text-red-600 dark:text-red-400">
                {error.message}
              </p>
            ) : null}
            <ReferenceGenerateButton
              className="w-full"
              label={showGenerated ? "Regenerate" : "Generate campaign photo"}
            />
          </div>
        }
      />
    </div>
  );
}
