import type { UploadedModel } from "@/features/models/types";
import type {
  StudioGarmentKind,
  StudioGarmentPhoto,
  StudioGarmentViews,
  StudioSettingsSection,
} from "@/features/studio-shell/types";
import type { StudioEditorPanel } from "@/features/studio-shell/constants";

export type UploadedReference = UploadedModel;
export type UploadedGarment = StudioGarmentPhoto;
export type GarmentKind = StudioGarmentKind;
export type GarmentViews = StudioGarmentViews;
export type ImageReferenceEditorPanel = StudioEditorPanel;
export type ImageReferenceSettingsSection =
  | StudioSettingsSection
  | "reference";
