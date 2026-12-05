# Journey — steps taken to date

Chronological record of major work on NovaCare (newest items at the bottom within each phase).

## 1. Prototype foundation

- Built the first NovaCare UI as a phone-framed React app
- Added patient reminders, blood-pressure capture, caregiver alerts, and wallet
- Connected the Talk screen to a FastAPI chat backend (later Railway URL, then local restore)

## 2. Persistence and Live App hosting

- Added Cursor Live App packaging and Postgres (`cursor-app.json`, migrations)
- Persisted reminders, alerts, wallet, chat messages, and captures per signed-in viewer
- Added a Stored Data browser so users can inspect saved records
- Renamed role labels from Rosa/Carlos to **Patient** and **Caregiver**
- Hardened state writes (size limits, validation) and removed stale SQLite uploads

## 3. Mobile install (PWA)

- Added web manifest, Apple touch icon, and home-screen install hints for iPhone
- Upgraded to a full cross-platform PWA (service worker, Android install prompt, iOS Add to Home Screen tip)
- Used a full-screen native shell on phones / installed apps

## 4. Security hardening rounds

- Secured FastAPI `/chat` when Postgres is enabled (bearer token; no client `user_id`)
- Added per-user caps and write rate limits for chat, captures, and appointments
- Cleaned tracked Python bytecode and empty unused stylesheet during later reorg
- Open review notes still tracked in [06-security.md](./06-security.md)

## 5. Find a Doctor and chat booking

- Added a hospital-style **Find a Doctor** tab (search, specialty/country filters, booking API)
- Cleared placeholder doctor names; locations set to Central & South American countries
- Changed chat booking so symptoms lead to **specialty selection**, then country (or named doctor when available), then an appointment **request** (not instant clinic confirmation)

## 6. Repository cleanup

- Reorganized the monorepo into:
  - `frontend/` — React UI
  - `backend/` — Node API, shared libs, optional Python
  - `database/` — SQL migrations
- Kept root symlinks (`api`, `lib`, `migrations`) for Cursor hosting compatibility
- Added this `docs/` folder to capture product and process history

## 7. Publishing notes

- App slug: **novacare**
- Visibility has been **Private** (owner Cursor sign-in required on phone unless changed to Public in Publish Settings)
- Sample / in-memory data may appear until database and secrets are fully available to the published app

## 8. Ecosystem PPTX alignment (Phase 1)

- Ingested `NovaCare Ecosystem` deck into `docs/assets/` and `docs/07-ecosystem.md`
- Renamed Caregiver → **Sponsor** (Patient–Sponsor binomial)
- Added frictionless capture modes (BP/glucose/Rx OCR + voice NLP demos)
- Reframed wallet as **HealthTokens**, added Pharmacy + Membership plan screens
- Sponsor home shows linked adherence and escalation messaging for GT/SV pilots
- Added real **invite-code linking** between Patient and Sponsor plus missed-dose **escalation events** that sync into the sponsor alert feed
- Added **on-device OCR** (Tesseract), Spanish voice capture, clinical `/api/parse`, HealthToken **ledger**, and **pharmacy order** debit flow
