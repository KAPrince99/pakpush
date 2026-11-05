import type { UploadedModel } from "@/features/models/types";
import type {
  StudioGarmentKind,
  StudioGarmentPhoto,
  StudioGarmentViews,
  StudioSettingsSection,
} from "@/features/studio-shell/types";
import type { StudioEditorPanel } from "@/features/studio-shell/constants";

export type OnModelGarmentPhoto = StudioGarmentPhoto;
export type OnModelGarmentKind = StudioGarmentKind;
export type OnModelGarmentViews = StudioGarmentViews;
export type OnModelEditorPanel = StudioEditorPanel;
export type OnModelSettingsSection = StudioSettingsSection | "photos";
export type { UploadedModel };

export type OnModelOutputChoice = "front" | "front_and_back";

export type OnModelResultView = "front" | "back";

export type OnModelGenerationStatus =
  | "idle"
  | "processing"
  | "completed"
  | "failed";
