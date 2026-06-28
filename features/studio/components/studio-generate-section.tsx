"use client";

import {
  selectCanGenerate,
  selectHasActiveModel,
  selectHasSelectedProduct,
  useStudioStore,
} from "@/features/studio/store/studio-store";
import { StudioGenerateButton } from "@/features/studio/components/studio-generate-button";
import { useStudioGenerate } from "@/hooks/generations/use-studio-generate";

export function StudioGenerateSection() {
  const hasSelectedProduct = useStudioStore(selectHasSelectedProduct);
  const hasActiveModel = useStudioStore(selectHasActiveModel);
  const canGenerate = useStudioStore(selectCanGenerate);
  const { error } = useStudioGenerate();

  const status = canGenerate
    ? "Model and product selected — ready for generation."
    : hasActiveModel
      ? "Select a product to continue."
      : hasSelectedProduct
        ? "Select a model to continue."
        : "Select a model and product to generate your try-on.";

  return (
    <div className="border-t border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="space-y-1">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">{status}</p>
          {error ? (
            <p className="text-sm text-red-600 dark:text-red-400">
              {error.message}
            </p>
          ) : null}
        </div>
        <StudioGenerateButton className="w-full shrink-0 sm:w-auto" />
      </div>
    </div>
  );
}
