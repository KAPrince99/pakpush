import {
  DUMMY_GENERATION_OUTPUTS,
  type GenerationOutput,
} from "@/features/generations/constants";
import { isClientDummyGenerationMode } from "@/lib/generations/mode";
import type { Generation } from "@/types/generation";

export function getGenerationOutputs(
  generation: Generation | undefined,
): GenerationOutput[] {
  if (!generation || generation.status !== "completed") {
    return [];
  }

  if (isClientDummyGenerationMode()) {
    return DUMMY_GENERATION_OUTPUTS;
  }

  if (generation.output_url) {
    return [
      {
        angle: "front",
        label: "Front",
        url: generation.output_url,
      },
    ];
  }

  return [];
}

export function getGenerationOutputByAngle(
  generation: Generation | undefined,
  angle: GenerationOutput["angle"],
): GenerationOutput | undefined {
  return getGenerationOutputs(generation).find((output) => output.angle === angle);
}
