-- Run in Supabase SQL Editor if profile updates fail silently (RLS / missing columns)

alter table public.profiles add column if not exists address text;
alter table public.profiles add column if not exists avatar_url text;

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);
