# NovaCare

Care companion app for patients and caregivers across Central and South America.

**Live app:** https://novacare.apps.grok.bot

## Documentation

Full history, architecture, features, and setup live in [`docs/`](./docs/README.md):

- [Overview](./docs/01-overview.md)
- [Journey / steps to date](./docs/02-journey.md)
- [Architecture](./docs/03-architecture.md)
- [Features](./docs/04-features.md)
- [Setup & access](./docs/05-setup.md)
- [Security](./docs/06-security.md)
- [Ecosystem requirements (PPTX)](./docs/07-ecosystem.md)

## Repository layout

| Path | Purpose |
| --- | --- |
| `frontend/` | React UI (Vite + Tailwind + PWA) |
| `backend/` | Node API handlers, shared server libs, optional Python FastAPI |
| `database/` | Postgres SQL migrations |
| `docs/` | Product and process documentation |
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
