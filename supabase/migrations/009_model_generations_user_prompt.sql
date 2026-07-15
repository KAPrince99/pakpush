-- Optional user direction for model generation (first run + regenerate).

alter table public.model_generations
  add column if not exists user_prompt text;
