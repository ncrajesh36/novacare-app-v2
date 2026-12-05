# NovaCare Ecosystem requirements (from Phase 1 deck)

Source: NovaCare Ecosystem deck (Novacore Technical Leadership, July 2026). The `.pptx` is kept out of the published app bundle; requirements are summarized in this doc.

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
| Membership tiers | Sponsor **Plans** tab selects Essential / Core / Total / Family via `/api/membership` |
| eSIM path | Core+ sets `esimEnabled` on membership |
| Family Core multi-beneficiary | Invite cap enforced (1 vs 3); sponsor home lists multiple patients |
| Care Concierge | Family Core tickets via `/api/concierge` (Plans → Care) |
| Telehealth + psychology | Patient **Care** tab + Plans → Care; gated by Total/Family |
| Lab fulfillment stub | `/api/labs` request → collected → resulted |
| Find care in CA | GT/SV pilot doctor directory seeded; other CA/SA filters kept |
| Talk / specialty path | Specialty → country → requested appointment flow |
| Patient–Sponsor link | Invite codes (`/api/links`) + sponsor binomial overview (`/api/binomial`) |
| Escalation on open doses | Missed/open reminders fan out to linked sponsors + escalation feed |
| OCR + Spanish voice NLP | On-device Tesseract OCR + `/api/parse` clinical parsers + Web Speech (es-GT) |
| HealthToken ledger | `/api/tokens` credits + ledger history |
| Pharmacy → adherence | `/api/pharmacy` advance: requested → funded → shipped → delivered (alerts/escalations) |
| KYC/AML / HIPAA posture | Plans → Compliance (`/api/compliance` + audit log) |
| Spanish pilot packaging | Bilingual GT/SV copy on Care, Doctors, Sponsor home |

## Still missing from the deck (not shippable as scaffolding alone)

| Deck item | Gap today |
| --- | --- |
| Live money transmission / remittance rails | **Scaffolded:** `/api/remittance` corridor + KYC → `queued_for_provider` (no client mint; needs payment webhook) |
| Formal KYC/AML vendor + FinCEN readiness | Demo submit/verify only — not a licensed compliance stack |
| HIPAA / SOC2 certification | Acknowledgements + audit log only |
| Hosted clinical OCR + Central American NLP | On-device Tesseract + Web Speech (es-GT) demos |
| Live pharmacy / lab partner APIs | Local fulfillment state machines |
| Real eSIM provisioning | Membership flag only |
| Live Care Concierge agents | Ticket stub, not staffed ops |
| Conversational psychology AI | Mood check-ins, not the full deck AI module |
| Pilot clinic contracts (GT/SV cohorts) | Seeded directory + bilingual copy only |

## Invite / create-link notes

- Sponsor **Create invite code** issues a short code plus a shareable `?invite=` URL
- Private app: caller must be signed in with Cursor or APIs return unauthorized / sign_in_required
- Pending invites are reused when the beneficiary cap is hit (avoids false failures on double-tap)

## Technical goals called out in the deck

- Compliance: HIPAA, SOC2, FinCEN — **scaffolding + acknowledgements only**, not certification  
- API target: connected pharmacy networks — fulfillment state machine demo  
- Model: NLP + OCR clinical engine — on-device demos + `/api/parse`  

Demo capture/pharmacy/token/compliance flows are product scaffolding until those backends and audits connect.
