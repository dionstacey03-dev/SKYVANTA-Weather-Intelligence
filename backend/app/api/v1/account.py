from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select

from app.api.deps import CurrentUser, DbSession, rate_limit, require_csrf, require_csrf_strict, verify_origin
from app.models.location import SavedLocation, SearchHistory
from app.models.alert import Notification
from app.schemas.location import (
    NotificationOut,
    SavedLocationIn,
    SavedLocationOut,
    SavedLocationUpdateIn,
    SearchHistoryOut,
)
from app.schemas.weather import LocationOut

router = APIRouter(tags=['Account data'])


def _saved_out(item: SavedLocation) -> SavedLocationOut:
    return SavedLocationOut(
        id=item.id,
        location=LocationOut(
            id=item.id,
            name=item.name,
            country=item.country,
            admin1=item.admin1,
            latitude=item.latitude,
            longitude=item.longitude,
            timezone=item.timezone,
        ),
        is_favorite=item.is_favorite,
        is_default=item.is_default,
        created_at=item.created_at,
    )


@router.get('/locations', response_model=list[SavedLocationOut], dependencies=[Depends(rate_limit)])
async def list_locations(user: CurrentUser, db: DbSession) -> list[SavedLocationOut]:
    rows = db.scalars(
        select(SavedLocation).where(SavedLocation.user_id == user.id).order_by(SavedLocation.created_at.desc())
    ).all()
    return [_saved_out(item) for item in rows]


@router.post('/locations', response_model=SavedLocationOut, dependencies=[Depends(verify_origin), Depends(require_csrf_strict)])
async def save_location(payload: SavedLocationIn, user: CurrentUser, db: DbSession) -> SavedLocationOut:
    existing = db.scalar(
        select(SavedLocation).where(
            SavedLocation.user_id == user.id,
            SavedLocation.latitude == payload.latitude,
            SavedLocation.longitude == payload.longitude,
        )
    )
    if existing:
        return _saved_out(existing)
    item = SavedLocation(
        user_id=user.id,
        name=payload.name,
        country=payload.country,
        admin1=payload.admin1,
        latitude=payload.latitude,
        longitude=payload.longitude,
        timezone=payload.timezone,
    )
    db.add(item)
    db.add(SearchHistory(
        user_id=user.id,
        query=payload.name,
        location_name=payload.name,
        latitude=payload.latitude,
        longitude=payload.longitude,
    ))
    db.commit()
    db.refresh(item)
    return _saved_out(item)


@router.patch('/locations/{location_id}', response_model=SavedLocationOut, dependencies=[Depends(verify_origin), Depends(require_csrf_strict)])
async def update_location(location_id: str, payload: SavedLocationUpdateIn, user: CurrentUser, db: DbSession) -> SavedLocationOut:
    item = db.get(SavedLocation, location_id)
    if not item or item.user_id != user.id:
        raise HTTPException(status_code=404, detail='Saved location not found.')
    if payload.is_favorite is not None:
        item.is_favorite = payload.is_favorite
    if payload.is_default is not None:
        if payload.is_default:
            others = db.scalars(
                select(SavedLocation).where(SavedLocation.user_id == user.id, SavedLocation.is_default.is_(True))
            ).all()
            for other in others:
                other.is_default = False
        item.is_default = payload.is_default
    db.commit()
    db.refresh(item)
    return _saved_out(item)


@router.delete('/locations/{location_id}', dependencies=[Depends(verify_origin), Depends(require_csrf_strict)])
async def delete_location(location_id: str, user: CurrentUser, db: DbSession) -> dict[str, str]:
    item = db.get(SavedLocation, location_id)
    if not item or item.user_id != user.id:
        raise HTTPException(status_code=404, detail='Saved location not found.')
    db.delete(item)
    db.commit()
    return {'message': 'Location removed.'}


@router.get('/history', response_model=list[SearchHistoryOut], dependencies=[Depends(rate_limit)])
async def search_history(
    user: CurrentUser,
    db: DbSession,
    limit: int = Query(default=30, ge=1, le=100),
) -> list[SearchHistoryOut]:
    rows = db.scalars(
        select(SearchHistory).where(SearchHistory.user_id == user.id).order_by(SearchHistory.searched_at.desc()).limit(limit)
    ).all()
    return [SearchHistoryOut.model_validate(row) for row in rows]


@router.get('/notifications', response_model=list[NotificationOut], dependencies=[Depends(rate_limit)])
async def notifications(
    user: CurrentUser,
    db: DbSession,
    limit: int = Query(default=50, ge=1, le=100),
) -> list[NotificationOut]:
    rows = db.scalars(
        select(Notification).where(Notification.user_id == user.id).order_by(Notification.created_at.desc()).limit(limit)
    ).all()
    return [NotificationOut.model_validate(row) for row in rows]


@router.post('/notifications/{notification_id}/read', dependencies=[Depends(verify_origin), Depends(require_csrf_strict)])
async def mark_notification_read(notification_id: str, user: CurrentUser, db: DbSession) -> dict[str, str]:
    item = db.get(Notification, notification_id)
    if not item or item.user_id != user.id:
        raise HTTPException(status_code=404, detail='Notification not found.')
    item.is_read = True
    db.commit()
    return {'message': 'Notification marked as read.'}
