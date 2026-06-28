export type GenerationMode = "dummy" | "live";

export function getGenerationMode(): GenerationMode {
  return process.env.GENERATION_MODE === "live" ? "live" : "dummy";
}

export function getClientGenerationMode(): GenerationMode {
  return process.env.NEXT_PUBLIC_GENERATION_MODE === "live" ? "live" : "dummy";
}

export function isDummyGenerationMode() {
  return getGenerationMode() === "dummy";
}

export function isClientDummyGenerationMode() {
  return getClientGenerationMode() === "dummy";
}
