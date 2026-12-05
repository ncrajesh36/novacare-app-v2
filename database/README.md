# Database

SQL migrations for NovaCare live in `database/migrations/`.

Cursor Live Apps require a top-level `migrations/` path, so the repo root includes a symlink:

`migrations` → `database/migrations`

Add new schema files as `database/migrations/NNN_name.sql` (three-digit prefix, applied in order).
