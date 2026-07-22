export const CAMPAIGN_STEPS = [
  {
    id: "reference",
    label: "Reference",
    description: "Upload the campaign product still to lock",
  },
  {
    id: "product",
    label: "Product",
    description: "Choose which glasses to restyle into the shot",
  },
  {
    id: "generate",
    label: "Generate",
    description: "Create the glasses campaign hero shot",
  },
] as const;

export type CampaignStepId = (typeof CAMPAIGN_STEPS)[number]["id"];

export const DEFAULT_CAMPAIGN_STEP: CampaignStepId = "reference";

export const CAMPAIGN_POLL_INTERVAL_MS = 2500;

export const DUMMY_CAMPAIGN_GENERATION_DELAY_MS = 1500;

export const DUMMY_CAMPAIGN_GENERATION_OUTPUT_URL = "/dummy/front.jpeg";

export function getNextCampaignStep(
  step: CampaignStepId,
): CampaignStepId | null {
  const index = CAMPAIGN_STEPS.findIndex(
    (campaignStep) => campaignStep.id === step,
  );
  const nextStep = CAMPAIGN_STEPS[index + 1];

  return nextStep?.id ?? null;
}
