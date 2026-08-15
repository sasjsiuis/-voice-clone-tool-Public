-- Run this once in Supabase: Dashboard > SQL Editor > New query > paste > Run

create table if not exists public.voices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  cartesia_voice_id text not null,
  name text not null,
  description text,
  language text not null default 'en',
  created_at timestamptz not null default now()
);

create table if not exists public.generations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  voice_id uuid references public.voices(id) on delete set null,
  text text not null,
  audio_path text not null,
  speed text default 'normal',
  language text not null default 'en',
  model_id text not null default 'sonic-2',
  created_at timestamptz not null default now()
);

-- Row Level Security: every user can only read/write their own rows
alter table public.voices enable row level security;
alter table public.generations enable row level security;

create policy "voices_select_own" on public.voices
  for select using (auth.uid() = user_id);
create policy "voices_insert_own" on public.voices
  for insert with check (auth.uid() = user_id);
create policy "voices_delete_own" on public.voices
  for delete using (auth.uid() = user_id);

create policy "generations_select_own" on public.generations
  for select using (auth.uid() = user_id);
create policy "generations_insert_own" on public.generations
  for insert with check (auth.uid() = user_id);

-- Storage bucket for generated/cloned audio (create via Dashboard > Storage > New bucket, name: "audio", public: false)
-- Then run the policies below in the SQL editor to scope access per-user.

insert into storage.buckets (id, name, public)
values ('audio', 'audio', false)
on conflict (id) do nothing;

create policy "audio_select_own" on storage.objects
  for select using (bucket_id = 'audio' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "audio_insert_own" on storage.objects
  for insert with check (bucket_id = 'audio' and auth.uid()::text = (storage.foldername(name))[1]);
