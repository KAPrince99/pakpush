export const GENERATIONS_BUCKET = "generations";

export const GENERATION_STATUSES = [
  "pending",
  "processing",
  "completed",
  "failed",
] as const;

export const MODEL_SOURCES = ["preset", "upload"] as const;

export const GENERATION_LIST_DEFAULT_LIMIT = 20;

export const GENERATION_POLL_INTERVAL_MS = 2500;

export const DUMMY_GENERATION_DELAY_MS = 1500;

export const GENERATION_ANGLES = ["front", "side", "back"] as const;

export type GenerationAngle = (typeof GENERATION_ANGLES)[number];

export type GenerationOutput = {
  angle: GenerationAngle;
  label: string;
  url: string;
};

export const DUMMY_GENERATION_OUTPUTS: GenerationOutput[] = [
  { angle: "front", label: "Front", url: "/dummy/front.jpeg" },
  { angle: "side", label: "Side", url: "/dummy/side.jpeg" },
  { angle: "back", label: "Back", url: "/dummy/back.jpeg" },
];

export const DEFAULT_GENERATION_ANGLE: GenerationAngle = "front";
