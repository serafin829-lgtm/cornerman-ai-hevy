# CornerMan AI — Boxing & Combat Strength Coach for Hevy

Live production app: **https://cornerman-ai.pages.dev/**

CornerMan AI is a boxing-specific Strength & Conditioning companion built as an entry for **Hevy Labs** (submitting to the *Best Niche Solution* category). Built with Serafín, a former professional boxer, it connects to your Hevy account via official **Hevy OAuth 2.0**, reads your **last 10 logged Hevy workouts**, lets you add optional **manual 7-day boxing context** (sparring rounds, heavy bag minutes, hours to next sparring, days to fight), detects Push:Pull guard imbalances, anterior shoulder load, and rotational core / posterior chain coverage, and builds periodized fight-camp routines (Off-Camp, Fight Camp, Sparring Week, Fight Week) ready to save to Hevy after previewing every exercise, superset pairing, set, rep/duration, weight, and rest time with explicit user confirmation.

## Features
- **Official Hevy OAuth 2.0** (`read-workout`, `read-routine`, `modify-routine`, `read-exercise`) with server-side token exchange on Cloudflare Pages Functions (`_worker.js`).
- **Real Exercise Template Resolution**: paginates `GET /v1/exercise_templates` on the connected account so every `POST /v1/routines` payload uses real `exercise_template_id` values, matching Hevy exercise titles, OpenAPI-compliant set types (including `duration_seconds` for timed exercises like Plank), `superset_id` pairings, and `pinned_notes: [{ content }]`.
- **Honest Empty-Account & Demo Handling**: accounts with 0 logged workouts display no fabricated metrics and offer a general phase template; Demo Mode is explicitly labeled as example data and hidden once connected.
- **Human-in-the-Loop Routine Writes**: confirmation dialog displays all exercises, superset badges, sets, reps/duration, weight, and rest time with double-click protection before sending `POST /v1/routines`, followed by an accessible status banner with a direct link to `https://hevy.com/routines`.
- **Zero secrets in client or Git**: `HEVY_CLIENT_SECRET` lives only as an encrypted Cloudflare Pages environment secret; browser session tokens stay only in `sessionStorage` and can be cleared with the Disconnect button.
- **Bilingual UI (EN / ES)** and dedicated privacy page at `/privacy`.

## Architecture & Tech Stack
- **Frontend**: Vanilla HTML5, CSS3, ES Modules JavaScript (`index.html`, `styles.css`, `app.js`, `oauth.js`, `engine.js`, `demo-data.js`) — zero framework bloat.
- **Backend / OAuth & API Proxy**: Cloudflare Pages Advanced Mode Worker (`_worker.js`) exposing `/api/health`, `/api/oauth/config`, `/api/oauth/exchange`, `/api/hevy/*`, `/api/webhook`, and `/privacy`.
- **Hevy Public API v1**: `GET /v1/workouts?page=1&pageSize=10`, `GET /v1/exercise_templates`, `POST /v1/routines`.
- **Privacy & Security**: No server-side workout database; tokens remain in browser `sessionStorage`; no user data sold or used for AI training.

## Verification
- **48/48** generated `POST /v1/routines` payloads validated against the official Hevy OpenAPI 3.0.0 schema (4 datasets × 4 training phases × 3 equipment setups), including `duration_seconds: 45` for Plank and explicit `superset_id` pairings.
- Live OAuth end-to-end verified on a real Hevy account (`cornerman_ai`, 0 logged workouts): OAuth login, 451 exercise templates resolved, empty-account handling with no invented metrics, and routine creation (`HTTP 201`) visible in Hevy. Analysis on real logged workout history is not yet verified because the test account had 0 workouts.

## License
MIT
