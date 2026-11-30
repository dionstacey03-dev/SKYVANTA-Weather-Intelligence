from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, EmailStr, Field


class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=10, max_length=128)
    full_name: str | None = Field(default=None, max_length=160)


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class UserOut(BaseModel):
    id: str
    email: str
    full_name: str | None = None
    is_verified: bool
    created_at: datetime


class AuthResponse(BaseModel):
    user: UserOut
    csrf_token: str
    message: str | None = None


class MeResponse(BaseModel):
    authenticated: bool
    user: UserOut | None = None
    csrf_token: str | None = None


class ProfileUpdateIn(BaseModel):
    full_name: str | None = Field(default=None, max_length=160)
    email: EmailStr | None = None


class PasswordResetRequestIn(BaseModel):
    email: EmailStr


class PasswordResetConfirmIn(BaseModel):
    token: str = Field(min_length=10)
    password: str = Field(min_length=10, max_length=128)


class MessageOut(BaseModel):
    message: str


class PreferencesOut(BaseModel):
    temperature_unit: str = 'celsius'
    wind_unit: str = 'kmh'
    pressure_unit: str = 'hpa'
    precipitation_unit: str = 'mm'
    theme: str = 'dark'
    notifications_enabled: bool = True
    alert_email: bool = False
    alert_high_uv: bool = True
    alert_heavy_rain: bool = True
    alert_strong_wind: bool = True
    alert_poor_air: bool = True
    alert_high_temperature: bool = True


class PreferencesUpdate(BaseModel):
    temperature_unit: str | None = None
    wind_unit: str | None = None
    pressure_unit: str | None = None
    precipitation_unit: str | None = None
    theme: str | None = None
    notifications_enabled: bool | None = None
    alert_email: bool | None = None
    high_uv: bool | None = None
    heavy_rain: bool | None = None
    strong_wind: bool | None = None
    poor_air: bool | None = None
    high_temperature: bool | None = None
    alert_high_uv: bool | None = None
    alert_heavy_rain: bool | None = None
    alert_strong_wind: bool | None = None
    alert_poor_air: bool | None = None
    alert_high_temperature: bool | None = None
