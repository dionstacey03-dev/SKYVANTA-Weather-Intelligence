from __future__ import annotations

from pydantic import BaseModel, Field

from app.schemas.weather import LocationOut


class ChatLocationIn(BaseModel):
    name: str = Field(max_length=200)
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    country: str = ''
    timezone: str | None = None


class ChatMessageIn(BaseModel):
    role: str = Field(pattern='^(user|assistant)$')
    content: str = Field(min_length=1, max_length=4000)


class ChatIn(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    location: ChatLocationIn
    history: list[ChatMessageIn] = Field(default_factory=list, max_length=12)
    conversation_id: str | None = None


class ChatOut(BaseModel):
    reply: str
    provider: str
    grounded: bool
    sources: list[str]
    conversation_id: str | None = None
    disclaimer: str


class ConversationOut(BaseModel):
    id: str
    title: str
    created_at: str
