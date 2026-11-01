import type { UploadedModel } from "@/features/models/types";

export type OnModelGarmentPhoto = UploadedModel & {
  confirmed: boolean;
};

export type OnModelGarmentKind = "top" | "bottom";

export type OnModelGarmentViews = {
  front: OnModelGarmentPhoto | null;
  back: UploadedModel | null;
};

export type OnModelEditorPanel = "result" | "settings";

export type OnModelSettingsSection = "model" | "top" | "bottom";

export type OnModelOutputChoice = "front" | "front_and_back";

export type OnModelResultView = "front" | "back";

export type OnModelGenerationStatus =
  | "idle"
  | "processing"
  | "completed"
  | "failed";
