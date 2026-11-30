from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, ForeignKey, Index, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.security import new_id
from app.db.base import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = 'users'
    __table_args__ = (Index('ix_users_created_at', 'created_at'),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    email: Mapped[str] = mapped_column(String(320), unique=True, index=True, nullable=False)
    hashed_password: Mapped[str] = mapped_column(Text, nullable=False)
    full_name: Mapped[str | None] = mapped_column(String(160), nullable=True)
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    verification_hash: Mapped[str | None] = mapped_column(String(128), nullable=True)
    reset_hash: Mapped[str | None] = mapped_column(String(128), nullable=True)
    reset_expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    preferences: Mapped[UserPreference | None] = relationship(back_populates='user', uselist=False, cascade='all, delete-orphan')
    alert_preferences: Mapped[AlertPreference | None] = relationship(back_populates='user', uselist=False, cascade='all, delete-orphan')
    saved_locations: Mapped[list[SavedLocation]] = relationship(back_populates='user', cascade='all, delete-orphan')
    search_history: Mapped[list[SearchHistory]] = relationship(back_populates='user', cascade='all, delete-orphan')
    notifications: Mapped[list[Notification]] = relationship(back_populates='user', cascade='all, delete-orphan')
    conversations: Mapped[list[Conversation]] = relationship(back_populates='user', cascade='all, delete-orphan')


class UserPreference(Base):
    __tablename__ = 'user_preferences'

    user_id: Mapped[str] = mapped_column(String(36), ForeignKey('users.id', ondelete='CASCADE'), primary_key=True, nullable=False)
    temperature_unit: Mapped[str] = mapped_column(String(12), default='celsius', nullable=False)
    wind_unit: Mapped[str] = mapped_column(String(8), default='kmh', nullable=False)
    pressure_unit: Mapped[str] = mapped_column(String(8), default='hpa', nullable=False)
    precipitation_unit: Mapped[str] = mapped_column(String(8), default='mm', nullable=False)
    theme: Mapped[str] = mapped_column(String(12), default='dark', nullable=False)
    notifications_enabled: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    alert_email: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user: Mapped[User] = relationship(back_populates='preferences')

