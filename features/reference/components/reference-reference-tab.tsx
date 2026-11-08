"use client";

import { AppImage } from "@/components/ui/app-image";
import { ReferenceSelectionBar } from "@/features/reference/components/reference-selection-bar";
import { ReferenceUploadZone } from "@/features/reference/components/reference-upload-zone";
import { useReferenceStore } from "@/features/reference/store/reference-store";

export function ReferenceReferenceTab() {
  const reference = useReferenceStore((state) => state.reference);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ReferenceSelectionBar />

      <div className="flex min-h-0 flex-1 items-center justify-center px-4 py-4 sm:px-6">
        {reference ? (
          <div className="flex w-full max-w-xl flex-col gap-4">
            <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl border border-border bg-hover">
              <AppImage
                src={reference.previewUrl}
                alt={reference.fileName}
                fill
                sizes="(max-width: 640px) 100vw, 480px"
                className="object-contain p-2"
              />
            </div>
            <ReferenceUploadZone />
          </div>
        ) : (
          <ReferenceUploadZone fullPage />
        )}
      </div>
    </div>
  );
}
