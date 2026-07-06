export type GenerationMode = "dummy" | "live";

export function getGenerationMode(): GenerationMode {
  return process.env.GENERATION_MODE === "live" ? "live" : "dummy";
}
