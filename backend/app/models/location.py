from __future__ import annotations

from datetime import datetime

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Index, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.security import new_id
from app.db.base import Base
from app.models.common import utcnow


class SavedLocation(Base):
    __tablename__ = 'saved_locations'
    __table_args__ = (
        Index('ix_saved_locations_user_created', 'user_id', 'created_at'),
        Index('ix_saved_locations_user_favorite', 'user_id', 'is_favorite'),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    country: Mapped[str] = mapped_column(String(120), nullable=False, default='')
    admin1: Mapped[str | None] = mapped_column(String(160), nullable=True)
    latitude: Mapped[float] = mapped_column(Float, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, nullable=False)
    timezone: Mapped[str | None] = mapped_column(String(80), nullable=True)
    is_favorite: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_default: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    user: Mapped['User'] = relationship(back_populates='saved_locations')


class SearchHistory(Base):
    __tablename__ = 'search_history'
    __table_args__ = (Index('ix_search_history_user_time', 'user_id', 'searched_at'),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    query: Mapped[str] = mapped_column(String(240), nullable=False, default='')
    location_name: Mapped[str] = mapped_column(String(240), nullable=False)
    latitude: Mapped[float] = mapped_column(Float, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, nullable=False)
    searched_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    user: Mapped['User'] = relationship(back_populates='search_history')
