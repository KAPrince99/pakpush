"use client";

import { useOutfitReferenceStore } from "@/features/outfit-reference/store/outfit-reference-store";

export function OutfitResultsCanvas() {
  const outputUrl = useOutfitReferenceStore((state) => state.outputUrl);

  return (
    <div className="relative flex h-full min-h-0 w-full flex-1 flex-col">
      <div className="relative min-h-0 w-full flex-1">
        {outputUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={outputUrl}
            alt="Generated outfit"
            className="absolute inset-0 h-full w-full object-contain"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center rounded-xl border border-dashed border-border bg-surface px-6 text-center">
            <div>
              <p className="text-base font-medium text-foreground">
                No result yet
              </p>
              <p className="mt-1 text-xs text-muted">
                The generated photo will show up here.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
