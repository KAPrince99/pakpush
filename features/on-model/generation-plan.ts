import type { OnModelGeneration } from "@/types/on-model-generation";

type OnModelViewState = Pick<
  OnModelGeneration,
  "output_url" | "output_back_url" | "output_choice"
>;

export type OnModelViewPlan = {
  generateFront: boolean;
  generateBack: boolean;
};

export function planOnModelViews(generation: OnModelViewState): OnModelViewPlan {
  return {
    generateFront: !generation.output_url,
    generateBack:
      generation.output_choice === "front_and_back" && !generation.output_back_url,
  };
}

export function isOnModelGenerationReady(generation: OnModelViewState) {
  if (!generation.output_url) {
    return false;
  }

  if (generation.output_choice === "front_and_back") {
    return Boolean(generation.output_back_url);
  }

  return true;
}
