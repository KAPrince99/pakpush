"use client";

import { ClothingTopConfirm } from "@/features/studio/components/clothing-top-confirm";
import { ReferenceClothingUploadZone } from "@/features/reference/components/reference-clothing-upload-zone";
import { ReferenceSelectionBar } from "@/features/reference/components/reference-selection-bar";
import { Button } from "@/components/ui/button";
import { useReferenceStore } from "@/features/reference/store/reference-store";

export function ReferenceClothingTab() {
  const uploadedClothing = useReferenceStore((state) => state.uploadedClothing);
  const confirmUploadedClothing = useReferenceStore(
    (state) => state.confirmUploadedClothing,
  );
  const clearUploadedClothing = useReferenceStore(
    (state) => state.clearUploadedClothing,
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ReferenceSelectionBar />

      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-6 px-4 py-8 sm:px-6">
        <div className="max-w-xl text-center">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
            Optional top
          </h2>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Replace only the shirt on the locked pose. Pants, jewelry, scene,
            head angle, and black-and-white grade stay. Flat lay or hanger
            works best. Skip to keep the reference wardrobe.
          </p>
        </div>

        {uploadedClothing ? (
          <div className="relative aspect-[3/4] w-full max-w-[220px] overflow-hidden rounded-xl bg-zinc-100 dark:bg-zinc-900">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={uploadedClothing.previewUrl}
              alt={uploadedClothing.fileName}
              className="h-full w-full object-contain p-2"
            />
          </div>
        ) : null}

        {uploadedClothing ? (
          <ClothingTopConfirm
            confirmed={uploadedClothing.confirmedTop}
            onConfirm={confirmUploadedClothing}
            onChooseDifferent={clearUploadedClothing}
          />
        ) : null}

        <ReferenceClothingUploadZone fullPage />

        {uploadedClothing ? (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={clearUploadedClothing}
          >
            Remove top
          </Button>
        ) : null}
      </div>
    </div>
  );
}
