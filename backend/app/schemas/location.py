from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.weather import LocationOut


class SavedLocationIn(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    country: str = Field(default='', max_length=120)
    admin1: str | None = Field(default=None, max_length=160)
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    timezone: str | None = Field(default=None, max_length=80)


class SavedLocationOut(BaseModel):
    id: str
    location: LocationOut
    is_favorite: bool
    is_default: bool
    created_at: datetime


class SavedLocationUpdateIn(BaseModel):
    is_favorite: bool | None = None
    is_default: bool | None = None


class SearchHistoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    query: str
    location_name: str
    latitude: float
    longitude: float
    searched_at: datetime


class NotificationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    title: str
    body: str
    severity: str
    source_type: str
    is_read: bool
    created_at: datetime
