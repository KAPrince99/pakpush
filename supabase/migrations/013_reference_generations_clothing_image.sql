-- Optional uploaded top for reference try-on (replace shirt on locked pose).

alter table public.reference_generations
  add column if not exists clothing_image_url text;
