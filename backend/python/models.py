"""Shared request/response shapes for the local FastAPI backend."""

from pydantic import BaseModel, Field


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    session_id: str = Field(default="patient", max_length=64)
