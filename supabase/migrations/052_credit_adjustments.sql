-- Phase 2: manual credit adjustments and refunds (service_role only).
-- Adjustments change available balance and write an append-only ledger row.
-- generation_spend remains the only reason that counts toward "spent".

alter table public.user_credit_ledger
  add column if not exists actor_id text;

alter table public.user_credit_ledger
  drop constraint if exists user_credit_ledger_reason_check;

alter table public.user_credit_ledger
  add constraint user_credit_ledger_reason_check
    check (
      reason in (
        'starter_grant',
        'monthly_reset',
        'reservation_hold',
        'reservation_release',
        'generation_spend',
        'adjustment',
        'refund'
      )
    );

create or replace function public.adjust_user_credits(
  p_user_id uuid,
  p_delta integer,
  p_reason text,
  p_note text,
  p_actor_id text,
  p_period_key text default null
)
returns table (
  balance integer,
  ledger_id uuid
)
language plpgsql
security definer
set search_path = public
as $$
declare
  period text;
  wallet public.user_credit_wallets%rowtype;
  new_balance integer;
  inserted_id uuid;
begin
  if p_user_id is null then
    raise exception 'invalid_user' using errcode = 'P0001';
  end if;

  if p_delta is null or p_delta = 0 then
    raise exception 'invalid_adjust_delta' using errcode = 'P0001';
  end if;

  if p_reason is null or p_reason not in ('adjustment', 'refund') then
    raise exception 'invalid_adjust_reason' using errcode = 'P0001';
  end if;

  if p_reason = 'refund' and p_delta <= 0 then
    raise exception 'invalid_refund_delta' using errcode = 'P0001';
  end if;

  if p_note is null or length(trim(p_note)) = 0 then
    raise exception 'invalid_adjust_note' using errcode = 'P0001';
  end if;

  if p_actor_id is null or length(trim(p_actor_id)) = 0 then
    raise exception 'invalid_adjust_actor' using errcode = 'P0001';
  end if;

  period := coalesce(
    nullif(trim(p_period_key), ''),
    to_char(timezone('utc', now()), 'YYYY-MM')
  );

  perform public.ensure_credit_period(p_user_id, period, 20);

  select * into wallet
  from public.user_credit_wallets
  where user_id = p_user_id
  for update;

  if not found then
    raise exception 'wallet_missing' using errcode = 'P0001';
  end if;

  new_balance := wallet.balance + p_delta;

  if new_balance < 0 then
    raise exception 'insufficient_credits' using errcode = 'P0001';
  end if;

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
    note,
    period_key,
    actor_id
  )
  values (
    p_user_id,
    p_delta,
    new_balance,
    p_reason,
    null,
    null,
    null,
    trim(p_note),
    period,
    trim(p_actor_id)
  )
  returning id into inserted_id;

  return query select new_balance, inserted_id;
end;
$$;

revoke all on function public.adjust_user_credits(uuid, integer, text, text, text, text) from public;
grant execute on function public.adjust_user_credits(uuid, integer, text, text, text, text) to service_role;
