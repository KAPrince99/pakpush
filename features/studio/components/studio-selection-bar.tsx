"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import { getActiveModel } from "@/features/models/get-active-model";
import { getActiveProduct } from "@/features/products/get-active-product";
import { getNextStudioStep, STUDIO_STEPS } from "@/features/studio/constants";
import {
  selectCanAdvanceFromStep,
  useStudioStore,
} from "@/features/studio/store/studio-store";
import { Button } from "@/components/ui/button";
import { studioIcons } from "@/features/studio/components/studio-icons";

export function StudioSelectionBar() {
  const activeStep = useStudioStore((state) => state.activeStep);
  const setActiveStep = useStudioStore((state) => state.setActiveStep);
  const selectedModelId = useStudioStore((state) => state.selectedModelId);
  const uploadedModel = useStudioStore((state) => state.uploadedModel);
  const selectedProductId = useStudioStore((state) => state.selectedProductId);
  const uploadedProduct = useStudioStore((state) => state.uploadedProduct);
  const uploadedClothing = useStudioStore((state) => state.uploadedClothing);
  const clearSelectedModel = useStudioStore(
    (state) => state.clearSelectedModel,
  );
  const clearSelectedProduct = useStudioStore(
    (state) => state.clearSelectedProduct,
  );
  const clearUploadedClothing = useStudioStore(
    (state) => state.clearUploadedClothing,
  );
  const canAdvance = useStudioStore(selectCanAdvanceFromStep);

  const activeModel = getActiveModel({ selectedModelId, uploadedModel });
  const product = getActiveProduct({ selectedProductId, uploadedProduct });

  const nextStepId = getNextStudioStep(activeStep);
  const nextStep = nextStepId
    ? STUDIO_STEPS.find((step) => step.id === nextStepId)
    : undefined;
  const ArrowRightIcon = studioIcons.arrowRight;

  if (!activeModel && !product) {
    return null;
  }

  return (
    <div className="border-b border-zinc-200 px-4 py-3 dark:border-zinc-800 sm:px-6">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-center gap-3 sm:justify-between">
        <div className="flex flex-wrap items-center justify-center gap-3">
          {activeModel ? (
            <SelectionChip
              label="Model"
              name={activeModel.name}
              detail={
                activeModel.source === "upload"
                  ? "Custom upload"
                  : "Preset model"
              }
              image={
                activeModel.source === "upload" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={activeModel.imageUrl}
                    alt={activeModel.name}
                    className="h-full w-full object-contain p-1"
                  />
                ) : (
                  <Image
                    src={activeModel.imageUrl}
                    alt={activeModel.name}
                    fill
                    sizes="64px"
                    className="object-contain p-1"
                  />
                )
              }
              imageClassName="h-20 w-16"
              onClear={clearSelectedModel}
            />
          ) : null}

          {product ? (
            <SelectionChip
              label="Product"
              name={product.source === "upload" ? product.fileName ?? product.name : product.name}
              detail={
                product.source === "upload"
                  ? "Custom glasses"
                  : `${product.color} · Glasses`
              }
              image={
                product.source === "upload" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    className="h-full w-full object-contain p-1"
                  />
                ) : (
                  <Image
                    src={product.imageUrl}
                    alt={product.name}
                    fill
                    sizes="80px"
                    className="object-contain p-1"
                  />
                )
              }
              imageClassName="h-16 w-20"
              onClear={clearSelectedProduct}
            />
          ) : null}

          {uploadedClothing ? (
            <SelectionChip
              label="Top"
              name={uploadedClothing.fileName}
              detail="Top only"
              image={
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={uploadedClothing.previewUrl}
                  alt={uploadedClothing.fileName}
                  className="h-full w-full object-contain p-1"
                />
              }
              imageClassName="h-20 w-16"
              onClear={clearUploadedClothing}
            />
          ) : null}
        </div>

        {nextStepId ? (
          <Button
            disabled={!canAdvance}
            size="sm"
            onClick={() => setActiveStep(nextStepId)}
            className="shrink-0"
          >
            <span className="inline-flex items-center gap-1.5">
              {nextStep?.label}
              <ArrowRightIcon />
            </span>
          </Button>
        ) : null}
      </div>
    </div>
  );
}

type SelectionChipProps = {
  label: string;
  name: string;
  detail: string;
  image: ReactNode;
  imageClassName: string;
  onClear: () => void;
};

function SelectionChip({
  label,
  name,
  detail,
  image,
  imageClassName,
  onClear,
}: SelectionChipProps) {
  return (
    <div className="inline-flex items-center gap-4 rounded-xl border border-zinc-200 bg-white px-4 py-2 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
      <div
        className={`relative shrink-0 overflow-hidden rounded-lg bg-zinc-100 dark:bg-zinc-900 ${imageClassName}`}
      >
        {image}
      </div>
      <div className="min-w-0 text-left">
        <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
          {label}
        </p>
        <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
          {name}
        </p>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">{detail}</p>
      </div>
      <Button variant="ghost" size="sm" onClick={onClear} className="shrink-0">
        Clear
      </Button>
    </div>
  );
}
