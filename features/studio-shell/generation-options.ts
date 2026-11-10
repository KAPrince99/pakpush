export const STUDIO_GENERATION_NOTE_MAX_LENGTH = 500;

export const STUDIO_BACKGROUND_PRESET_IDS = [
  "white",
  "soft_grey",
  "ivory",
  "terracotta",
  "soft_black",
] as const;

export type StudioBackgroundPreset =
  (typeof STUDIO_BACKGROUND_PRESET_IDS)[number];

export const STUDIO_BACKGROUND_PRESETS: ReadonlyArray<{
  id: StudioBackgroundPreset;
  label: string;
  /** Short phrase injected into studio background instructions. */
  promptPhrase: string;
  /** Swatch color for session / picker UI. */
  swatch: string;
}> = [
  {
    id: "white",
    label: "White",
    promptPhrase: "pure white",
    swatch: "#ffffff",
  },
  {
    id: "soft_grey",
    label: "Soft grey",
    promptPhrase: "soft light grey",
    swatch: "#d8d8d8",
  },
  {
    id: "ivory",
    label: "Ivory",
    promptPhrase: "warm ivory-cream",
    swatch: "#f3ede3",
  },
  {
    id: "terracotta",
    label: "Terracotta",
    promptPhrase: "warm burnt-orange terracotta earth",
    swatch: "#a34f25",
  },
  {
    id: "soft_black",
    label: "Soft black",
    promptPhrase: "soft near-black charcoal",
    swatch: "#2c2c2c",
  },
];

export const DEFAULT_FLAT_LAY_BACKGROUND_PRESET: StudioBackgroundPreset =
  "white";
export const DEFAULT_ON_MODEL_BACKGROUND_PRESET: StudioBackgroundPreset =
  "ivory";

export function getStudioBackgroundPreset(
  value: string | null | undefined,
  fallback: StudioBackgroundPreset,
): StudioBackgroundPreset {
  if (
    value &&
    (STUDIO_BACKGROUND_PRESET_IDS as readonly string[]).includes(value)
  ) {
    return value as StudioBackgroundPreset;
  }

  return fallback;
}

export function getStudioBackgroundPromptPhrase(
  preset: StudioBackgroundPreset,
): string {
  return (
    STUDIO_BACKGROUND_PRESETS.find((item) => item.id === preset)?.promptPhrase ??
    STUDIO_BACKGROUND_PRESETS[0]!.promptPhrase
  );
}

export function getStudioBackgroundPresetMeta(
  preset: StudioBackgroundPreset,
): (typeof STUDIO_BACKGROUND_PRESETS)[number] {
  return (
    STUDIO_BACKGROUND_PRESETS.find((item) => item.id === preset) ??
    STUDIO_BACKGROUND_PRESETS[0]!
  );
}

/** Prefer refine text after generate; fall back to the setup note. */
export function resolveStudioGenerationNote(
  changePrompt: string,
  generationNote: string,
) {
  return changePrompt.trim() || generationNote.trim();
}

/** Returns null when empty so callers can omit the block. */
export function formatStudioGenerationNote(
  note: string | null | undefined,
): string | null {
  const trimmed = note?.trim();
  if (!trimmed) {
    return null;
  }

  return `User notes (apply only when they do not change product identity, logos, colors, materials, or design details): ${trimmed}`;
}
