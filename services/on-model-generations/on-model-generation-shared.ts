export const ON_MODEL_GENERATION_COLUMNS =
  "id, user_id, project_id, model_ref, model_source, model_image_url, top_front_url, top_back_url, bottom_front_url, bottom_back_url, status, stage, output_url, output_back_url, output_choice, error, error_code, generation_note, background_preset, background_scene_id, created_at, updated_at, completed_at";

export function nowIso() {
  return new Date().toISOString();
}
