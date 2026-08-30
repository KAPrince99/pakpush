"use client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getGenerationOutputs } from "@/features/generations/get-generation-outputs";
import { LibraryAssetRow } from "@/features/library/components/library-asset-row";
import {
  getGenerationModelImage,
  getGenerationModelName,
  getGenerationProductImage,
  getGenerationProductName,
} from "@/features/library/utils";
import { StudioGenerateButton } from "@/features/studio/components/studio-generate-button";
import { useStudioStore } from "@/features/studio/store/studio-store";
import { useStudioGenerate } from "@/hooks/generations/use-studio-generate";
import { cn } from "@/lib/utils";

export function StudioGenerationOutputsPanel() {
  const selectedGenerationAngle = useStudioStore(
    (state) => state.selectedGenerationAngle,
  );
  const setSelectedGenerationAngle = useStudioStore(
    (state) => state.setSelectedGenerationAngle,
  );
  const setActiveStep = useStudioStore((state) => state.setActiveStep);
  const { activeGeneration } = useStudioGenerate();

  const outputs = getGenerationOutputs(activeGeneration);

  if (!activeGeneration || outputs.length === 0) {
    return null;
  }

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Generated photos</CardTitle>
        <CardDescription>
          Select an angle to preview. Fit can vary between runs — regenerate for
          another take with the same model and product.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-3">
          {outputs.map((output) => {
            const isSelected = selectedGenerationAngle === output.angle;

            return (
              <button
                key={output.angle}
                type="button"
                aria-pressed={isSelected}
                aria-label={`View ${output.label} photo`}
                onClick={() => setSelectedGenerationAngle(output.angle)}
                className={cn(
                  "group w-full cursor-pointer overflow-hidden rounded-xl border bg-white text-left transition-all dark:bg-zinc-950",
                  isSelected
                    ? "border-zinc-900 ring-2 ring-zinc-900 dark:border-zinc-100 dark:ring-zinc-100"
                    : "border-zinc-200 hover:border-zinc-400 dark:border-zinc-800 dark:hover:border-zinc-600",
                )}
              >
                <div className="relative aspect-[4/3] bg-zinc-100 dark:bg-zinc-900">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={output.url}
                    alt={`${output.label} generated try-on`}
                    className="absolute inset-0 h-full w-full object-contain p-2 transition-transform group-hover:scale-[1.02]"
                  />
                </div>
                <div className="border-t border-zinc-200 px-3 py-2 dark:border-zinc-800">
                  <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    {output.label}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="space-y-3">
          <p className="text-xs font-medium uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
            Used in this take
          </p>
          <LibraryAssetRow
            src={getGenerationModelImage(activeGeneration)}
            label="Model"
            name={getGenerationModelName(activeGeneration)}
          />
          <LibraryAssetRow
            src={getGenerationProductImage(activeGeneration)}
            label="Product"
            name={getGenerationProductName(activeGeneration)}
          />
          {activeGeneration.clothing_image_url ? (
            <LibraryAssetRow
              src={activeGeneration.clothing_image_url}
              label="Top"
              name="Uploaded top"
            />
          ) : (
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              No top on this take
            </p>
          )}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="w-full"
            onClick={() => setActiveStep("clothing")}
          >
            Change top
          </Button>
        </div>

        <div className="space-y-2 border-t border-zinc-200 pt-4 dark:border-zinc-800">
          <StudioGenerateButton className="w-full" label="Regenerate" />
          <p className="text-center text-xs text-zinc-500 dark:text-zinc-400">
            Same selections, new result
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
