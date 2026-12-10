-- Stage 2: extended learner preferences and goal timeline.
-- Applied to the connected Supabase project as lenlang_profile_goals_and_voice_preferences.
alter table public.profiles
  add column if not exists speaking_comfort text not null default 'comfortable'
    check (speaking_comfort in ('listen_first','quiet_practice','private_practice','guided_chat','comfortable')),
  add column if not exists voice_volume text not null default 'normal'
    check (voice_volume in ('quiet','normal','loud','extra_loud')),
  add column if not exists voice_speed text not null default 'normal'
    check (voice_speed in ('slow','normal','natural')),
  add column if not exists tutor_name text not null default 'Len',
  add column if not exists tutor_avatar text not null default 'violet_orb',
  add column if not exists tutor_voice text,
  add column if not exists explanation_level text not null default 'simple'
    check (explanation_level in ('very_simple','simple','standard','detailed','expert')),
  add column if not exists memory_enabled boolean not null default true,
  add column if not exists transcript_consent_default boolean not null default false,
  add column if not exists goal_target_date date;

create table if not exists public.language_preferences (
  user_id uuid not null references auth.users(id) on delete cascade,
  language_code text not null check (char_length(language_code) between 2 and 12),
  proficiency text not null default 'complete_beginner'
    check (proficiency in ('complete_beginner','beginner','elementary','intermediate','upper_intermediate','advanced')),
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, language_code)
);
create unique index if not exists language_preferences_one_primary
  on public.language_preferences(user_id) where is_primary = true;

create table if not exists public.learning_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 140),
  target_date date not null,
  daily_goal_minutes integer not null default 10 check (daily_goal_minutes between 1 and 180),
  status text not null default 'active' check (status in ('active','completed','paused','replanned')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists learning_goals_user_status_idx on public.learning_goals(user_id,status);

create table if not exists public.goal_milestones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_id uuid not null references public.learning_goals(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 140),
  due_date date not null,
  status text not null default 'upcoming' check (status in ('upcoming','completed','rescheduled')),
  completed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists goal_milestones_user_due_idx on public.goal_milestones(user_id,due_date);

alter table public.language_preferences enable row level security;
alter table public.learning_goals enable row level security;
alter table public.goal_milestones enable row level security;
create policy language_preferences_select_own on public.language_preferences for select to authenticated using ((select auth.uid())=user_id);
create policy language_preferences_insert_own on public.language_preferences for insert to authenticated with check ((select auth.uid())=user_id);
create policy language_preferences_update_own on public.language_preferences for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy language_preferences_delete_own on public.language_preferences for delete to authenticated using ((select auth.uid())=user_id);
create policy learning_goals_select_own on public.learning_goals for select to authenticated using ((select auth.uid())=user_id);
create policy learning_goals_insert_own on public.learning_goals for insert to authenticated with check ((select auth.uid())=user_id);
create policy learning_goals_update_own on public.learning_goals for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy learning_goals_delete_own on public.learning_goals for delete to authenticated using ((select auth.uid())=user_id);
create policy goal_milestones_select_own on public.goal_milestones for select to authenticated using ((select auth.uid())=user_id);
create policy goal_milestones_insert_own on public.goal_milestones for insert to authenticated with check ((select auth.uid())=user_id and exists(select 1 from public.learning_goals g where g.id=goal_id and g.user_id=(select auth.uid())));
create policy goal_milestones_update_own on public.goal_milestones for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id and exists(select 1 from public.learning_goals g where g.id=goal_id and g.user_id=(select auth.uid())));
create policy goal_milestones_delete_own on public.goal_milestones for delete to authenticated using ((select auth.uid())=user_id);
grant select,insert,update,delete on public.language_preferences,public.learning_goals,public.goal_milestones to authenticated;
