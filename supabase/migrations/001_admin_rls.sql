-- Tuwaye AI — Admin RLS Policies and helper functions
-- Run this migration to add admin columns, index, helper function, policies, and audit logs.

-- 1. Extend profiles for roles
alter table public.profiles
  add column if not exists role text not null default 'patient'
    check (role in ('patient', 'therapist', 'guardian', 'admin')),
  add column if not exists is_admin boolean not null default false;

create index if not exists profiles_is_admin_idx
  on public.profiles (is_admin)
  where is_admin = true;

-- 2. Helper is_admin() function
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select is_admin from public.profiles where id = auth.uid()),
    false
  );
$$;

-- 3. Admin RLS on tables
create policy "Admins read all practice sessions"
  on public.practice_sessions for select
  to authenticated
  using (public.is_admin());

create policy "Admins read all speech recordings"
  on public.speech_recordings for select
  to authenticated
  using (public.is_admin());

create policy "Admins read all profiles"
  on public.profiles for select
  to authenticated
  using (public.is_admin());

create policy "Admins update profiles"
  on public.profiles for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 4. Admin storage access for speech audio
create policy "Admins read all speech audio"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'speech-recordings'
    and public.is_admin()
  );

-- 5. Audit log table
create table if not exists public.admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references auth.users (id),
  action text not null,
  target_type text,
  target_id text,
  metadata jsonb default '{}',
  created_at timestamptz default now()
);

alter table public.admin_audit_log enable row level security;

create policy "Admins insert audit log"
  on public.admin_audit_log for insert
  to authenticated
  with check (public.is_admin());

create policy "Admins read audit log"
  on public.admin_audit_log for select
  to authenticated
  using (public.is_admin());
