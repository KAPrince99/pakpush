-- Optional pre-generate note (Flat Lay, On-Model, Image Reference)
-- and background preset (Flat Lay + On-Model only).

alter table public.flat_lay_generations
  add column if not exists generation_note text,
  add column if not exists background_preset text;

comment on column public.flat_lay_generations.generation_note is
  'Optional user direction applied at generate time.';
comment on column public.flat_lay_generations.background_preset is
  'Studio backdrop preset: white | soft_grey | ivory | soft_black.';

alter table public.on_model_generations
  add column if not exists generation_note text,
  add column if not exists background_preset text;

comment on column public.on_model_generations.generation_note is
  'Optional user direction applied at generate time.';
comment on column public.on_model_generations.background_preset is
  'Studio backdrop preset: white | soft_grey | ivory | soft_black.';

alter table public.image_reference_generations
  add column if not exists generation_note text;

comment on column public.image_reference_generations.generation_note is
  'Optional user direction applied at generate time.';
