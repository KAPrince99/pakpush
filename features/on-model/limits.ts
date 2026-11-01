export const ON_MODEL_MAX_ACTIVE_PER_USER = 1;

export const ON_MODEL_MAX_CONCURRENT_CALLS = 4;

export const ON_MODEL_ACTIVE_GENERATION_MESSAGE =
  "A generation is already in progress.";

export function onModelCallsNeeded(generation: {
  output_url: string | null;
  output_back_url: string | null;
  output_choice: "front" | "front_and_back";
}) {
  const front = generation.output_url ? 0 : 1;
  const back =
    generation.output_choice === "front_and_back" && !generation.output_back_url
      ? 1
      : 0;

  return front + back;
}

export function canStartOnModelGeneration(input: {
  olderActiveCount: number;
  inFlightCalls: number;
  callsNeeded: number;
  maxPerUser?: number;
  maxCalls?: number;
}) {
  const maxPerUser = input.maxPerUser ?? ON_MODEL_MAX_ACTIVE_PER_USER;
  const maxCalls = input.maxCalls ?? ON_MODEL_MAX_CONCURRENT_CALLS;

  if (input.olderActiveCount >= maxPerUser) {
    return false;
  }

  return input.inFlightCalls + input.callsNeeded <= maxCalls;
}
