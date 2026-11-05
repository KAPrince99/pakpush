-- Allow any single garment view (top/bottom × front/back) without requiring
-- the matching front when only a back is uploaded.

alter table public.on_model_generations
  drop constraint if exists on_model_generations_top_back_requires_front;

alter table public.on_model_generations
  drop constraint if exists on_model_generations_bottom_back_requires_front;
