# lenlang

Temporary internal project name. Brand identity is deliberately undecided.

A multilingual live-voice language-practice app: real accounts, saved preferences, a hands-free
conversation state machine, corrections, vocabulary, progress and cost controls.

## Stack

- `server/` — Express API, session cookies, embedded JSON store (`server/store.js`), demo
  conversation engine (`server/demo/engine.js`) and the provider-independent voice layer
  (`server/voice/provider.js`).
- `client/` — React + Vite single-page app (routing, design system, PWA manifest/service worker).
- `shared/catalog.js` — languages, levels, goals, personalities, correction preferences.

## Run locally

```bash
npm install
npm run dev      # Vite dev server + API
npm test         # API integration tests (node --test)
npm run build    # production client build
npm start        # production server on $PORT (default 3000)
```

## Configuration

| Variable | Purpose |
| --- | --- |
| `AI_VOICE_PROVIDER` | Provider identifier. Empty = demo mode only. |
| `AI_VOICE_API_KEY` | Server-side credential; never sent to the browser. |
| `AI_VOICE_MODEL` | Model/voice name passed to the provider. |
| `AI_VOICE_BASE_URL` | Optional provider endpoint override. |
| `DATA_DIR` | Directory for the JSON data file (default `./data`). |
| `SESSION_SECRET` | Cookie signing secret; generated in development when unset. |

Without a configured provider the app runs a **clearly labelled demo conversation engine**:
scripted replies, real browser speech recognition and browser speech output. The UI states the
mode before every session and marks each reply as demo. Live model replies and hands-free
turn-taking through a provider switch on as soon as the four `AI_VOICE_*` values are present.

## Data persistence

The store writes a JSON file inside the container. Redeploying recreates the container, so data
only survives a deploy when `DATA_DIR` points at a persistent volume. On AppJet hosting that
means attaching a persistent disk, which requires the Starter or Pro plan; on the Free plan,
accounts and history reset with each new deployment.

## Privacy

The microphone is requested only after the learner starts a session, is released on mute, pause,
end and unmount, and typed turns are always available when speech recognition is blocked or
unsupported.
