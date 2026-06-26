import type { StudioStepId } from "@/features/studio/constants";

export type StudioStep = StudioStepId;

export type StudioUiState = {
  activeStep: StudioStep;
};
