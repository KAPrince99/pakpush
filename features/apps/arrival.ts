import type { AppCatalogItem } from "@/features/apps/constants";
import { cn } from "@/lib/utils";

const MAX_ARRIVAL_STEP = 12;

export function arrivalClass(step: number) {
  const delay = Math.min(Math.max(step, 0), MAX_ARRIVAL_STEP);
  return cn("apps-arrive", delay > 0 && `apps-arrive-${delay}`);
}

export function buildArrivalSteps(
  generationApps: readonly AppCatalogItem[],
  careerApps: readonly AppCatalogItem[],
) {
  const steps = new Map<string, number>();
  let step = 1;

  steps.set("generation-title", step);
  for (const app of generationApps) {
    step += 1;
    steps.set(app.id, step);
  }
  if (generationApps.length > 0) step += 1;

  steps.set("career-title", step);
  for (const app of careerApps) {
    step += 1;
    steps.set(app.id, step);
  }

  steps.set("empty", 1);
  return steps;
}
