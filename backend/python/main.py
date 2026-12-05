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


COUNTRIES = [
    "Guatemala",
    "Belize",
    "El Salvador",
    "Honduras",
    "Nicaragua",
    "Costa Rica",
    "Panama",
    "Colombia",
    "Venezuela",
    "Ecuador",
    "Peru",
    "Bolivia",
    "Brazil",
    "Paraguay",
    "Chile",
    "Argentina",
    "Uruguay",
]


def specialties_for_symptoms(msg: str) -> list[str]:
    m = msg.lower()
    scored: dict[str, int] = {"General Physician": 1}
    if any(word in m for word in ("fever", "cold", "flu", "sick", "dizzy", "nausea")):
        scored["General Physician"] = scored.get("General Physician", 0) + 3
    if any(word in m for word in ("headache", "migraine", "dizzy")):
        scored["Neurology"] = scored.get("Neurology", 0) + 4
    if any(word in m for word in ("stomach", "diarrhea", "nausea")):
        scored["Gastroenterology"] = scored.get("Gastroenterology", 0) + 4
    if any(word in m for word in ("skin", "rash")):
        scored["Dermatology"] = scored.get("Dermatology", 0) + 4
    if any(word in m for word in ("chest", "heart")):
        scored["Cardiology"] = scored.get("Cardiology", 0) + 4
    if any(word in m for word in ("breath", "cough", "lung")):
        scored["Pulmonology"] = scored.get("Pulmonology", 0) + 4
    if any(word in m for word in ("bone", "joint", "knee", "back", "ortho")):
        scored["Orthopedics"] = scored.get("Orthopedics", 0) + 4
    ranked = sorted(scored.items(), key=lambda item: (-item[1], item[0]))
    return [name for name, _ in ranked[:4]]


def blank_state() -> dict:
    return {
        "step": "idle",
        "symptoms": "",
        "specialty_options": [],
        "specialty": "",
        "doctor_label": "",
        "country": "",
        "booked": False,
    }


def process(session_id: str, message: str) -> tuple[str, dict | None]:
    prune_sessions()
    state = sessions.setdefault(session_id, blank_state())
    msg = message.strip()
    lower = msg.lower()
    intent = detect_intent(msg)

    if intent == "thanks":
        return "😊 You're welcome! Take care and stay healthy.", None

    if intent == "greeting" or lower in ("cancel", "restart"):
        sessions[session_id] = blank_state()
        return "👋 Hello! Please describe your symptoms so I can help you.", None

    if state.get("booked"):
        return (
            "👍 Your appointment request is already saved. Describe new symptoms if you need another specialty.",
            None,
        )

    if state["step"] == "select_specialty":
        options = state.get("specialty_options") or []
        choice = None
        if msg.isdigit():
            idx = int(msg) - 1
            if 0 <= idx < len(options):
                choice = options[idx]
        else:
            for specialty in options:
                if lower == specialty.lower() or specialty.lower() in lower:
                    choice = specialty
                    break
        if not choice:
            listing = "\n".join(f"{i}. {name}" for i, name in enumerate(options, start=1))
            return f"Please choose a specialty from the list:\n{listing}", None
        state["specialty"] = choice
        state["step"] = "select_country"
        return (
            f"🩺 Specialty: {choice}\n\n"
            "Named doctors are not loaded from the backend yet.\n"
            "Choose a country for your appointment request (for example Guatemala, Colombia, Peru).\n\n"
            "👉 Type a country name, or cancel.",
            None,
        )

    if state["step"] == "select_country":
        if lower == "cancel":
            sessions[session_id] = blank_state()
            return "❌ Booking cancelled. Describe your symptoms when you are ready.", None
        country = next(
            (c for c in COUNTRIES if lower == c.lower() or c.lower() in lower),
            None,
        )
        if not country:
            return (
                "Please type a Central or South American country "
                "(for example Guatemala, Honduras, Colombia, Brazil), or cancel.",
                None,
            )
        state["country"] = country
        state["doctor_label"] = f"{state['specialty']} specialist · {country}"
        state["step"] = "confirm"
        return (
            "📋 Request summary\n"
            f"Symptoms: {state['symptoms']}\n"
            f"Specialty: {state['specialty']}\n"
            f"Country: {country}\n\n"
            "Named doctors will be assigned once the directory is connected.\n\n"
            "👉 Reply yes to submit this appointment request, or no to cancel.",
            None,
        )

    if state["step"] == "confirm":
        if "yes" in lower:
            state["step"] = "done"
            state["booked"] = True
            return (
                "📨 Appointment request submitted. A care coordinator will match a specialty "
                "doctor and follow up — this is not a confirmed clinic slot yet.",
                {
                    "symptoms": state["symptoms"],
                    "doctor": state.get("doctor_label")
                    or f"{state.get('specialty')} · {state.get('country')}",
                    "status": "requested",
                },
            )
        if "no" in lower:
            sessions[session_id] = blank_state()
            return "❌ Booking cancelled. You can describe your symptoms again.", None
        return "Please reply with 'yes' or 'no' to submit the appointment request.", None

    if intent in ("symptom", "booking", "unknown"):
        if intent == "unknown" and state["step"] == "idle" and not any(
            c.isalpha() for c in msg
        ):
            return "Please describe your symptoms so I can assist you.", None
        if intent == "booking" and not state.get("symptoms"):
            return (
                "Please describe your symptoms first, then I will show matching specialty doctors to choose from.",
                None,
            )

        options = specialties_for_symptoms(msg)
        state["symptoms"] = msg
        state["specialty_options"] = options
        state["specialty"] = ""
        state["doctor_label"] = ""
        state["country"] = ""
        state["step"] = "select_specialty"
        listing = "\n".join(f"{i}. {name}" for i, name in enumerate(options, start=1))
        return (
            f"\n🧠 {get_cause(msg)}\n\n"
            "Based on those symptoms, choose a specialty doctor type:\n"
            f"{listing}\n\n"
            "👉 Reply with a number or specialty name to continue.",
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
    if appointment and appointment.get("status") in ("requested", "confirmed"):
        save_appointment(
            user_id,
            symptoms=appointment.get("symptoms") or "",
            doctor=appointment.get("doctor") or "",
            status=appointment.get("status") or "requested",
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
