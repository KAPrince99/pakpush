import { STUDIO_TOUR_POST_STEP } from "@/features/studio-tour/constants";
import type {
  StudioTourSpotlightStepConfig,
  StudioTourWelcomeContent,
} from "@/features/studio-tour/types";

export const IMAGE_REFERENCE_TOUR_STORAGE_KEY =
  "pakstudios.image-reference.tour.completed";

export type ImageReferenceTourSpotlightStep =
  | "reference"
  | "model"
  | "top"
  | "bottom"
  | "prompt"
  | "preview"
  | "generate"
  | "post";

export const IMAGE_REFERENCE_TOUR_WELCOME: StudioTourWelcomeContent = {
  title: "Image Reference Studio",
  tagline: "Lock a fashion photo’s scene and dress the person in your garments.",
  body: "Upload a reference photo, add top and bottom garments, optionally choose a model, and generate a new look that keeps the original scene.",
  imageSrc: "/apps/showcase/image-reference-welcome.jpg",
  imageAlt: "Example image reference look at a market stall",
  capabilitiesTitle: "What you can do",
  capabilities: [
    "Upload a fashion reference photo (try presets)",
    "Add top and bottom garments (try presets)",
    "Optionally swap in a different model",
    "Generate a look that keeps the original scene",
  ],
  actionLabel: "Understood",
};

export const IMAGE_REFERENCE_TOUR_STEPS: Record<
  ImageReferenceTourSpotlightStep,
  StudioTourSpotlightStepConfig
> = {
  reference: {
    targetId: "image-reference-editor-reference",
    title: "Upload a reference",
    body: "Add the fashion photo whose scene you want to keep — try a preset or upload from your device.",
    actionLabel: "Got it",
  },
  model: {
    targetId: "image-reference-editor-model",
    title: "Choose a model",
    body: "Optional: pick a preset model or upload your own to change the person in the scene.",
    actionLabel: "Got it",
  },
  top: {
    targetId: "image-reference-editor-top",
    title: "Add a top",
    body: "Add a top with one photo — try a preset or upload from your device.",
    actionLabel: "Got it",
  },
  bottom: {
    targetId: "image-reference-editor-bottom",
    title: "Add a bottom",
    body: "Add a bottom with one photo — try a preset or upload from your device.",
    actionLabel: "Got it",
  },
  prompt: {
    targetId: "image-reference-generation-note",
    title: "Describe what you want",
    body: "Optional: add a short note about styling or framing.",
    actionLabel: "Got it",
    preferSide: true,
  },
  preview: {
    targetId: "image-reference-session-items",
    title: "Preview",
    body: "These are the items you’ve selected. Check them here before you generate.",
    actionLabel: "Got it",
  },
  generate: {
    targetId: "image-reference-editor-generate",
    title: "Generate your look",
    body: "When you're ready, hit Generate to create your image reference look.",
    actionLabel: "Got it",
    preferSide: true,
  },
  post: STUDIO_TOUR_POST_STEP,
};
