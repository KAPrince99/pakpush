export const IMAGE_REFERENCE_GENERATION_COLUMNS =
  "id, user_id, project_id, reference_image_url, model_ref, model_source, model_image_url, top_front_url, top_back_url, bottom_front_url, bottom_back_url, status, stage, output_url, error, error_code, generation_note, created_at, updated_at, completed_at";

export function nowIso() {
  return new Date().toISOString();
}
