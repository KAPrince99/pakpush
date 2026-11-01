export const STUDIO_GENERATE_STAGES = [
  "preparing",
  "generating",
  "saving",
] as const;

export type StudioGenerateStage = (typeof STUDIO_GENERATE_STAGES)[number];

/** Each stage owns a band. None of them reach a full bar. */
const FILL_RANGE: Record<StudioGenerateStage, readonly [number, number]> = {
  preparing: [0.04, 0.16],
  generating: [0.16, 0.82],
  saving: [0.82, 0.94],
};

export function studioGenerateFillWidth(
  stage: StudioGenerateStage,
  elapsedMs: number,
  durationMs: number,
) {
  const [from, to] = FILL_RANGE[stage];
  const tau = Math.max(durationMs, 1) * 0.5;
  const t = 1 - Math.exp(-Math.max(elapsedMs, 0) / tau);

  return from + (to - from) * t;
}
