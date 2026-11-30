from __future__ import annotations

from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Index, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.security import new_id
from app.db.base import Base
from app.models.common import utcnow


class Conversation(Base):
    __tablename__ = 'ai_conversations'
    __table_args__ = (Index('ix_ai_conversations_user_created', 'user_id', 'created_at'),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    title: Mapped[str] = mapped_column(String(240), nullable=False, default='Weather conversation')
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    user: Mapped['User'] = relationship(back_populates='conversations')
    messages: Mapped[list[ConversationMessage]] = relationship(back_populates='conversation', cascade='all, delete-orphan')


class ConversationMessage(Base):
    __tablename__ = 'ai_messages'
    __table_args__ = (Index('ix_ai_messages_conversation', 'conversation_id'),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    conversation_id: Mapped[str] = mapped_column(String(36), ForeignKey('ai_conversations.id', ondelete='CASCADE'), nullable=False)
    role: Mapped[str] = mapped_column(String(16), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    conversation: Mapped['Conversation'] = relationship(back_populates='messages')
