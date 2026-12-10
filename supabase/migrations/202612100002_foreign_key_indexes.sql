-- Cover the foreign-key lookups identified by the Supabase database linter.
create index if not exists corrections_session_id_idx on public.corrections(session_id);
create index if not exists goal_milestones_goal_id_idx on public.goal_milestones(goal_id);
create index if not exists vocabulary_entries_session_id_idx on public.vocabulary_entries(session_id);
