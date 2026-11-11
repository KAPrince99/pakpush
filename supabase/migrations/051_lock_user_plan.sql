-- Plan is server-managed only. Clients can update their own users row
-- (RLS users_update_own) but must not self-promote to Pro.

create or replace function public.prevent_client_plan_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'UPDATE'
    and old.plan is distinct from new.plan
    and coalesce(auth.role(), '') <> 'service_role'
  then
    raise exception 'plan_change_forbidden' using errcode = 'P0001';
  end if;

  return new;
end;
$$;

drop trigger if exists users_prevent_client_plan_change on public.users;

create trigger users_prevent_client_plan_change
  before update of plan on public.users
  for each row
  execute function public.prevent_client_plan_change();
