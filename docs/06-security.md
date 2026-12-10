# Security

## Hardening already applied

- Cursor identity required on Node write/read APIs (`requireViewer`)
- Body size limits (streamed) and state field sanitization
- Per-user row caps and write rate limits (chat, captures, appointments, state, tokens)
- JSON `Content-Type` required on state-changing API writes
- Ledger/pharmacy money moves use a single pooled connection transaction
- Client cannot write `balance` via `/api/state`
- Remittance advance never mints HealthTokens — client flow stops at `queued_for_provider`
- Pharmacy prices come from server `PHARMACY_CATALOG` (client cannot set `tokensCost`)
- Paid membership tiers require billing (`ALLOW_BILLING_DEMO=1` only for local demos)
- Simulated Cursor identity rejected unless `ALLOW_DEV_IDENTITY=1` (enabled in `npm run dev` only)
- Compliance self-verify disabled on published hosts unless `ALLOW_COMPLIANCE_DEMO=1`
- Clients cannot set `kycStatus` / `amlStatus` / `fincenReady` directly
- Total/Family membership requires HIPAA + encryption ack and submitted KYC
- Large deck binaries (`.pptx`) gitignored so they are not packed into the published app
- FastAPI `/chat` requires bearer token when `DATABASE_URL` is set; does not trust client `user_id`
- CORS locked to local Vite origins for the Python server
- Removed tracked Python `__pycache__` bytecode from the repo

## Still open (ops / platform)

- Preview vs production row separation in Postgres beyond stage keys in memory mode (stage not fully enforced in SQL filters)
- Pharmacy HealthToken debit atomicity (balance check / row lock under concurrency)
- Pharmacy fulfillment advance should not be patient-self-serve through shipped/delivered without a provider gate
- Formal KYC vendor and licensed money transmission

See the task board: [08-status-and-tasks.md](./08-status-and-tasks.md).

## Compliance scaffolding (not certification)

- `/api/compliance` stores KYC/AML status, FinCEN readiness flag, HIPAA/encryption acknowledgements
- `/api/compliance` writes append to `audit_events`
- Declared posture is **operational scaffolding only** — not HIPAA, SOC2, or FinCEN certification
- Sponsor remittance uses `/api/remittance` for corridor + KYC tracking only (not raw ledger credit)

Do not treat this page as a substitute for a formal security audit.
