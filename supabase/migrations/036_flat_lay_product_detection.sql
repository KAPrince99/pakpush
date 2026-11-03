-- Flat Lay V2: product detection stage + metadata on existing jobs.

alter type public.flat_lay_generation_stage
  add value if not exists 'detecting' after 'preparing';

alter type public.flat_lay_generation_error_code
  add value if not exists 'detection';

alter table public.flat_lay_generations
  add column if not exists product_category text,
  add column if not exists product_type text,
  add column if not exists recommended_presentation text,
  add column if not exists detection_confidence numeric,
  add column if not exists detection_json jsonb;

comment on column public.flat_lay_generations.product_category is
  'Controlled product category from vision detection (clothing, shoes, …, other).';

comment on column public.flat_lay_generations.product_type is
  'Short free-text product label from vision detection.';

comment on column public.flat_lay_generations.recommended_presentation is
  'Presentation hint from vision detection for prompt building.';

comment on column public.flat_lay_generations.detection_confidence is
  'Vision detection confidence from 0 to 1.';

comment on column public.flat_lay_generations.detection_json is
  'Full structured detection payload for debugging.';
