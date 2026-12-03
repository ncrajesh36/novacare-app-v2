import os
import secrets
from fastapi import FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from db import backend_status, init_db, save_appointment, save_chat, using_database

app = FastAPI()

ALLOWED_ORIGINS = [
    "http://127.0.0.1:5173",
    "http://localhost:5173",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "Authorization"],
)

MAX_SESSIONS = 200
MAX_MESSAGE_LENGTH = 2000
sessions: dict[str, dict] = {}
BACKEND_TOKEN = (os.environ.get("NOVACARE_BACKEND_TOKEN") or "").strip()


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=MAX_MESSAGE_LENGTH)
    session_id: str = Field(default="patient", max_length=64)


@app.on_event("startup")
def on_startup() -> None:
    init_db()


def require_backend_auth(authorization: str | None) -> None:
    """Protect Postgres-backed writes. Local memory mode stays tokenless."""
    if not using_database():
        return

    if not BACKEND_TOKEN:
        raise HTTPException(
            status_code=503,
            detail="NOVACARE_BACKEND_TOKEN must be set when DATABASE_URL is configured",
        )

    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing bearer token")

    provided = authorization.removeprefix("Bearer ").strip()
    if not provided or not secrets.compare_digest(provided, BACKEND_TOKEN):
        raise HTTPException(status_code=401, detail="Invalid bearer token")


def prune_sessions() -> None:
    if len(sessions) <= MAX_SESSIONS:
        return
    overflow = len(sessions) - MAX_SESSIONS
    for key in list(sessions.keys())[:overflow]:
        sessions.pop(key, None)


def detect_intent(msg: str) -> str:
    text = msg.lower().strip()
    greetings = ("hi", "hello", "hey", "good morning", "good afternoon", "good evening")
    thanks = ("thanks", "thank you", "thx")
    symptom_keywords = (
        "fever",
        "headache",
        "cough",
        "diarrhea",
        "pain",
        "cold",
        "flu",
        "migraine",
        "stomach",
        "rash",
        "skin",
        "chest",
        "breath",
        "sick",
        "hurt",
        "ache",
        "nausea",
        "dizzy",
    )

    if any(word in text for word in greetings) and len(text.split()) <= 4:
        return "greeting"
    if any(word in text for word in thanks):
        return "thanks"
    if "book" in text or "appointment" in text:
        return "booking"
    if any(word in text for word in symptom_keywords):
        return "symptom"
    return "unknown"


def get_cause(msg: str) -> str:
    m = msg.lower()
    if "fever" in m:
        return "Possible causes: viral infection, flu, or bacterial infection."
    if "headache" in m:
        return "Possible causes: stress, dehydration, migraine, or eye strain."
    if "cough" in m:
        return "Possible causes: cold, allergy, or respiratory infection."
    if "diarrhea" in m:
        return "Possible causes: food infection or stomach virus."
    return "Symptoms noted."


def recommend_doctor(msg: str) -> str:
    m = msg.lower()
    if any(word in m for word in ("fever", "cold", "flu")):
        return "General Physician"
    if any(word in m for word in ("headache", "migraine")):
        return "Neurologist"
    if any(word in m for word in ("stomach", "diarrhea")):
        return "Gastroenterologist"
    if any(word in m for word in ("skin", "rash")):
        return "Dermatologist"
    if any(word in m for word in ("chest", "breath")):
        return "Cardiologist / Pulmonologist"
    return "General Physician"


def process(session_id: str, message: str) -> tuple[str, dict | None]:
    prune_sessions()
    state = sessions.setdefault(
        session_id,
        {
            "step": "idle",
            "symptoms": "",
            "doctor": "",
            "booked": False,
        },
    )
    msg = message.strip()
    intent = detect_intent(msg)

    if intent == "thanks":
        return "😊 You're welcome! Take care and stay healthy.", None

    if intent == "greeting":
        state["step"] = "idle"
        return "👋 Hello! Please describe your symptoms so I can help you.", None

    if state.get("booked"):
        return (
            "👍 Your appointment is already confirmed. If you need anything else, let me know.",
            None,
        )

    if state["step"] == "confirm":
        lower = msg.lower()
        if "yes" in lower:
            state["step"] = "done"
            state["booked"] = True
            return (
                "🎉 Appointment confirmed successfully! A doctor will contact you soon.",
                {
                    "symptoms": state["symptoms"],
                    "doctor": state["doctor"],
                    "status": "confirmed",
                },
            )
        if "no" in lower:
            state["step"] = "idle"
            state["symptoms"] = ""
            state["doctor"] = ""
            return "❌ Booking cancelled. You can describe your symptoms again.", None
        return "Please reply with 'yes' or 'no' to confirm appointment.", None

    if intent in ("symptom", "booking", "unknown"):
        if intent == "unknown" and state["step"] == "idle" and not any(
            c.isalpha() for c in msg
        ):
            return "Please describe your symptoms so I can assist you.", None

        cause = get_cause(msg)
        doctor = recommend_doctor(msg)
        state["symptoms"] = msg
        state["doctor"] = doctor
        state["step"] = "confirm"
        return (
            f"\n🧠 {cause}"
            f"\n\n🏥 Recommended Doctor: {doctor}"
            f"\n\n👉 Do you want to book an appointment? (yes/no)\n",
            None,
        )

    return "Please describe your symptoms so I can assist you.", None


@app.post("/chat")
def chat(req: ChatRequest, authorization: str | None = Header(default=None)):
    require_backend_auth(authorization)

    if len(sessions) >= MAX_SESSIONS and req.session_id not in sessions:
        raise HTTPException(status_code=429, detail="Too many active sessions")

    # Never trust a client-supplied user id. Memory mode uses a fixed local principal;
    # Postgres mode uses a server-side service principal after bearer auth.
    user_id = "backend-service" if using_database() else "local-dev"
    session_id = req.session_id.strip() or "patient"

    save_chat(user_id, session_id, "user", req.message)
    reply, appointment = process(session_id, req.message)
    save_chat(user_id, session_id, "ai", reply)
    if appointment and appointment.get("status") == "confirmed":
        save_appointment(
            user_id,
            symptoms=appointment.get("symptoms") or "",
            doctor=appointment.get("doctor") or "",
            status="confirmed",
        )
    return {"reply": reply}


@app.get("/")
def root():
    status = backend_status()
    return {
        "status": "Healthcare AI running",
        **status,
        "authRequired": using_database(),
    }
