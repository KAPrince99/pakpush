import type { UploadedModel } from "@/features/models/types";

export type StudioGarmentKind = "top" | "bottom";

export type StudioGarmentPhoto = UploadedModel & {
  confirmed: boolean;
};

export type StudioGarmentViews = {
  front: StudioGarmentPhoto | null;
  back: UploadedModel | null;
};

export type StudioSettingsSection = "model" | "top" | "bottom";
