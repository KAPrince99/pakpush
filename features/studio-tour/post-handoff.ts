import { STUDIO_TOUR_EXIT_MS } from "@/features/studio-tour/constants";

let pendingDelayMs = 0;

/** Arm a short delay so Post sheet/guide opens after the tour tip exits. */
export function armStudioTourPostHandoff(delayMs = STUDIO_TOUR_EXIT_MS) {
  pendingDelayMs = delayMs;
}

/** Consume and clear any armed post-open delay (0 when not from the tour). */
export function takeStudioTourPostHandoffDelay() {
  const delayMs = pendingDelayMs;
  pendingDelayMs = 0;
  return delayMs;
}
