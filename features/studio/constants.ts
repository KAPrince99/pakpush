export const STUDIO_STEPS = [
  {
    id: "model",
    label: "Model",
    description: "Upload or select a person image",
  },
  {
    id: "product",
    label: "Product",
    description: "Choose glasses to try on",
  },
  {
    id: "clothing",
    label: "Clothing",
    description: "Optional — upload a top",
  },
  {
    id: "generate",
    label: "Generate",
    description: "Create your campaign photo",
  },
] as const;

export type StudioStepId = (typeof STUDIO_STEPS)[number]["id"];

export const DEFAULT_STUDIO_STEP: StudioStepId = "model";

export function getNextStudioStep(step: StudioStepId): StudioStepId | null {
  const index = STUDIO_STEPS.findIndex((studioStep) => studioStep.id === step);
  const nextStep = STUDIO_STEPS[index + 1];

  return nextStep?.id ?? null;
}
