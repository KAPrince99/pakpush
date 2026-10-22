export const OUTFIT_REFERENCE_VIEWS = [
  {
    id: "studio",
    label: "Studio",
    description: "Set the photo, model, and clothes",
  },
  {
    id: "results",
    label: "Results",
    description: "Review the generated photo",
  },
] as const;

export type OutfitReferenceView = (typeof OUTFIT_REFERENCE_VIEWS)[number]["id"];

export const DEFAULT_OUTFIT_REFERENCE_VIEW: OutfitReferenceView = "studio";

export const OUTFIT_MODEL_IDS = [
  "amani",
  "sade",
  "ayo",
  "diego",
  "ren",
  "iris",
] as const;

export const OUTFIT_SESSION_TITLE = "Project name";

export const OUTFIT_SESSION_NEW_LABEL = "New project";
