# LenLang — language practice app

A mobile-first first release of the LenLang speaking-practice project.

## Included in this release
- Responsive dashboard and mobile bottom navigation / desktop sidebar.
- Speaking studio with explicit start, pause/resume, and end controls.
- Browser speech recognition (where supported) and speech synthesis for spoken replies.
- Language, level, topic, and correction-style settings.
- Vocabulary add, search, and delete.
- Session history and locally calculated progress.
- PWA manifest and GitHub Pages deployment workflow.

## Important limitations — please read
This release is a functional frontend starter, **not yet the complete product in the supplied specification**.

The speaking studio uses browser speech recognition and speech synthesis. Its conversation responses are guided starter prompts, not an open-ended generative AI model. Automatic turn-taking depends on browser speech-recognition support and may vary by device/language. There is no real-time AI voice provider connected yet.

There is no account registration/login, password recovery, cloud database, server-side access control, transcript cloud storage, subscription system, or server-side rate limiting in this release. Vocabulary and session history are stored in local browser storage on this device and are not synced across devices. The progress minutes are rounded session durations.

Do not put an AI provider API key in browser JavaScript or this public repository. A real AI tutor requires a server-side integration with secret environment variables, authenticated session creation, rate limits, and a privacy/consent design. Provider and platform age terms must be checked before choosing services.

## Run locally
Run a local web server from the project directory, for example:
    python -m http.server 8000
Then open http://localhost:8000. Microphone access generally requires HTTPS or localhost; opening index.html directly may not work.

## GitHub Pages deployment
1. In repository Settings → Pages, select GitHub Actions as the source.
2. Push to main or manually run the Deploy LenLang workflow.
3. Wait for the workflow to complete. The Pages URL will appear in the deployment details.

The workflow deploys the repository root as a static site. No paid app builder is needed.

## Files
- index.html — application screens
- styles.css — visual system and responsive layout
- app.js — navigation, browser voice, vocabulary, and local progress
- manifest.webmanifest — PWA metadata
- sw.js — static asset cache for offline shell
- .github/workflows/deploy.yml — GitHub Pages workflow

## Next build milestones
1. Add secure authentication and per-user backend data.
2. Connect an age-appropriate AI voice provider through server-side secrets.
3. Implement true conversational memory, reliable end-of-speech detection, interruption, and corrections.
4. Add consent-based transcripts, usage limits, server-side rate limiting, and account controls.
5. Test all target languages and mobile browsers with real users.
