-- Free / Pro plans. Existing + new users default to free.
-- Free: 20 credits per UTC month (hard reset). Pro: unlimited (app skips checks).

alter table public.users
  add column if not exists plan text;

update public.users
set plan = 'free'
where plan is null;

alter table public.users
  alter column plan set default 'free';

alter table public.users
  alter column plan set not null;

alter table public.users
  drop constraint if exists users_plan_check;

alter table public.users
  add constraint users_plan_check check (plan in ('free', 'pro'));

alter table public.user_credit_wallets
  add column if not exists period_key text;

alter table public.user_credit_ledger
  drop constraint if exists user_credit_ledger_reason_check;

alter table public.user_credit_ledger
  add constraint user_credit_ledger_reason_check
    check (reason in ('starter_grant', 'generation_spend', 'monthly_reset'));
