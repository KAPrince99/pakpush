-- On-Model lifestyle scene backgrounds (curated catalog ids).
-- Plain studio colors keep using background_preset.
-- Brand can store an On-Model-only scene default separately from plain.

alter table public.on_model_generations
  add column if not exists background_scene_id text;

comment on column public.on_model_generations.background_scene_id is
  'Curated On-Model lifestyle background scene id. When set, used instead of background_preset.';

alter table public.user_brand_settings
  add column if not exists on_model_background_scene_id text;

comment on column public.user_brand_settings.on_model_background_scene_id is
  'House default On-Model lifestyle scene id. Null means use plain background_preset for On-Model.';
