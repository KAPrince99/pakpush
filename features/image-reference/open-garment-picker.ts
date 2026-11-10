import { useImageReferenceStore } from "@/features/image-reference/store/image-reference-store";
import type { GarmentKind } from "@/features/image-reference/types";
import { imageReferenceTourStorage } from "@/features/studio-tour/image-reference/storage";

export function openImageReferenceGarmentPicker(kind: GarmentKind) {
  const store = useImageReferenceStore.getState();

  if (!imageReferenceTourStorage.isCompleted()) {
    store.openGarmentUploadSheet(kind);
    return;
  }

  store.openGarmentSheet(kind);
}
