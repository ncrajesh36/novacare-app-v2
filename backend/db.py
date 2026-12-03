"""Postgres-backed storage for the local FastAPI assistant.

Uses DATABASE_URL when set (same Cursor/Postgres database as the Node APIs).
Falls back to an in-memory store for local runs without Postgres.
"""

from __future__ import annotations

import os
from datetime import datetime, timezone
from typing import Any

DATABASE_URL = (os.environ.get("DATABASE_URL") or "").strip()

_memory: dict[str, Any] = {
    "chats": [],
    "appointments": [],
    "next_id": 1,
}
_pg = None
_schema_ready = False


def using_database() -> bool:
    return bool(DATABASE_URL)


# Re-export for FastAPI auth checks.
__all__ = [
    "using_database",
    "init_db",
    "save_chat",
    "save_appointment",
    "backend_status",
]


def _next_id() -> int:
    _memory["next_id"] += 1
    return _memory["next_id"]


def _connect():
    global _pg
    if not using_database():
        return None
    if _pg is None:
        import psycopg

        _pg = psycopg.connect(DATABASE_URL, autocommit=True)
    return _pg


def init_db() -> None:
    """Ensure chat/appointment tables exist when Postgres is configured."""
    global _schema_ready
    conn = _connect()
    if conn is None or _schema_ready:
        return

    with conn.cursor() as cur:
        cur.execute(
            """
            CREATE TABLE IF NOT EXISTS chat_messages (
                id BIGSERIAL PRIMARY KEY,
                user_id TEXT NOT NULL,
                session_id TEXT NOT NULL DEFAULT 'patient',
                role TEXT NOT NULL CHECK (role IN ('user', 'ai')),
                text TEXT NOT NULL,
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            )
            """
        )
        cur.execute(
            """
            CREATE TABLE IF NOT EXISTS appointments (
                id BIGSERIAL PRIMARY KEY,
                user_id TEXT NOT NULL,
                symptoms TEXT,
                doctor TEXT,
                status TEXT NOT NULL DEFAULT 'confirmed',
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            )
            """
        )
    _schema_ready = True


def save_chat(user_id: str, session_id: str, role: str, text: str) -> dict[str, Any]:
    init_db()
    conn = _connect()
    if conn is None:
        row = {
            "id": _next_id(),
            "user_id": user_id,
            "session_id": session_id,
            "role": role,
            "text": text,
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        _memory["chats"].append(row)
        _memory["chats"] = _memory["chats"][-200:]
        return row

    with conn.cursor() as cur:
        cur.execute(
            """
            INSERT INTO chat_messages (user_id, session_id, role, text)
            VALUES (%s, %s, %s, %s)
            RETURNING id, user_id, session_id, role, text, created_at
            """,
            (user_id, session_id, role, text),
        )
        rid, uid, sid, rrole, rtext, created = cur.fetchone()
        return {
            "id": rid,
            "user_id": uid,
            "session_id": sid,
            "role": rrole,
            "text": rtext,
            "created_at": created.isoformat() if hasattr(created, "isoformat") else str(created),
        }


def save_appointment(
    user_id: str,
    *,
    symptoms: str,
    doctor: str,
    status: str = "confirmed",
) -> dict[str, Any]:
    init_db()
    conn = _connect()
    if conn is None:
        row = {
            "id": _next_id(),
            "user_id": user_id,
            "symptoms": symptoms,
            "doctor": doctor,
            "status": status,
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        _memory["appointments"].insert(0, row)
        _memory["appointments"] = _memory["appointments"][:100]
        return row

    with conn.cursor() as cur:
        cur.execute(
            """
            INSERT INTO appointments (user_id, symptoms, doctor, status)
            VALUES (%s, %s, %s, %s)
            RETURNING id, user_id, symptoms, doctor, status, created_at
            """,
            (user_id, symptoms, doctor, status),
        )
        rid, uid, symptoms_v, doctor_v, status_v, created = cur.fetchone()
        return {
            "id": rid,
            "user_id": uid,
            "symptoms": symptoms_v,
            "doctor": doctor_v,
            "status": status_v,
            "created_at": created.isoformat() if hasattr(created, "isoformat") else str(created),
        }


def backend_status() -> dict[str, Any]:
    return {
        "database": "postgres" if using_database() else "memory",
        "ready": True,
    }
