export const VIRTUAL_TRY_ON_GENERATION_COLUMNS =
  "id, user_id, project_id, status, stage, model_source, model_ref, model_image_url, product_source, product_ref, product_image_url, clothing_image_url, output_url, error, error_code, generation_note, created_at, updated_at, completed_at";

export function nowIso() {
  return new Date().toISOString();
}
