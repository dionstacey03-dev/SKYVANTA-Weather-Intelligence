from __future__ import annotations

from fastapi import APIRouter, Depends, Query

from app.api.deps import CurrentUser, OptionalUser, DbSession, rate_limit, require_csrf, require_csrf_strict, verify_origin
from app.models.ai import Conversation
from app.schemas.ai import ChatIn, ChatOut, ConversationOut
from app.services.ai_service import get_ai_service
from app.schemas.auth import MessageOut
from sqlalchemy import select

router = APIRouter(tags=['SKYVANTA AI'])


@router.post('/ai/chat', response_model=ChatOut, dependencies=[Depends(verify_origin), Depends(require_csrf), Depends(rate_limit)])
async def chat(payload: ChatIn, user: OptionalUser, db: DbSession) -> ChatOut:
    return await get_ai_service().ask(payload, user_id=user.id if user else None, db=db)


@router.get('/ai/conversations', response_model=list[ConversationOut], dependencies=[Depends(rate_limit)])
async def conversations(
    user: CurrentUser,
    db: DbSession,
    limit: int = Query(default=20, ge=1, le=50),
) -> list[ConversationOut]:
    rows = db.scalars(
        select(Conversation).where(Conversation.user_id == user.id).order_by(Conversation.created_at.desc()).limit(limit)
    ).all()
    return [
        ConversationOut(id=row.id, title=row.title, created_at=row.created_at.isoformat())
        for row in rows
    ]


@router.delete('/ai/conversations/{conversation_id}', response_model=MessageOut, dependencies=[Depends(verify_origin), Depends(require_csrf_strict)])
async def delete_conversation(conversation_id: str, user: CurrentUser, db: DbSession) -> MessageOut:
    row = db.get(Conversation, conversation_id)
    if not row or row.user_id != user.id:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail='Conversation not found.')
    db.delete(row)
    db.commit()
    return MessageOut(message='Conversation deleted.')
