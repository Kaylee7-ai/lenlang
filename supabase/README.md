# Backend setup (Supabase)

This folder contains the first backend contract for the application. The published frontend is still a prototype. The account form is wired to Supabase Auth, but account creation is unavailable until a real Supabase project is configured.

## Database migration

Apply `migrations/202612090001_initial_schema.sql` to a new Supabase project. It creates:

- Per-user profiles and learning preferences.
- Conversation session records with transcript-consent enforcement.
- Vocabulary entries and correction records.
- A server-owned daily usage ledger.
- Row-level security policies that scope user records to `auth.uid()`.

The migration deliberately does not add browser write access to `daily_usage`. Usage counters must be changed only by trusted server-side code. The transcript constraint prevents storing transcript JSON unless explicit consent is recorded.

## Connect Supabase Auth

1. Create or connect a Supabase project.
2. Apply the migration above.
3. Copy the project URL and publishable key into `supabase-config.js`.
4. Configure the site's URL and password-reset redirect URL in Supabase Auth.
5. Configure email confirmation according to the product's account policy.

The account UI currently implements registration, sign-in, sign-out, email password-reset requests, password updates after recovery, password confirmation and show/hide controls. Profile creation is upserted after a successful session.

The account UI has not yet been tested against a real Supabase project. No credentials are committed.

## Client configuration and secret handling

The browser may receive only:
- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY` (or legacy anon key)

Never put a Supabase secret/service-role key, AI provider key, or other server secret in `app.js`, HTML, a public GitHub repository, or a `VITE_*` variable.

## Current implementation status (10 December 2026)\n\n- Supabase project is active in `eu-west-1`.\n- Initial profile, session, vocabulary, correction and usage tables are present with RLS enabled.\n- Stage 2 adds per-language preferences, learning goals, milestones, speaking comfort, tutor voice preferences and explanation settings.\n- The frontend has a browser speech-recognition / speech-synthesis demo interface with bounded request timeouts, retries and a text fallback. This is not true full-duplex realtime audio.\n- The email OTP UI is implemented, but the Supabase Confirm signup email template must be changed to render `{{ .Token }}`. A real email delivery and verification test is still required.\n- The `language-tutor` Edge Function expects `AI_API_KEY` and `AI_MODEL` (and optionally `AI_BASE_URL`). Those secrets are not currently configured, so AI tutor replies are unavailable until a provider is configured.\n- Browser speech volume can be adjusted only within the browser/device output range; it cannot guarantee loudness above the device's maximum or provide server-side audio compression.\n\n## Still required before this is a working cloud-backed application

1. Connect a Supabase project and apply the migration.
2. Test registration, verification, login, logout and password recovery against the configured project.
3. Protect private application routes and handle expired sessions.
4. Replace local-only vocabulary and session history with authenticated database reads/writes.
5. Add profile preference editing and account deletion.
6. Add server-side usage accounting and a real voice-provider adapter.
7. Test RLS with two separate accounts, including cross-account read/write denial.

The initial and Stage 2 migrations have been applied to the connected Supabase project. Table presence and RLS enablement have been verified through the Supabase management connection. This does not replace end-to-end testing with real user accounts.
