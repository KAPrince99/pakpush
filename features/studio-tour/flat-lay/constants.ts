import { STUDIO_TOUR_POST_STEP } from "@/features/studio-tour/constants";
import type {
  StudioTourSpotlightStepConfig,
  StudioTourWelcomeContent,
} from "@/features/studio-tour/types";

export const FLAT_LAY_TOUR_STORAGE_KEY = "pakstudios.flat-lay.tour.completed";

export type FlatLayTourSpotlightStep =
  | "upload"
  | "background"
  | "prompt"
  | "preview"
  | "generate"
  | "post";

export const FLAT_LAY_TOUR_WELCOME: StudioTourWelcomeContent = {
  title: "Flat Lay Studio",
  tagline: "Turn product photos into clean, ready-to-sell flat lays.",
  body: "Upload any product shot and shape the final look. Choose a background, add an optional note, and generate ecommerce-ready images in seconds.",
  imageSrc: "/apps/showcase/flat-lay-1-result.jpg",
  imageAlt: "Example flat lay of a jacket",
  capabilitiesTitle: "What you can do",
  capabilities: [
    "Upload one or more product photos",
    "Pick a studio background for the scene",
    "Add an optional description for styling",
    "Generate a polished flat lay in one click",
  ],
  actionLabel: "Understood",
};

export const FLAT_LAY_TOUR_STEPS: Record<
  FlatLayTourSpotlightStep,
  StudioTourSpotlightStepConfig
> = {
  upload: {
    targetId: "flat-lay-editor-product",
    title: "Upload your product",
    body: "Add 1–4 product photos here, or try a sample photo to learn the flow. Upload at least one photo to continue.",
    actionLabel: "Got it",
  },
  background: {
    targetId: "flat-lay-editor-background",
    title: "Choose a background",
    body: "Open Select Background and pick a studio backdrop for your flat lay.",
    actionLabel: "Got it",
  },
  prompt: {
    targetId: "flat-lay-generation-note",
    title: "Describe what you want",
    body: "Optional: add a short note about styling or framing.",
    actionLabel: "Got it",
    preferSide: true,
  },
  preview: {
    targetId: "flat-lay-session-items",
    title: "Preview",
    body: "These are the items you’ve selected. Check them here before you generate.",
    actionLabel: "Got it",
  },
  generate: {
    targetId: "flat-lay-editor-generate",
    title: "Generate your flat lay",
    body: "When you're ready, hit Generate to create your image.",
    actionLabel: "Got it",
    preferSide: true,
  },
  post: STUDIO_TOUR_POST_STEP,
};
