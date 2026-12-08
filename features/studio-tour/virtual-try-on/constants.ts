import { STUDIO_TOUR_POST_STEP } from "@/features/studio-tour/constants";
import type {
  StudioTourSpotlightStepConfig,
  StudioTourWelcomeContent,
} from "@/features/studio-tour/types";

export const VIRTUAL_TRY_ON_TOUR_STORAGE_KEY =
  "pakstudios.virtual-try-on.tour.completed";

export type VirtualTryOnTourSpotlightStep =
  | "photo"
  | "product"
  | "prompt"
  | "preview"
  | "generate"
  | "post";

export const VIRTUAL_TRY_ON_TOUR_WELCOME: StudioTourWelcomeContent = {
  title: "Virtual Try-On Studio",
  tagline: "Put glasses on a photo and generate campaign-quality shots.",
  body: "Upload a photo of the person, pick glasses from the catalog or upload your own, and generate a realistic try-on.",
  imageSrc: "/landing/hero.png",
  imageAlt: "Campaign try-on with mirrored orange sports glasses",
  capabilitiesTitle: "What you can do",
  capabilities: [
    "Upload the photo you want to place glasses on",
    "Pick catalog glasses or upload a custom pair",
    "Generate a campaign-quality try-on photo",
  ],
  actionLabel: "Understood",
};

export const VIRTUAL_TRY_ON_TOUR_STEPS: Record<
  VirtualTryOnTourSpotlightStep,
  StudioTourSpotlightStepConfig
> = {
  photo: {
    targetId: "virtual-try-on-editor-photo",
    title: "Upload a photo",
    body: "Add a clear front-facing photo of the person who will wear the glasses.",
    actionLabel: "Got it",
  },
  product: {
    targetId: "virtual-try-on-editor-product",
    title: "Choose glasses",
    body: "Select glasses from the catalog or upload a front photo of your own pair.",
    actionLabel: "Got it",
  },
  prompt: {
    targetId: "virtual-try-on-generation-note",
    title: "Describe what you want",
    body: "Optional: add a short note about styling or framing.",
    actionLabel: "Got it",
    preferSide: true,
  },
  preview: {
    targetId: "virtual-try-on-session-items",
    title: "Preview",
    body: "These are the items you’ve selected. Check them here before you generate.",
    actionLabel: "Got it",
  },
  generate: {
    targetId: "virtual-try-on-editor-generate",
    title: "Generate your try-on",
    body: "When you're ready, hit Generate to create your virtual try-on photo.",
    actionLabel: "Got it",
    preferSide: true,
  },
  post: STUDIO_TOUR_POST_STEP,
};
