import type { OnModelGarmentKind } from "@/features/on-model/types";
import { useOnModelStore } from "@/features/on-model/store/on-model-store";
import { onModelTourStorage } from "@/features/studio-tour/on-model/storage";

export function openOnModelGarmentPicker(kind: OnModelGarmentKind) {
  const store = useOnModelStore.getState();

  if (!onModelTourStorage.isDismissed()) {
    store.openGarmentUploadSheet(kind);
    return;
  }

  store.openGarmentSheet(kind);
}
