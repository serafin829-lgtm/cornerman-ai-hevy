# CornerMan AI — Boxing & Combat Strength Coach for Hevy

Live production app: **https://cornerman-ai.pages.dev/**

CornerMan AI is a combat-specific Strength & Conditioning companion built for **Hevy Labs** (*Best Niche Solution*). It connects to your Hevy account via official **Hevy OAuth 2.0**, analyzes your recent gym workouts alongside 7-day boxing/sparring context, detects Push:Pull guard imbalances, anterior shoulder load, and rotational core / posterior chain coverage, and generates periodized fight-camp routines (Off-Camp, Fight Camp, Sparring Week, Fight Week) ready to save to Hevy after previewing exercises and sets with explicit confirmation.

## Features
- **Official Hevy OAuth 2.0** (`read-workout`, `read-routine`, `modify-routine`, `read-exercise`) with server-side token exchange on Cloudflare Pages Functions (`_worker.js`).
- **Real Exercise Template Resolution**: paginates `GET /v1/exercise_templates` on the connected account so every `POST /v1/routines` payload uses real `exercise_template_id` values and matching Hevy exercise titles, with `pinned_notes: [{ content }]` per the official OpenAPI 3.0.0 schema.
- **Honest Empty-Account & Demo Handling**: accounts with 0 logged workouts show no fabricated metrics and offer a general phase template; Demo Mode is explicitly labeled as example data.
- **Human-in-the-Loop Routine Writes**: confirmation dialog lists every exercise, set count, reps/duration, weight, and rest time before sending `POST /v1/routines`.
- **Zero secrets in client or Git**: `HEVY_CLIENT_SECRET` lives only as an encrypted Cloudflare environment secret.
- **Bilingual UI (EN / ES)**.

## Architecture
- Static frontend: `index.html`, `styles.css`, `app.js`, `oauth.js`, `engine.js`, `demo-data.js`
- Serverless OAuth & API proxy: `_worker.js` (Cloudflare Pages)
- Privacy & security: no database of user workout history; session tokens remain in browser `sessionStorage`.

## License
MIT
