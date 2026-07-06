import {
  DUMMY_GENERATION_OUTPUTS,
  type GenerationOutput,
} from "@/features/generations/constants";
import type { Generation } from "@/types/generation";

export function getGenerationOutputs(
  generation: Generation | undefined,
): GenerationOutput[] {
  if (
    !generation ||
    generation.status !== "completed" ||
    !generation.output_url
  ) {
    return [];
  }

  // Dummy placeholder outputs are served from /dummy and mock multiple angles.
  if (generation.output_url.startsWith("/dummy/")) {
    return DUMMY_GENERATION_OUTPUTS;
  }

  return [
    {
      angle: "front",
      label: "Front",
      url: generation.output_url,
    },
  ];
}

export function getGenerationOutputByAngle(
  generation: Generation | undefined,
  angle: GenerationOutput["angle"],
): GenerationOutput | undefined {
  return getGenerationOutputs(generation).find((output) => output.angle === angle);
}
