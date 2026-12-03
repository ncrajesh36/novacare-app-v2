# Backend

- `api/` — Node request handlers used by the Vite app and Cursor Live Apps (`/api/*`)
- `lib/` — shared server modules (DB, chat engine, validation, rate limits)
- `server/` — local Vite middleware that routes `/api/*` during development
- `python/` — optional FastAPI chat server for local Python workflows

From the repo root:

```bash
npm run backend
```
