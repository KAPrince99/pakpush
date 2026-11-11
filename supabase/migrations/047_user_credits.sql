-- Credit wallets + append-only ledger.
-- Flat Lay: 2 credits/image. On-Model & Image Reference: 3 credits/image.

create table if not exists public.user_credit_wallets (
  user_id uuid primary key references public.users (id) on delete cascade,
  balance integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_credit_wallets_balance_nonnegative check (balance >= 0)
);

create table if not exists public.user_credit_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  delta integer not null,
  balance_after integer not null,
  reason text not null,
  tool text null,
  generation_id uuid null,
  image_slot text null,
  note text null,
  created_at timestamptz not null default now(),
  constraint user_credit_ledger_reason_check
    check (reason in ('starter_grant', 'generation_spend')),
  constraint user_credit_ledger_tool_check
    check (
      tool is null
      or tool in ('flat_lay', 'on_model', 'image_reference')
    ),
  constraint user_credit_ledger_delta_nonzero check (delta <> 0)
);

create unique index if not exists user_credit_ledger_generation_slot_uidx
  on public.user_credit_ledger (generation_id, tool, image_slot)
  where generation_id is not null and tool is not null and image_slot is not null;

create index if not exists user_credit_ledger_user_created_idx
  on public.user_credit_ledger (user_id, created_at desc);

alter table public.user_credit_wallets enable row level security;
alter table public.user_credit_ledger enable row level security;

drop policy if exists "user_credit_wallets_select_own" on public.user_credit_wallets;
create policy "user_credit_wallets_select_own"
  on public.user_credit_wallets for select
  using (
    user_id in (
      select id from public.users
      where clerk_id = auth.jwt() ->> 'sub'
    )
  );

drop policy if exists "user_credit_ledger_select_own" on public.user_credit_ledger;
create policy "user_credit_ledger_select_own"
  on public.user_credit_ledger for select
  using (
    user_id in (
      select id from public.users
      where clerk_id = auth.jwt() ->> 'sub'
    )
  );

-- Atomic debit. Idempotent when the same generation/tool/image_slot is charged again.
create or replace function public.debit_user_credits(
  p_user_id uuid,
  p_amount integer,
  p_tool text,
  p_generation_id uuid,
  p_image_slot text,
  p_note text default null
)
returns table (
  balance integer,
  ledger_id uuid,
  already_charged boolean
)
language plpgsql
security definer
set search_path = public
as $$
declare
  current_balance integer;
  existing_id uuid;
  new_balance integer;
  inserted_id uuid;
begin
  if p_amount is null or p_amount <= 0 then
    raise exception 'invalid_debit_amount' using errcode = 'P0001';
  end if;

  if p_tool is null or p_generation_id is null or p_image_slot is null then
    raise exception 'invalid_debit_target' using errcode = 'P0001';
  end if;

  select id into existing_id
  from public.user_credit_ledger
  where generation_id = p_generation_id
    and tool = p_tool
    and image_slot = p_image_slot
  limit 1;

  if existing_id is not null then
    select w.balance into current_balance
    from public.user_credit_wallets w
    where w.user_id = p_user_id;

    return query
    select coalesce(current_balance, 0), existing_id, true;
    return;
  end if;

  select w.balance into current_balance
  from public.user_credit_wallets w
  where w.user_id = p_user_id
  for update;

  if current_balance is null then
    raise exception 'wallet_missing' using errcode = 'P0001';
  end if;

  if current_balance < p_amount then
    raise exception 'insufficient_credits' using errcode = 'P0001';
  end if;

  new_balance := current_balance - p_amount;

  update public.user_credit_wallets
  set balance = new_balance, updated_at = now()
  where user_id = p_user_id;

  insert into public.user_credit_ledger (
    user_id,
    delta,
    balance_after,
    reason,
    tool,
    generation_id,
    image_slot,
    note
  )
  values (
    p_user_id,
    -p_amount,
    new_balance,
    'generation_spend',
    p_tool,
    p_generation_id,
    p_image_slot,
    p_note
  )
  returning id into inserted_id;

  return query select new_balance, inserted_id, false;
end;
$$;

revoke all on function public.debit_user_credits(uuid, integer, text, uuid, text, text) from public;
grant execute on function public.debit_user_credits(uuid, integer, text, uuid, text, text) to service_role;
