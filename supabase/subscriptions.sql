-- Tuwaye AI — Subscriptions table
-- Run this in your Supabase SQL Editor (Dashboard → SQL Editor → New query)

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  plan_type text not null check (plan_type in ('individual', 'organisation')),
  provider text not null check (provider in ('mtn', 'airtel')),
  transaction_id text,
  status text not null default 'active' check (status in ('active', 'revoked', 'expired')),
  unlocked_at timestamptz not null default now(),
  expires_at timestamptz,             -- null = lifetime / one-time purchase
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Only one active subscription per user
create unique index if not exists subscriptions_user_active
  on public.subscriptions (user_id)
  where status = 'active';

create index if not exists subscriptions_user_id
  on public.subscriptions (user_id);

alter table public.subscriptions enable row level security;

-- Users can read their own subscription
create policy "Users can read own subscription"
  on public.subscriptions for select
  using (auth.uid() = user_id);

-- Users can insert their own subscription
create policy "Users can insert own subscription"
  on public.subscriptions for insert
  with check (auth.uid() = user_id);

-- Users can update their own subscription
create policy "Users can update own subscription"
  on public.subscriptions for update
  using (auth.uid() = user_id);

-- Auto-update updated_at timestamp
create or replace function public.handle_subscription_updated()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists on_subscription_updated on public.subscriptions;
create trigger on_subscription_updated
  before update on public.subscriptions
  for each row execute procedure public.handle_subscription_updated();
