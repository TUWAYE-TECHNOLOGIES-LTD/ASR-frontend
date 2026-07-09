-- Tuwaye AI — Admin operations extensions
-- Adds account status/support notes and ensures suspended users fail access checks.

alter table public.profiles
  add column if not exists account_status text not null default 'active',
  add column if not exists support_notes text;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'profiles_account_status_check'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_account_status_check
      check (account_status in ('active', 'watchlist', 'suspended'));
  end if;
end$$;

create index if not exists profiles_account_status_idx
  on public.profiles (account_status);

do $$ begin
  drop policy if exists "Admins update payments" on public.payments;
end $$;

create policy "Admins update payments"
  on public.payments for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create or replace function public.user_has_access(check_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (
      select p.account_status <> 'suspended'
      from public.profiles p
      where p.id = check_user_id
    ),
    true
  )
  and (
    exists (
      select 1 from public.access_grants g
      where g.user_id = check_user_id and g.expires_at > now()
    )
    or exists (
      select 1 from public.subscriptions s
      where s.user_id = check_user_id
        and s.status in ('trialing', 'active')
        and (s.current_period_end is null or s.current_period_end > now())
    )
  );
$$;
