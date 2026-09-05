"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import { getActiveProduct } from "@/features/products/get-active-product";
import {
  CAMPAIGN_STEPS,
  getNextCampaignStep,
} from "@/features/campaign/constants";
import {
  selectCanAdvanceFromStep,
  useCampaignStore,
} from "@/features/campaign/store/campaign-store";
import { Button } from "@/components/ui/button";
import { studioIcons } from "@/features/studio/components/studio-icons";

export function CampaignSelectionBar() {
  const activeStep = useCampaignStore((state) => state.activeStep);
  const setActiveStep = useCampaignStore((state) => state.setActiveStep);
  const reference = useCampaignStore((state) => state.reference);
  const selectedProductId = useCampaignStore(
    (state) => state.selectedProductId,
  );
  const uploadedProduct = useCampaignStore((state) => state.uploadedProduct);
  const clearReference = useCampaignStore((state) => state.clearReference);
  const clearSelectedProduct = useCampaignStore(
    (state) => state.clearSelectedProduct,
  );
  const canAdvance = useCampaignStore(selectCanAdvanceFromStep);

  const product = getActiveProduct({ selectedProductId, uploadedProduct });

  const nextStepId = getNextCampaignStep(activeStep);
  const nextStep = nextStepId
    ? CAMPAIGN_STEPS.find((step) => step.id === nextStepId)
    : undefined;
  const ArrowRightIcon = studioIcons.arrowRight;

  if (!reference && !product) {
    return null;
  }

  return (
    <div className="border-b border-zinc-200 px-4 py-3 dark:border-zinc-800 sm:px-6">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-center gap-3 sm:justify-between">
        <div className="flex flex-wrap items-center justify-center gap-3">
          {reference ? (
            <SelectionChip
              label="Reference"
              name={reference.fileName}
              detail="Pose lock"
              image={
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={reference.previewUrl}
                  alt={reference.fileName}
                  className="h-full w-full object-contain p-1"
                />
              }
              imageClassName="h-20 w-16"
              onClear={clearReference}
            />
          ) : null}

          {product ? (
            <SelectionChip
              label="Product"
              name={
                product.source === "upload"
                  ? product.fileName ?? product.name
                  : product.name
              }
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
