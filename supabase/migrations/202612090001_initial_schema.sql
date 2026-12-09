-- LenLang initial data model.
-- Apply in the Supabase SQL Editor or through a reviewed migration workflow.
-- Every user-owned table is protected by row-level security (RLS).

create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 60),
  explanation_language text not null default 'en',
  target_language text not null default 'es',
  proficiency text not null default 'complete_beginner'
    check (proficiency in ('complete_beginner','beginner','elementary','intermediate','upper_intermediate','advanced')),
  learning_goal text not null default 'everyday_conversation'
    check (learning_goal in ('everyday_conversation','travel','education','work','social_conversations','interviews','pronunciation','general_fluency')),
  personality text not null default 'friendly'
    check (personality in ('funny','friendly','curious','coach')),
  correction_mode text not null default 'gentle'
    check (correction_mode in ('gentle','important_during','after_session')),
  daily_goal_minutes integer not null default 10 check (daily_goal_minutes between 1 and 180),
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.conversation_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  target_language text not null,
  proficiency text not null,
  topic text,
  personality text not null default 'friendly',
  correction_mode text not null default 'gentle',
  status text not null default 'completed' check (status in ('active','completed','failed','abandoned')),
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  duration_seconds integer not null default 0 check (duration_seconds between 0 and 86400),
  transcript_consent boolean not null default false,
  transcript jsonb,
  created_at timestamptz not null default now(),
  constraint transcript_requires_consent check (transcript is null or transcript_consent = true)
);

create table if not exists public.vocabulary_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid references public.conversation_sessions(id) on delete set null,
  target_language text not null,
  phrase text not null check (char_length(phrase) between 1 and 180),
  meaning text not null check (char_length(meaning) between 1 and 500),
  example_sentence text,
  pronunciation text,
  review_status text not null default 'new' check (review_status in ('new','learning','familiar')),
  learned_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.corrections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid not null references public.conversation_sessions(id) on delete cascade,
  target_language text not null,
  original_text text not null,
  improved_text text not null,
  explanation text not null,
  example_sentence text,
  created_at timestamptz not null default now()
);

-- Usage is written only by trusted server-side code, never by a browser client.
create table if not exists public.daily_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  usage_date date not null default (now() at time zone 'utc')::date,
  sessions_started integer not null default 0 check (sessions_started >= 0),
  seconds_used integer not null default 0 check (seconds_used >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, usage_date)
);

create index if not exists conversation_sessions_user_started_idx
  on public.conversation_sessions(user_id, started_at desc);
create index if not exists vocabulary_entries_user_language_idx
  on public.vocabulary_entries(user_id, target_language);
create index if not exists corrections_user_created_idx
  on public.corrections(user_id, created_at desc);

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles
for each row execute function public.set_updated_at();
drop trigger if exists vocabulary_set_updated_at on public.vocabulary_entries;
create trigger vocabulary_set_updated_at before update on public.vocabulary_entries
for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.conversation_sessions enable row level security;
alter table public.vocabulary_entries enable row level security;
alter table public.corrections enable row level security;
alter table public.daily_usage enable row level security;

-- Profiles: users can only read and mutate their own row.
create policy "profiles_select_own" on public.profiles
for select to authenticated using ((select auth.uid()) = user_id);
create policy "profiles_insert_own" on public.profiles
for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "profiles_update_own" on public.profiles
for update to authenticated using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);
create policy "profiles_delete_own" on public.profiles
for delete to authenticated using ((select auth.uid()) = user_id);

-- Session records belong to exactly one authenticated user.
create policy "sessions_select_own" on public.conversation_sessions
for select to authenticated using ((select auth.uid()) = user_id);
create policy "sessions_insert_own" on public.conversation_sessions
for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "sessions_update_own" on public.conversation_sessions
for update to authenticated using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);
create policy "sessions_delete_own" on public.conversation_sessions
for delete to authenticated using ((select auth.uid()) = user_id);

create policy "vocabulary_select_own" on public.vocabulary_entries
for select to authenticated using ((select auth.uid()) = user_id);
create policy "vocabulary_insert_own" on public.vocabulary_entries
for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "vocabulary_update_own" on public.vocabulary_entries
for update to authenticated using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);
create policy "vocabulary_delete_own" on public.vocabulary_entries
for delete to authenticated using ((select auth.uid()) = user_id);

create policy "corrections_select_own" on public.corrections
for select to authenticated using ((select auth.uid()) = user_id);
create policy "corrections_insert_own" on public.corrections
for insert to authenticated with check (
  (select auth.uid()) = user_id
  and exists (
    select 1 from public.conversation_sessions s
    where s.id = session_id and s.user_id = (select auth.uid())
  )
);
create policy "corrections_delete_own" on public.corrections
for delete to authenticated using ((select auth.uid()) = user_id);

-- Browser clients may read their own allowance, but cannot write or reset it.
create policy "usage_select_own" on public.daily_usage
for select to authenticated using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.conversation_sessions to authenticated;
grant select, insert, update, delete on public.vocabulary_entries to authenticated;
grant select, insert, delete on public.corrections to authenticated;
grant select on public.daily_usage to authenticated;
