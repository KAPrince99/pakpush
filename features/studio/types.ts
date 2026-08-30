import type { StudioStepId } from "@/features/studio/constants";

export type StudioStep = StudioStepId;

export type StudioUiState = {
  activeStep: StudioStep;
};

export type UploadedClothing = {
  file: File;
  previewUrl: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  confirmedTop: boolean;
};
