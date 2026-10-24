import { ImageReferenceGarmentSlot } from "@/features/image-reference/components/image-reference-garment-slot";
import { ImageReferenceModelPanel } from "@/features/image-reference/components/image-reference-model-panel";

export function ImageReferenceSetupEditor() {
  return (
    <>
      <ImageReferenceModelPanel />
      <div className="space-y-3">
        <div>
          <p className="text-sm font-medium text-foreground">Garments</p>
          <p className="mt-1 text-xs text-muted">
            Add a front for a top, a bottom, or both. Back views are optional. A
            front does not count until you confirm it.
          </p>
        </div>
        <ImageReferenceGarmentSlot kind="top" />
        <ImageReferenceGarmentSlot kind="bottom" />
      </div>
    </>
  );
}
