"use client";

import { memo } from "react";
import { formatFlatLayDetectedProductLabel } from "@/features/flat-lay/constants";
import {
  selectResultUrl,
  useFlatLayStore,
} from "@/features/flat-lay/store/flat-lay-store";

export const FlatLayDetectionBanner = memo(function FlatLayDetectionBanner() {
  const resultUrl = useFlatLayStore(selectResultUrl);
  const isGenerating = useFlatLayStore(
    (state) => state.generationStatus === "processing",
  );
  const productCategory = useFlatLayStore((state) => state.productCategory);
  const productType = useFlatLayStore((state) => state.productType);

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
