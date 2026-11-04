"use client";

import { memo } from "react";
import { formatFlatLayDetectedProductLabel } from "@/features/flat-lay/constants";
import { useFlatLayStudioGenerate } from "@/hooks/flat-lay-generations/use-flat-lay-studio-generate";

export const FlatLayDetectionBanner = memo(function FlatLayDetectionBanner() {
  const {
    resultUrl,
    isGenerating,
    productCategory,
    productType,
  } = useFlatLayStudioGenerate();
  const label = formatFlatLayDetectedProductLabel(
    productCategory,
    productType,
  );
  const show = isGenerating && !resultUrl && Boolean(label);

  if (!show || !label) {
    return null;
  }

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex justify-center px-4 pt-5">
      <div
        key={label}
        className="studio-generation-status flex max-w-md flex-col items-center gap-1 text-center"
        aria-live="polite"
      >
        <p className="text-xs font-medium tracking-wide text-muted uppercase">
          Detected
        </p>
        <p className="text-base font-medium">
          <span className="studio-generation-status-text">{label}</span>
        </p>
      </div>
    </div>
  );
});
