# Architecture

## Folder layout

```text
novacare-app-v2/
├── frontend/                 # React + Vite UI + PWA assets
│   ├── public/
│   └── src/
├── backend/
│   ├── api/                  # Node route handlers (/api/*)
│   ├── lib/                  # DB, chat engine, doctors, HTTP helpers
│   ├── server/               # Vite middleware for local /api routing
│   └── python/               # Optional FastAPI chat server
├── database/
│   └── migrations/           # Postgres schema SQL
├── cursor/                   # Live Apps identity helpers
├── docs/                     # This documentation
├── api -> backend/api        # Root symlink for hosting
├── lib -> backend/lib
├── migrations -> database/migrations
├── cursor-app.json           # Declares Postgres for Live Apps
├── package.json
└── vite.config.js            # Vite root = frontend/
```

## Request flow (published / local Vite)

1. Browser loads the React app from `frontend/`
2. `RoleGate` (or `?role=` / saved role) opens **PatientApp** or **SponsorApp** shells
3. UI calls `/api/...` with same-origin credentials
4. Handlers in `backend/api/` use `requireViewer` (Cursor identity)
5. Data is scoped by `userId` (+ stage in memory mode)
6. When `DATABASE_URL` is set, `backend/lib/db.js` uses Postgres; otherwise in-memory sample store

## Chat booking flow

```text
Symptoms
  → specialty options (from symptom rules)
  → named doctors for specialty (when catalog filled)
     or country choice (CA/SA) while catalog is empty
  → yes/no submit
  → appointment saved with status "requested"
```

Engine: `backend/lib/chatEngine.js`  
Doctor helpers: `backend/lib/doctors.js`

## Database tables (high level)

Defined under `database/migrations/`:

- `app_state` — reminders, alerts, balance
- `chat_messages` — Talk history
- `captures` — BP readings
- `appointments` — booking requests
- `medications` — medication list (extended schema)

## Optional Python backend

`npm run backend` runs FastAPI from `backend/python/`.  
When Postgres is configured it requires `NOVACARE_BACKEND_TOKEN` (Bearer).  
The published Live App path uses the Node APIs, not this Python process.
