# NovaCare Ecosystem requirements (from Phase 1 deck)

Source: [`docs/assets/NovaCare_Ecosystem.pptx`](./assets/NovaCare_Ecosystem.pptx) — Novacore Technical Leadership, July 2026.

## Product thesis

Cross-border **chronic disease & adherence** platform for **Patient–Sponsor binomials** (“Nostalgia Corridor”).

- **Patient:** elderly NCD patients (hypertension, diabetes) in Central America — pilots **Guatemala** and **El Salvador**
- **Sponsor:** migrant relatives in the **US / Canada** who currently send blind remittances and lack adherence visibility

## Core requirements mapped into the app

| Deck theme | App alignment (this iteration) |
| --- | --- |
| Patient–Sponsor binomial UI | Top toggle renamed to **Patient / Sponsor** |
| Linked adherence for overseas sponsor | Sponsor overview with adherence %, confirmed/missed, escalation banner |
| Frictionless capture (OCR + voice NLP) | Capture modes: BP photo, glucometer, prescription, voice note (demo AI) |
| HealthTokens + USD funding | Sponsor **Tokens** tab: USD → HealthTokens |
| Embedded B2B pharmacy | Sponsor **Pharmacy** tab with fulfillment stubs |
| Membership tiers | Sponsor **Plans** tab (Essential / Core / Total Core / Family Core) |
| Find care in CA | Doctor country filters prioritize GT / SV |
| Talk / specialty path | Existing specialty → country → requested appointment flow |
| Patient–Sponsor link | Invite codes (`/api/links`) + sponsor binomial overview (`/api/binomial`) |
| Escalation on open doses | Missed/open reminders fan out to linked sponsors + escalation feed |
| OCR + Spanish voice NLP | On-device Tesseract OCR + `/api/parse` clinical parsers + Web Speech (es-GT) |
| HealthToken ledger | `/api/tokens` credits + ledger history |
| Pharmacy fulfillment | `/api/pharmacy` token-debit orders for GT/SV meds |

## Roadmap (deck) — not all shipped yet

1. **Q1 Foundation** — KYC/AML, money transmission, HIPAA-grade encryption  
2. **Q2 AI** — Real OCR for pharmacy/devices + Spanish / Central American voice NLP  
3. **Q3 RCM** — Live pharmacy & lab APIs, automatic HealthToken fulfillment  
4. **Q4 Launch** — Pilot cohorts in El Salvador and Guatemala  

## Technical goals called out in the deck

- Compliance: HIPAA, SOC2, FinCEN  
- API target: connected pharmacy networks  
- Model: NLP + OCR clinical engine  

Demo capture/pharmacy/token flows are product scaffolding until those backends connect.
