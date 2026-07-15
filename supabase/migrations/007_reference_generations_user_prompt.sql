-- Optional user direction for reference regenerations (and first runs).

alter table public.reference_generations
  add column if not exists user_prompt text;
