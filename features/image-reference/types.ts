import type { UploadedModel } from "@/features/models/types";

/** Same upload shape as model portraits — reuses the shared upload schema. */
export type UploadedReference = UploadedModel;

export type UploadedGarment = UploadedModel & {
  confirmed: boolean;
};

export type GarmentKind = "top" | "bottom";

export type ImageReferenceEditorPanel = "result" | "settings";

export type ImageReferenceSettingsSection = "model" | "top" | "bottom";

export type GarmentViews = {
  front: UploadedGarment | null;
  back: UploadedModel | null;
};
