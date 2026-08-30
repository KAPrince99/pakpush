export const REFERENCE_STEPS = [
  {
    id: "reference",
    label: "Reference",
    description: "Upload the fashion photo to lock",
  },
  {
    id: "model",
    label: "Model",
    description: "Pick who replaces the person",
  },
  {
    id: "product",
    label: "Product",
    description: "Choose glasses to wear",
  },
  {
    id: "clothing",
    label: "Clothing",
    description: "Optional — replace the top",
  },
  {
    id: "generate",
    label: "Generate",
    description: "Create the scene-locked campaign shot",
  },
] as const;

export type ReferenceStepId = (typeof REFERENCE_STEPS)[number]["id"];

export const DEFAULT_REFERENCE_STEP: ReferenceStepId = "reference";

export const REFERENCE_POLL_INTERVAL_MS = 2500;

export const DUMMY_REFERENCE_GENERATION_DELAY_MS = 1500;

export const DUMMY_REFERENCE_GENERATION_OUTPUT_URL = "/dummy/front.jpeg";

export function getNextReferenceStep(
  step: ReferenceStepId,
): ReferenceStepId | null {
  const index = REFERENCE_STEPS.findIndex(
    (referenceStep) => referenceStep.id === step,
  );
  const nextStep = REFERENCE_STEPS[index + 1];

  return nextStep?.id ?? null;
}
