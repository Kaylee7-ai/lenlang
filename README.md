# Lenlang — multilingual speaking practice

A responsive language-learning web app with Supabase accounts, account-based learning data, onboarding, and a server-side generative AI tutor adapter.

## Implemented in this build

- Responsive dark interface: overview, speaking studio, vocabulary, progress and profile.
- Supabase Auth registration, sign-in, sign-out, password reset and password update flows.
- First-sign-in onboarding for target language, explanation language, proficiency, goal, tutor personality, correction preference and daily goal.
- Per-account Supabase persistence for profile, vocabulary and completed session history, protected by Row Level Security.
- Local-first continuity: changes remain in the browser if cloud sync is temporarily unavailable, and are reconciled after sign-in.
- A deployed `language-tutor` Supabase Edge Function that authenticates the caller and forwards conversation turns to a server-side OpenAI-compatible chat-completions provider.
- Conversational tutor instructions: warm, context-aware, friendly, lightly humorous when selected, adaptive to proficiency, and designed to ask one question at a time.
- Browser speech recognition and speech synthesis for the voice interface. Audio and conversation transcripts are not persisted.

## AI provider setup is still required

The Edge Function is deployed, but it does **not** contain an AI provider credential. Until a suitable provider is configured, it returns a clear “AI provider is not configured” response rather than pretending to be an AI tutor.

In Supabase Dashboard → Edge Functions → Secrets, configure:

- `AI_API_KEY` — provider API key (server-side only)
- `AI_MODEL` — a chat-completions model identifier
- `AI_BASE_URL` — optional API base URL; defaults to `https://api.openai.com/v1`

Use only a provider whose terms permit the intended audience and application. If the provider requires an adult account holder, a parent/guardian or school administrator must manage that account and its billing/permissions. Never put provider credentials in GitHub, `supabase-config.js`, browser storage, or chat messages.

The current voice loop is turn-based: browser speech recognition captures a turn, the generative model creates a response, and browser speech synthesis reads it aloud. It is not yet a low-latency full-duplex streaming voice connection. Recognition and available voices depend on the browser and device.

## Database

Migration: `supabase/migrations/202612090001_initial_schema.sql`

Tables include profiles, conversation sessions, vocabulary entries, corrections and daily usage. Row Level Security is enabled on the user-data tables. Transcripts remain disabled unless explicit consent is implemented and recorded.

## Deployment and verification

GitHub Pages: https://kaylee7-ai.github.io/lenlang/

Repository: https://github.com/Kaylee7-ai/lenlang

GitHub Actions validates JavaScript syntax and database security guardrails before publishing. A successful build/deploy does not by itself prove real account sign-up or a live AI conversation. Those require a test account, configured email redirects, a permitted AI provider credential, and a real browser microphone test.

## Known work still required before production

- Complete end-to-end testing with real separate accounts (not possible without creating and verifying test inboxes and exercising the browser).
- Verify email confirmation and password-reset redirect URLs in Supabase Auth.
- Add account deletion and a dedicated profile-edit screen.
- Add server-side rate limits, per-user usage accounting and free-tier limits before public launch.
- Add full duplex streaming voice, reliable barge-in/interrupt support and device-specific audio QA.
- Add comprehensive browser/mobile QA, including Android microphone permissions and supported speech locales.
- Add robust offline lesson downloads and more language-specific speech-quality testing.

Do not describe the application as production-ready until these checks pass.
