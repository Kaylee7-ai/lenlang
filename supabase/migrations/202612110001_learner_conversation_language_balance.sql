-- Keep learner-selected immersion balance in the private profile.
alter table public.profiles
  add column if not exists target_language_percent integer not null default 25
  check (target_language_percent between 10 and 90);
