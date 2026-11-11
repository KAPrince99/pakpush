import type { StudioTourSpotlightStepConfig } from "@/features/studio-tour/types";

export const STUDIO_TOUR_START_DELAY_MS = 1000;
export const STUDIO_TOUR_EXIT_MS = 200;
/** Wait after first generate before spotlighting Post to socials. */
export const STUDIO_TOUR_POST_DELAY_MS = 2000;

/** When false, welcome + spotlight only show until the user completes or skips once. */
export const STUDIO_TOUR_FORCE_SHOW = false;

/** Shared Post to socials toolbar control — spotlight target after first generate. */
export const STUDIO_TOUR_POST_TARGET_ID = "studio-toolbar-post-to-socials";

export const STUDIO_TOUR_POST_STEP: StudioTourSpotlightStepConfig = {
  targetId: STUDIO_TOUR_POST_TARGET_ID,
  title: "Post to socials",
  body: "Your image is ready. Hit Post to socials to prepare a caption and publish or schedule it.",
  actionLabel: "Got it",
  preferSide: true,
};
