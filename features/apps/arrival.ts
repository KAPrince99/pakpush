import type { AppShowcaseSection } from "@/features/apps/showcase";
import { cn } from "@/lib/utils";

const MAX_ARRIVAL_STEP = 12;

let homeArrivalPlayed = false;

/** First Home visit in this tab plays the fade-in. Later visits skip it. */
export function homeArrivalPlayedOnClient() {
  return homeArrivalPlayed;
}

export function homeArrivalPlayedOnServer() {
  return false;
}

export function subscribeHomeArrival() {
  return () => undefined;
}

export function markHomeArrivalPlayed() {
  homeArrivalPlayed = true;
}

export function resetHomeArrivalPlayed() {
  homeArrivalPlayed = false;
}

export function arrivalClass(step: number) {
  const delay = Math.min(Math.max(step, 0), MAX_ARRIVAL_STEP);
  return cn("apps-arrive", delay > 0 && `apps-arrive-${delay}`);
}

export function buildArrivalSteps(sections: readonly AppShowcaseSection[]) {
  const steps = new Map<string, number>();
  let step = 1;

  for (const section of sections) {
    steps.set(`${section.id}-title`, step);
    for (const card of section.cards) {
      step += 1;
      steps.set(card.id, step);
    }
    step += 1;
  }

  steps.set("empty", 1);
  return steps;
}
