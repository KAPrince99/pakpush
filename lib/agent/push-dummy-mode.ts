export const AGENT_PUSH_DUMMY_DRAFT_IMAGE_URL =
  "https://placehold.co/1024x1280/f5f0e8/333333.jpeg?text=On-Model+dummy";

export const AGENT_PUSH_DUMMY_LOOK_URL = AGENT_PUSH_DUMMY_DRAFT_IMAGE_URL;

export const AGENT_PUSH_DUMMY_CAPTION =
  "Dummy rehearsal look. Review this draft before posting.";

export const AGENT_PUSH_DUMMY_CHANNELS = [
  { id: "ch_instagram", service: "instagram", name: "Pakpush Instagram" },
  { id: "ch_facebook", service: "facebook", name: "Pakpush Facebook" },
] as const;

export const AGENT_PUSH_DUMMY_TIMING = {
  catalogMs: 3000,
  modelsMs: 3000,
  channelsMs: 2000,
  generationMs: 12000,
  createdMs: 1000,
  captionMs: 4000,
  draftMs: 4000,
} as const;

function isProductionRuntime() {
  return (
    process.env.VERCEL_ENV === "production" ||
    process.env.NODE_ENV === "production"
  );
}

function isDummyExplicitlyAllowed() {
  return process.env.ALLOW_DUMMY_GENERATION === "true";
}

/**
 * Local Push UI rehearsal.
 * - Off unless AGENT_PUSH_DUMMY=1
 * - Production stays on the live agent unless ALLOW_DUMMY_GENERATION=true
 */
export function isAgentPushDummyEnabled() {
  if (process.env.AGENT_PUSH_DUMMY !== "1") {
    return false;
  }

  if (isProductionRuntime() && !isDummyExplicitlyAllowed()) {
    return false;
  }

  return true;
}

export function agentPushDummyWaitMs(ms: number) {
  if (process.env.VITEST === "true") {
    return 0;
  }
  return ms;
}

export function agentPushDummyTotalMs() {
  return (
    AGENT_PUSH_DUMMY_TIMING.catalogMs +
    AGENT_PUSH_DUMMY_TIMING.modelsMs +
    AGENT_PUSH_DUMMY_TIMING.channelsMs +
    AGENT_PUSH_DUMMY_TIMING.generationMs +
    AGENT_PUSH_DUMMY_TIMING.createdMs +
    AGENT_PUSH_DUMMY_TIMING.captionMs +
    AGENT_PUSH_DUMMY_TIMING.draftMs
  );
}
