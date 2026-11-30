from __future__ import annotations

from datetime import datetime

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Index, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.security import new_id
from app.db.base import Base
from app.models.common import utcnow


class AlertPreference(Base):
    __tablename__ = 'alert_preferences'

    user_id: Mapped[str] = mapped_column(String(36), ForeignKey('users.id', ondelete='CASCADE'), primary_key=True, nullable=False)
    high_uv: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    heavy_rain: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    strong_wind: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    poor_air: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    high_temperature: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    low_temperature: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    thunderstorm: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    rain_threshold_mm: Mapped[float] = mapped_column(Float, default=5.0, nullable=False)
    wind_threshold_kmh: Mapped[float] = mapped_column(Float, default=50.0, nullable=False)
    heat_threshold_c: Mapped[float] = mapped_column(Float, default=35.0, nullable=False)
    cold_threshold_c: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    uv_threshold: Mapped[float] = mapped_column(Float, default=6.0, nullable=False)
    aqi_threshold: Mapped[float] = mapped_column(Float, default=60.0, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user: Mapped['User'] = relationship(back_populates='alert_preferences')


class Notification(Base):
    __tablename__ = 'notifications'
    __table_args__ = (Index('ix_notifications_user_created', 'user_id', 'created_at'),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    title: Mapped[str] = mapped_column(String(240), nullable=False)
    body: Mapped[str] = mapped_column(Text, nullable=False)
    severity: Mapped[str] = mapped_column(String(20), default='info', nullable=False)
    source_type: Mapped[str] = mapped_column(String(20), default='derived', nullable=False)
    is_read: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    user: Mapped['User'] = relationship(back_populates='notifications')
