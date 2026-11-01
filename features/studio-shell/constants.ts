export const STUDIO_VIEWS = [
  { id: "studio", label: "Studio" },
  { id: "results", label: "Results" },
] as const;

export type StudioView = (typeof STUDIO_VIEWS)[number]["id"];

export type StudioEditorPanel = "result" | "settings";

export const STUDIO_EDIT_SETTINGS_LABEL = "Edit chosen settings";

export const STUDIO_BACK_TO_RESULT_LABEL = "Back to result";

export const STUDIO_PROJECT_FALLBACK_NAME = "Project Name";

/** Shared buttons and fields fade when disabled. Generation keeps them at full color. */
export const STUDIO_LOCKED_CONTROL_CLASS = "disabled:opacity-100";
