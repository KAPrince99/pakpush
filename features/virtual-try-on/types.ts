import type { UploadedModel } from "@/features/models/types";
import type { StudioEditorPanel } from "@/features/studio-shell/constants";

export type UploadedGlasses = UploadedModel;
/** Person photo to place glasses on (always an upload). */
export type UploadedPersonPhoto = UploadedModel;
export type VirtualTryOnEditorPanel = StudioEditorPanel;
export type VirtualTryOnSettingsSection = "photo" | "product";
