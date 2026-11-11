import { STUDIO_TOUR_POST_STEP } from "@/features/studio-tour/constants";
import type {
  StudioTourSpotlightStepConfig,
  StudioTourWelcomeContent,
} from "@/features/studio-tour/types";

export const ON_MODEL_TOUR_STORAGE_KEY = "pakstudios.on-model.tour.completed";

export type OnModelTourSpotlightStep =
  | "model"
  | "top"
  | "bottom"
  | "background"
  | "prompt"
  | "preview"
  | "generate"
  | "post";

export const ON_MODEL_TOUR_WELCOME: StudioTourWelcomeContent = {
  title: "On-Model Studio",
  tagline: "Dress a model with your garments and generate catalogue-ready looks.",
  body: "Choose a model, add top and/or bottom garments, pick a background, and generate polished on-model images in seconds.",
  imageSrc: "/apps/showcase/on-model-welcome-v3.jpg",
  imageAlt: "Example on-model catalogue look",
  capabilitiesTitle: "What you can do",
  capabilities: [
    "Pick a preset model or upload your own",
    "Add top and bottom garments (try presets)",
    "Choose a studio background",
    "Generate front or front + back looks",
  ],
  actionLabel: "Understood",
};

export const ON_MODEL_TOUR_STEPS: Record<
  OnModelTourSpotlightStep,
  StudioTourSpotlightStepConfig
> = {
  model: {
    targetId: "on-model-editor-model",
    title: "Choose a model",
    body: "Open Choose model and pick a preset, or upload your own model photo.",
    actionLabel: "Got it",
  },
  top: {
    targetId: "on-model-editor-top",
    title: "Add a top",
    body: "Add a top with one photo — try a preset or upload from your device.",
    actionLabel: "Got it",
  },
  bottom: {
    targetId: "on-model-editor-bottom",
    title: "Add a bottom",
    body: "Add a bottom with one photo — try a preset or upload from your device.",
    actionLabel: "Got it",
  },
  background: {
    targetId: "on-model-editor-background",
    title: "Choose a background",
    body: "Open Select Background and pick a studio backdrop for your look.",
    actionLabel: "Got it",
  },
  prompt: {
    targetId: "on-model-generation-note",
    title: "Describe what you want",
    body: "Optional: add a short note about styling or framing.",
    actionLabel: "Got it",
    preferSide: true,
  },
  preview: {
    targetId: "on-model-session-items",
    title: "Preview",
    body: "These are the items you’ve selected. Check them here before you generate.",
    actionLabel: "Got it",
  },
  generate: {
    targetId: "on-model-editor-generate",
    title: "Generate your look",
    body: "When you're ready, hit Generate to create your on-model image.",
    actionLabel: "Got it",
    preferSide: true,
  },
  post: STUDIO_TOUR_POST_STEP,
};
