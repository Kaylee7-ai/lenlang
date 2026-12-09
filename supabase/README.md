# Backend setup (Supabase)

This folder contains the first backend contract for LenLang. The current published site is still a browser-only prototype; these files do not make cloud accounts or cloud storage live until a Supabase project is connected and the frontend is wired to it.

## Database migration

Apply `migrations/202612090001_initial_schema.sql` to a new Supabase project. It creates:

- Per-user profiles and learning preferences.
- Conversation session records with transcript-consent enforcement.
- Vocabulary entries and correction records.
- A server-owned daily usage ledger.
- Row-level security policies that scope user records to `auth.uid()`.

The migration deliberately does not add browser write access to `daily_usage`. Usage counters must be changed only by trusted server-side code. The transcript constraint prevents storing transcript JSON unless explicit consent is recorded.

## Required application configuration

The browser may receive only:
- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY` (or legacy anon key)

Never put a Supabase secret/service-role key, AI provider key, or other server secret in `app.js`, HTML, a public GitHub repository, or a `VITE_*` variable.

## Still required before calling this a working backend

1. Connect an eligible Supabase project and apply the migration.
2. Wire registration, email confirmation, login, recovery, logout, and session refresh to Supabase Auth.
3. Replace local-only vocabulary and session persistence with authenticated database calls.
4. Add server-side usage accounting and a real voice-provider adapter.
5. Test RLS with two separate test accounts, including cross-account read/write denial.

No credentials are stored in this repository. No account or backend is claimed to be active yet.
