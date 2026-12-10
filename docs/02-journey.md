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

## 9. Local developer overview (`bc-6a8da731`)

Agent: [Novacare local overview](https://cursor.com/agents/bc-6a8da731-7b66-5656-ba49-9590be651e33)

- Reconstructed the missing “MDM local overview” intent as a **static local developer dashboard** (Maison de Medusa / RPi overview pattern — not mobile-device MDM)
- Shipped `overview/` (`index.html`, `styles.css`, `app.js`) with architecture, runbook, screen map, and chat API probes
- Opened and merged PR [#1](https://github.com/ncrajesh36/novacare-app-v2/pull/1); resolved `main` merge conflicts; CI green
- Deferred from that run: Railway chat repair, vendoring sibling `novacare-backend`, formal offline persistence beyond Live Apps

## 10. PPTX remaining gaps + API packing

- Compliance, Family Core, telehealth / psychology / labs / concierge stubs, GT/SV doctor seeding (PR #5)
- Create-invite unauthorized UX + shareable care links (PR #7)
- Consolidated routes under Vercel Hobby ≤12 functions via `vercel.json` rewrites (PR #6)

## 11. Remittance rails + publish security blockers

- Remittance corridor scaffolding with KYC threshold (PR #8)
- Security review hardening for publish (PR #9)
- Publish blockers closed (PR #10): remittance never client-mints tokens; pharmacy prices from server catalog; paid membership needs billing; simulated identity only with `ALLOW_DEV_IDENTITY`

## 12. Dummy doctors for symptom booking

- Expanded GT/SV directory so every specialty used by symptom matching has bookable dummy doctors (PR #11)
- Talk → specialty → named doctor list no longer falls through to empty catalog for common symptoms

## 13. Patient vs Sponsor UI shells

- Replaced always-on role toggle with **RoleGate**, **PatientApp**, and **SponsorApp** (PR #12)
- Role persisted via `localStorage` + `?role=` / `?invite=` deep links; quiet “Switch role (demo)” footer for reviewers

## 14. Live publishes

- Private Live App republished at https://novacare.apps.grok.bot (Postgres attached by platform)
- Remaining security-review notes (non-blocking): pharmacy debit atomicity, patient self-advance of fulfillment, Postgres stage enforcement — tracked in [08-status-and-tasks.md](./08-status-and-tasks.md)
