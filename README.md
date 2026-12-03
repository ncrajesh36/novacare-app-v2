# NovaCare

Care companion app for patients and caregivers across Central and South America.

## Repository layout

| Path | Purpose |
| --- | --- |
| `frontend/` | React UI (Vite + Tailwind + PWA) |
| `backend/` | Node API handlers, shared server libs, optional Python FastAPI |
| `database/` | Postgres SQL migrations |
| `cursor/` | Cursor Live Apps identity helpers |
| `migrations/` | Symlink → `database/migrations` (required by Cursor hosting) |
| `api/` | Symlink → `backend/api` (stable `/api` entry for hosting) |
| `lib/` | Symlink → `backend/lib` |

Root keeps `package.json`, `vite.config.js`, and `cursor-app.json` so one publishable app stays at the repository root.

## Local development

```bash
npm install
npm run dev
# optional Python chat server:
npm run backend
```
