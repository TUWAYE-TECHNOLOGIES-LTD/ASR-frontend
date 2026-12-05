-- Tuwaye AI — initial Supabase schema (run in SQL editor when project is ready)

-- Profiles (extends auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  phone text,
  address text,
  guardian_name text,
  guardian_phone text,
  guardian_relationship text,
  avatar_url text,
  preferred_language text default 'en' check (preferred_language in ('en', 'lug')),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Safe to re-run on existing projects
alter table public.profiles add column if not exists address text;
alter table public.profiles add column if not exists avatar_url text;

alter table public.profiles enable row level security;

create policy "Users can read own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

-- Practice sessions (synced from app)
create table if not exists public.practice_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  session_type text not null check (session_type in ('sounds', 'words', 'sentences')),
  reference_text text not null,
  transcription text,
  pronunciation int,
  fluency int,
  overall_label text,
  weak_sounds text[] default '{}',
  created_at timestamptz default now()
);

create index if not exists practice_sessions_user_created
  on public.practice_sessions (user_id, created_at desc);

alter table public.practice_sessions enable row level security;

create policy "Users manage own practice sessions"
  on public.practice_sessions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Speech recordings: audio file path + transcription (audio bytes live in Storage)
create table if not exists public.speech_recordings (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  source text not null check (
    source in (
      'lets_talk',
      'practice_sound',
      'practice_word',
      'practice_sentence',
      'practice_voice',
      'practice_mouth',
      'other'
    )
  ),
  transcription text not null,
  reference_text text,
  language text default 'en' check (language in ('en', 'lug')),
  duration_seconds int,
  pronunciation int,
  fluency int,
  overall_label text,
  rating int check (rating is null or (rating >= 1 and rating <= 5)),
  weak_sounds text[] default '{}',
  audio_path text not null,
  audio_mime_type text default 'audio/m4a',
  audio_size_bytes bigint,
  created_at timestamptz default now()
);

create index if not exists speech_recordings_user_created
  on public.speech_recordings (user_id, created_at desc);

alter table public.speech_recordings enable row level security;

create policy "Users manage own speech recordings"
  on public.speech_recordings for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Private bucket for user audio (create in Dashboard or via storage API)
-- Name must match STORAGE_BUCKET in services/recordings.repository.ts
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'speech-recordings',
  'speech-recordings',
  false,
  10485760,
  array['audio/m4a', 'audio/mp4', 'audio/aac', 'audio/wav', 'audio/webm']
)
on conflict (id) do nothing;

create policy "Users upload own speech audio"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'speech-recordings'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users read own speech audio"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'speech-recordings'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users update own speech audio"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'speech-recordings'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users delete own speech audio"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'speech-recordings'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, phone, guardian_name, guardian_phone, guardian_relationship)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.raw_user_meta_data->>'phone', ''),
    coalesce(new.raw_user_meta_data->>'guardian_name', ''),
    coalesce(new.raw_user_meta_data->>'guardian_phone', ''),
    coalesce(new.raw_user_meta_data->>'guardian_relationship', '')
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Profile avatars bucket
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/gif']
)
on conflict (id) do nothing;

create policy "Anyone can read avatars"
  on storage.objects for select
  using (bucket_id = 'avatars');

create policy "Users manage own avatar"
  on storage.objects for all
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
