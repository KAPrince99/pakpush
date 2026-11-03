import type { UploadedModel } from "@/features/models/types";

export type FlatLayGarmentPhoto = UploadedModel & {
  confirmed: boolean;
};

export type FlatLayGarmentKind = "top" | "bottom";

export type FlatLayGarmentViews = {
  front: FlatLayGarmentPhoto | null;
  back: UploadedModel | null;
};

export type FlatLayEditorPanel = "result" | "settings";

export type FlatLaySettingsSection = "top" | "bottom";

export type FlatLayGenerationStatus =
  | "idle"
  | "processing"
  | "completed"
  | "failed";
