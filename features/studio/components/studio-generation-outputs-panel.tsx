"use client";

import { AppImage } from "@/components/ui/app-image";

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
import { toGenerationView } from "@/services/generations/generation-view";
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
  const generationView = activeGeneration
    ? toGenerationView(activeGeneration)
    : null;

  if (!activeGeneration || !generationView || outputs.length === 0) {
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
                  "group w-full cursor-pointer overflow-hidden rounded-xl border bg-surface text-left transition-all ",
                  isSelected
                    ? "border-accent ring-2 ring-accent"
                    : "border-border hover:border-foreground/25",
                )}
              >
                <div className="relative aspect-[4/3] bg-hover">
                  <AppImage
                    src={output.url}
                    alt={`${output.label} generated try-on`}
                    fill
                    sizes="(max-width: 640px) 50vw, 200px"
                    className="object-contain p-2 transition-transform group-hover:scale-[1.02]"
                  />
                </div>
                <div className="border-t border-border px-3 py-2">
                  <p className="text-sm font-medium text-foreground">
                    {output.label}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="space-y-3">
          <p className="text-xs font-medium uppercase tracking-wide text-muted">
            Used in this take
          </p>
          <LibraryAssetRow
            src={getGenerationModelImage(generationView)}
            label="Model"
            name={getGenerationModelName(generationView)}
          />
          <LibraryAssetRow
            src={getGenerationProductImage(generationView)}
            label="Product"
            name={getGenerationProductName(generationView)}
          />
          {generationView.clothingImageUrl ? (
            <LibraryAssetRow
              src={generationView.clothingImageUrl}
              label="Top"
              name="Uploaded top"
            />
          ) : (
            <p className="text-xs text-muted">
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

        <div className="space-y-2 border-t border-border pt-4">
          <StudioGenerateButton className="w-full" label="Regenerate" />
          <p className="text-center text-xs text-muted">
            Same selections, new result
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
