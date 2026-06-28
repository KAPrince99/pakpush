"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { StudioEmptyState } from "@/features/studio/components/studio-empty-state";
import { StudioGenerateButton } from "@/features/studio/components/studio-generate-button";
import { studioIcons } from "@/features/studio/components/studio-icons";
import {
  selectCanGenerate,
  selectHasActiveModel,
  selectHasSelectedProduct,
  useStudioStore,
} from "@/features/studio/store/studio-store";
import { useStudioGenerate } from "@/hooks/generations/use-studio-generate";

export function GenerateStepPanel() {
  const hasSelectedProduct = useStudioStore(selectHasSelectedProduct);
  const hasActiveModel = useStudioStore(selectHasActiveModel);
  const canGenerate = useStudioStore(selectCanGenerate);
  const { error } = useStudioGenerate();
  const SparklesIcon = studioIcons.sparkles;

  const title = canGenerate
    ? "Ready to generate"
    : hasActiveModel || hasSelectedProduct
      ? "Almost ready"
      : "Ready to generate";

  const description = canGenerate
    ? "Model and product are selected. Generation will produce a campaign-quality try-on image, not a simple overlay."
    : hasActiveModel
      ? "Model selected. Choose a product next, then generate your campaign photo."
      : hasSelectedProduct
        ? "Product selected. Add a model photo next, then generate your campaign-quality try-on image."
        : "Select a model and product first. Generation will produce a high-quality marketing image, not a simple overlay.";

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Generate</CardTitle>
        <CardDescription>
          Create a campaign-quality photo with realistic lighting and product
          accuracy.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <StudioEmptyState
          icon={<SparklesIcon />}
          title={title}
          description={description}
          action={
            <div className="space-y-3">
              {error ? (
                <p className="text-sm text-red-600 dark:text-red-400">
                  {error.message}
                </p>
              ) : null}
              <StudioGenerateButton />
            </div>
          }
        />
      </CardContent>
    </Card>
  );
}
