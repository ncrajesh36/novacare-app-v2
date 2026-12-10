# Status and tasks (till date)

Living checklist of NovaCare work. Last updated from `main` after PRs **#1**, **#5–#12**, and Live App publishes to https://novacare.apps.grok.bot.

Related agent run for the local developer overview:  
[Novacare local overview](https://cursor.com/agents/bc-6a8da731-7b66-5656-ba49-9590be651e33) (`bc-6a8da731-7b66-5656-ba49-9590be651e33`) → PR [#1](https://github.com/ncrajesh36/novacare-app-v2/pull/1) **merged**.

## Done

| Area | What shipped | Where |
| --- | --- | --- |
| Local overview | Static developer dashboard (architecture, runbook, API probes) | `overview/` · PR #1 |
| Docs baseline | Product docs tree | `docs/01`–`07` |
| Ecosystem deck | Patient–Sponsor binomial, GT/SV pilots mapped into UI | `docs/07-ecosystem.md` · PR #5 |
| Capture | On-device OCR + Spanish voice + `/api/parse` | Patient Capture tab |
| Linking | Invite codes, shareable `?invite=` links, escalations | `/api/links`, `/api/binomial` · PR #7 |
| Tokens / pharmacy | Ledger, remittance rails scaffold, pharmacy catalog debit | Tokens / Pharmacy tabs · PR #8–#10 |
| Compliance / care | KYC scaffolding, telehealth/psychology/labs/concierge stubs, membership tiers | Plans · Care |
| API packing | ≤12 Vercel Hobby functions via rewrites | `vercel.json` · PR #6 |
| Publish blockers | No client remittance mint; server pharmacy prices; paid tiers need billing; simulated identity opt-in | PR #10 |
| Doctor directory | Dummy doctors for every symptom specialty (GT/SV) | `backend/lib/doctors.js` · PR #11 |
| UI shells | RoleGate + separate Patient / Sponsor apps (no always-on toggle) | `PatientApp` / `SponsorApp` · PR #12 |
| Live App | Private publish at https://novacare.apps.grok.bot with Postgres | Cursor Live Apps |

## Open / next (not blocking demo)

| Priority | Task | Notes |
| --- | --- | --- |
| High | Atomic pharmacy HealthToken debit + row lock | Security review (medium) |
| High | Stop patients self-advancing pharmacy `funded → shipped → delivered` | Needs provider/webhook gate |
| Medium | Enforce `preview` vs `production` stage in Postgres queries | Stage today mainly memory-mode |
| Medium | Phase 2 home heroes per role | Distinct first viewport copy/layout |
| Medium | Licensed remittance payment webhook → mint tokens | Client flow stops at `queued_for_provider` |
| Low | Formal KYC vendor / HIPAA–SOC2 certification | Scaffolding only today |
| Low | Live pharmacy / lab partner APIs, eSIM, staffed concierge | Stubs / flags only |
| Low | Point Talk at reliable local FastAPI vs dead Railway URL | Local overview called this out |
| Low | Clear PWA/cache guidance for users after republish | Old shell can linger in SW cache |

## Agent run — local overview (`bc-6a8da731`)

| Item | Status |
| --- | --- |
| Infer “MDM local overview” pattern (RPi-style static dashboard) | Done |
| Write `overview/` + run instructions | Done · merged in PR #1 |
| Resolve PR #1 merge conflicts + green CI | Done |
| Fix Railway chat endpoint | Deferred (still optional / local) |
| Vendor `novacare-backend` into monorepo | Deferred |
| Persist all client-only state beyond Live App Postgres path | Largely done later via Live App + migrations |

## How to verify latest UI

1. Open https://novacare.apps.grok.bot (Cursor sign-in; Private).
2. Hard-refresh or clear site data if the old top Patient\|Sponsor toggle still appears.
3. Expect **RoleGate** (“Who is using NovaCare?”) or a remembered role with footer **Switch role (demo)**.
4. Patient → **Doctors** should list many specialties (Neurology, Dermatology, etc.).
5. Local developer map: `cd overview && python3 -m http.server 8085` → http://localhost:8085

## Related docs

- Chronology: [02-journey.md](./02-journey.md)
- Features: [04-features.md](./04-features.md)
- Security: [06-security.md](./06-security.md)
- Ecosystem gaps: [07-ecosystem.md](./07-ecosystem.md)
