"use client";

import { Button } from "@/components/ui/button";
import { OutfitGarmentSlot } from "@/features/outfit-reference/components/outfit-garment-slot";
import { OutfitModelPanel } from "@/features/outfit-reference/components/outfit-model-panel";
import {
  selectCanGenerate,
  useOutfitReferenceStore,
} from "@/features/outfit-reference/store/outfit-reference-store";

export function OutfitControls() {
  const canGenerate = useOutfitReferenceStore(selectCanGenerate);

  function onGenerate() {
    if (!canGenerate) {
      return;
    }
    // The generation pipeline is a later workstream.
  }

  return (
    <>
      <div className="shrink-0 border-b border-border px-4 py-4 sm:px-5">
        <h2 className="text-lg font-semibold text-foreground">Editor</h2>
      </div>
      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-y-contain p-4 sm:p-5">
        <OutfitModelPanel />
        <div className="space-y-3">
          <div>
            <p className="text-sm font-medium text-foreground">Garments</p>
            <p className="mt-1 text-xs text-muted">
              Add a front for a top, a bottom, or both. Back views are optional.
              A front does not count until you confirm it.
            </p>
          </div>
          <OutfitGarmentSlot kind="top" />
          <OutfitGarmentSlot kind="bottom" />
        </div>
      </div>
      <div className="flex shrink-0 items-center justify-between gap-3 border-t border-border p-4 sm:p-5">
        <p className="text-xs text-muted">
          {canGenerate
            ? "Ready to generate"
            : "Add a photo and confirm a top or bottom."}
        </p>
        <Button type="button" disabled={!canGenerate} onClick={onGenerate}>
          Generate
        </Button>
      </div>
    </>
  );
}
