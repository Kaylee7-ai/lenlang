
grant update on public.learning_challenge_completions to authenticated;
grant update on public.learning_certificates to authenticated;
drop policy if exists learning_certificates_own_insert on public.learning_certificates;
create policy learning_certificates_own_insert on public.learning_certificates for insert to authenticated with check((select auth.uid())=user_id);
drop policy if exists learning_certificates_own_update on public.learning_certificates;
create policy learning_certificates_own_update on public.learning_certificates for update to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
