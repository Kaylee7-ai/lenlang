-- Dynamic language-pair curriculum cache and isolated learner progress.
create table if not exists public.generated_learning_content (
  id uuid primary key default gen_random_uuid(),
  target_language text not null,
  support_language text not null,
  cefr_level text not null,
  learning_goal text not null default 'everyday_conversation',
  module_number integer not null default 1,
  content jsonb not null,
  model text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(target_language, support_language, cefr_level, learning_goal, module_number)
);
alter table public.generated_learning_content enable row level security;
drop policy if exists "Signed-in learners can read generated course content" on public.generated_learning_content;
create policy "Signed-in learners can read generated course content" on public.generated_learning_content for select to authenticated using (true);
grant select on public.generated_learning_content to authenticated;

create table if not exists public.language_pair_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  target_language text not null,
  support_language text not null,
  item_key text not null,
  item_type text not null,
  status text not null default 'started' check (status in ('started','completed','needs_review')),
  score numeric,
  attempts integer not null default 0,
  last_seen_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, target_language, support_language, item_key)
);
alter table public.language_pair_progress enable row level security;
drop policy if exists "Learners can read their own language pair progress" on public.language_pair_progress;
create policy "Learners can read their own language pair progress" on public.language_pair_progress for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Learners can insert their own language pair progress" on public.language_pair_progress;
create policy "Learners can insert their own language pair progress" on public.language_pair_progress for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Learners can update their own language pair progress" on public.language_pair_progress;
create policy "Learners can update their own language pair progress" on public.language_pair_progress for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
grant select, insert, update on public.language_pair_progress to authenticated;
