import type {
  StudioTourCompletionContent,
  StudioTourSpotlightStepConfig,
} from "@/features/studio-tour/types";

export const BUFFER_POST_TOUR_STORAGE_KEY =
  "pakstudios.buffer-post.tour.completed";

export type BufferPostTourSpotlightStep =
  | "images"
  | "channels"
  | "customise"
  | "caption"
  | "timing"
  | "actions";

export const BUFFER_POST_TOUR_STEP_ORDER: readonly BufferPostTourSpotlightStep[] =
  ["images", "channels", "customise", "caption", "timing", "actions"];

export const BUFFER_POST_TOUR_COMPLETION: StudioTourCompletionContent = {
  title: "You are all set",
};

export const BUFFER_POST_TOUR_STEPS: Record<
  BufferPostTourSpotlightStep,
  StudioTourSpotlightStepConfig
> = {
  images: {
    targetId: "buffer-post-editor-images",
    title: "Review your images",
    body: "These are the photos you’ll post. Add, remove, or reorder before you publish.",
    actionLabel: "Got it",
  },
  channels: {
    targetId: "buffer-post-editor-channels",
    title: "Choose channels",
    body: "Select which connected accounts should receive this post.",
    actionLabel: "Got it",
    preferSide: true,
  },
  customise: {
    targetId: "buffer-post-editor-customise",
    title: "Customise each channel",
    body: "Turn this on to write a different caption or details for each selected channel.",
    actionLabel: "Got it",
    preferSide: true,
  },
  caption: {
    targetId: "buffer-post-editor-caption",
    title: "Write a caption",
    body: "Add the caption for your post. You can customise per channel if needed.",
    actionLabel: "Got it",
    preferSide: true,
  },
  timing: {
    targetId: "buffer-post-editor-timing",
    title: "Pick when to post",
    body: "Post now for instant publish, or schedule a time.",
    actionLabel: "Got it",
    preferSide: true,
  },
  actions: {
    targetId: "buffer-post-editor-actions",
    title: "Save or publish",
    body: "Save as draft to finish later, or publish with Post now / Schedule.",
    actionLabel: "Got it",
    preferSide: true,
  },
};
