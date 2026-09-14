-- Remove ApplyAI tables and enums.

do $$ begin
  drop table if exists public.apply_documents cascade;
  drop table if exists public.apply_job_analyses cascade;
  drop table if exists public.apply_applications cascade;
  drop table if exists public.apply_jobs cascade;
  drop table if exists public.apply_certifications cascade;
  drop table if exists public.apply_education cascade;
  drop table if exists public.apply_skills cascade;
  drop table if exists public.apply_projects cascade;
  drop table if exists public.apply_experiences cascade;
  drop table if exists public.apply_profiles cascade;
  drop type if exists public.apply_document_kind;
  drop type if exists public.apply_application_status;
  drop type if exists public.apply_skill_category;
end $$;
