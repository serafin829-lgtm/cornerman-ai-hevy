# CornerMan AI — Boxing & Combat Strength Coach for Hevy

Live production app: **https://cornerman-ai.pages.dev/**

CornerMan AI is a combat-specific Strength & Conditioning companion built for **Hevy Labs** (*Best Niche Solution*). It connects to your Hevy account via official **Hevy OAuth 2.0**, analyzes your recent gym load alongside boxing/sparring volume, detects Push:Pull guard imbalances and anterior shoulder fatigue, and generates periodized fight-camp routines ready to push back to Hevy with explicit user approval.

## Features
- **Official Hevy OAuth 2.0** (`read-workout`, `read-routine`, `modify-routine`, `read-exercise`) with server-side token exchange on Cloudflare Pages Functions (`_worker.js`).
- **Zero secrets in client or Git**: `HEVY_CLIENT_SECRET` lives strictly as an encrypted Cloudflare environment secret.
- **Combat Load & CNS Readiness Engine** (`engine.js`): combines sparring rounds, heavy bag minutes, hours to next live sparring, and days to fight peak with Hevy workout volume.
- **Instant Interactive Demo Mode** + **Live Hevy Mode** + **Bilingual UI (EN / ES)**.

## Architecture
- Static frontend: `index.html`, `styles.css`, `app.js`, `oauth.js`, `engine.js`, `demo-data.js`
- Serverless OAuth & API proxy: `_worker.js` (Cloudflare Pages)
- Privacy & security: no database of user workout history; session tokens remain in browser `sessionStorage`.

## License
MIT
