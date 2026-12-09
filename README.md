# Language Practice — project preview

This repository is an in-progress application build. The final product name and brand are intentionally undecided.

## Current implementation

- Responsive dark interface with home, practice, vocabulary, progress and profile views.
- Browser speech-recognition and speech-synthesis prototype for supported browsers.
- Local-only vocabulary and session history.
- Account interface wired to Supabase Auth APIs for registration, sign-in, sign-out and password reset **when configured**.
- Initial Postgres schema and row-level security policies in `supabase/migrations/`.

## Important: not production-ready

The currently published frontend is still a prototype. The account interface is present, but it cannot create accounts until a Supabase project URL and publishable key are configured. Even after Auth is configured, vocabulary and session history are still stored locally; they have not yet been migrated to authenticated cloud persistence. Private routes are not yet protected by an authenticated app shell.

The voice room is not a generative AI tutor. It uses browser speech recognition and speech synthesis with guided, scripted starter responses. There is no real-time AI voice provider, secure voice-session endpoint, server-side usage enforcement, or tested interruption support.

Do not claim any of these missing capabilities as complete.

## Backend setup

1. Create or connect an eligible Supabase project.
2. Apply `supabase/migrations/202612090001_initial_schema.sql`.
3. Put the project URL and publishable key into `supabase-config.js`. These are public client values; never put a service-role/secret key or AI provider key in the browser.
4. Configure email confirmation and password-reset redirect URLs in Supabase Auth.
5. Test registration, login, reset, sign-out and row-level security with separate test accounts.
6. Wire vocabulary, sessions, corrections and profile preferences to authenticated database queries before describing them as cloud-saved.

See `supabase/README.md` for the schema and security notes.

## Deployment

The GitHub Pages workflow publishes the repository root. GitHub Actions has reported a successful run for the initial deployment. Each subsequent code change still needs a successful deployment run and a browser smoke test before the public site can be called verified.

## Next engineering stages

1. Finish the onboarding and profile experience, and protect authenticated screens.
2. Replace local-only storage with per-user Supabase persistence.
3. Add consent-based transcript storage and real correction records.
4. Implement a server-side voice-provider adapter only after an eligible provider and secure credentials are selected.
5. Add server-side usage limits, account deletion, security checks and mobile/browser QA.
