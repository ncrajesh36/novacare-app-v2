# Security

## Hardening already applied

- Cursor identity required on Node write/read APIs (`requireViewer`)
- Body size limits and state field sanitization
- Per-user row caps and write rate limits (chat, captures, appointments)
- FastAPI `/chat` requires bearer token when `DATABASE_URL` is set; does not trust client `user_id`
- CORS locked to local Vite origins for the Python server
- Removed tracked Python `__pycache__` bytecode from the repo
- Removed unused empty stylesheet

## Open review notes (non-blocking, for a later publish)

These were reported by Cursor’s publish security review in recent versions. Fix when ready:

1. **Request body buffering** — enforce size limits before fully buffering chunked bodies in `readJson`
2. **CSRF / Content-Type** — require JSON `Content-Type` on state-changing POSTs
3. **Preview vs production in Postgres** — memory mode keys by stage; Postgres queries should also separate preview/production data where needed

## Compliance scaffolding (not certification)

- `/api/compliance` stores KYC/AML status, FinCEN readiness flag, HIPAA/encryption acknowledgements
- `/api/compliance` writes append to `audit_events`
- Declared posture is **operational scaffolding only** — not HIPAA, SOC2, or FinCEN certification
- Sponsor funding uses `/api/remittance` (not raw ledger credit); transfers ≥ $100 require verified KYC/AML + FinCEN flag
- State-changing token/remittance POSTs require `Content-Type: application/json`

Do not treat this page as a substitute for a formal security audit.
