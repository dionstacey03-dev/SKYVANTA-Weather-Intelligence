from __future__ import annotations

import smtplib
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import ValidationError
from sqlalchemy.exc import IntegrityError

from app.api.deps import DbSession, CurrentUser, OptionalUser, get_optional_user, rate_limit, require_csrf, require_csrf_strict, verify_origin
from app.core.config import settings
from app.core.ratelimit import limiter
from app.core.security import (
    CSRF_COOKIE,
    SESSION_COOKIE,
    cookie_settings,
    create_token,
    csrf_cookie_value,
    decode_token,
    hash_password,
    new_id,
    new_token,
    token_hash,
    verify_password,
)
from app.models.alert import AlertPreference
from app.models.user import User, UserPreference
from app.schemas.auth import (
    AuthResponse,
    LoginIn,
    MeResponse,
    MessageOut,
    PasswordResetConfirmIn,
    PasswordResetRequestIn,
    PreferencesOut,
    PreferencesUpdate,
    ProfileUpdateIn,
    RegisterIn,
    UserOut,
)

router = APIRouter(prefix='/auth', tags=['Authentication'])
account_router = APIRouter(tags=['Account'])


def _user_out(user: User) -> UserOut:
    return UserOut(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        is_verified=user.is_verified,
        created_at=user.created_at,
    )


def _set_auth_cookies(response: Response, token: str) -> None:
    max_age = settings.access_token_minutes * 60
    settings_cookie = cookie_settings()
    response.set_cookie(SESSION_COOKIE, token, max_age=max_age, **settings_cookie)
    response.set_cookie(
        CSRF_COOKIE,
        csrf_cookie_value(token),
        max_age=max_age,
        httponly=False,
        secure=settings.is_production,
        samesite='none' if settings.is_production else 'lax',
        path='/',
    )


def _clear_auth_cookies(response: Response) -> None:
    response.delete_cookie(SESSION_COOKIE, path='/')
    response.delete_cookie(CSRF_COOKIE, path='/')


@router.post('/register', response_model=AuthResponse, dependencies=[Depends(verify_origin), Depends(rate_limit)])
async def register(payload: RegisterIn, response: Response, db: DbSession) -> AuthResponse:
    existing = db.query(User).filter(User.email == payload.email.lower()).first()
    if existing:
        raise HTTPException(status_code=409, detail='An account with this email already exists.')

    user = User(
        id=new_id(),
        email=payload.email.lower(),
        hashed_password=hash_password(payload.password),
        full_name=payload.full_name,
        is_verified=False,
        created_at=datetime.now(timezone.utc),
    )
    db.add(user)
    db.flush()
    db.add(UserPreference(user_id=user.id))
    db.add(AlertPreference(user_id=user.id))
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=409, detail='An account with this email already exists.') from exc

    token = create_token(user.id)
    _set_auth_cookies(response, token)
    return AuthResponse(user=_user_out(user), csrf_token=csrf_cookie_value(token), message='Account created.')


@router.post('/login', response_model=AuthResponse, dependencies=[Depends(verify_origin), Depends(rate_limit)])
async def login(payload: LoginIn, response: Response, db: DbSession) -> AuthResponse:
    user = db.query(User).filter(User.email == payload.email.lower()).first()
    if not user or not verify_password(payload.password, user.hashed_password):
        await limiter.check(f'login-fail:{payload.email.lower()}')
        raise HTTPException(status_code=401, detail='Incorrect email or password.')
    token = create_token(user.id)
    _set_auth_cookies(response, token)
    return AuthResponse(user=_user_out(user), csrf_token=csrf_cookie_value(token), message='Signed in.')


@router.get('/me', response_model=MeResponse, dependencies=[Depends(rate_limit)])
async def me(request: Request, user: OptionalUser) -> MeResponse:
    token = request.cookies.get(SESSION_COOKIE)
    return MeResponse(
        authenticated=user is not None,
        user=_user_out(user) if user else None,
        csrf_token=csrf_cookie_value(token) if token and user else None,
    )


@router.post('/logout', response_model=MessageOut, dependencies=[Depends(verify_origin), Depends(require_csrf_strict)])
async def logout(response: Response) -> MessageOut:
    _clear_auth_cookies(response)
    return MessageOut(message='Signed out.')


@router.patch('/me', response_model=UserOut, dependencies=[Depends(verify_origin), Depends(require_csrf_strict)])
async def update_profile(payload: ProfileUpdateIn, user: CurrentUser, db: DbSession) -> UserOut:
    if payload.email and payload.email.lower() != user.email:
        duplicate = db.query(User).filter(User.email == payload.email.lower()).first()
        if duplicate:
            raise HTTPException(status_code=409, detail='This email address is already in use.')
        user.email = payload.email.lower()
        user.is_verified = False
    if payload.full_name is not None:
        user.full_name = payload.full_name or None
    db.commit()
    return _user_out(user)


@router.post('/password-reset/request', response_model=MessageOut, dependencies=[Depends(verify_origin), Depends(rate_limit)])
async def request_password_reset(payload: PasswordResetRequestIn, db: DbSession) -> MessageOut:
    generic = 'If an account exists for that email, reset instructions have been prepared.'
    # Check delivery capability before looking up the account. This keeps the
    # response identical for known and unknown emails while being transparent
    # that production cannot deliver a reset message until SMTP is configured.
    if settings.is_production and not settings.email_configured:
        return MessageOut(message='Password reset email delivery is not configured. Please contact the site administrator.')
    user = db.query(User).filter(User.email == payload.email.lower()).first()
    if not user:
        return MessageOut(message=generic)
    token = create_token(user.id, purpose='reset', expires_minutes=settings.reset_token_minutes)
    user.reset_hash = token_hash(token)
    user.reset_expires_at = datetime.now(timezone.utc) + timedelta(minutes=settings.reset_token_minutes)
    db.commit()

    if settings.email_configured:
        message = EmailMessage()
        message['Subject'] = 'Reset your SKYVANTA password'
        message['From'] = settings.email_from
        message['To'] = user.email
        message.set_content(f'Use this token to reset your password: {token}\n\nIt expires in {settings.reset_token_minutes} minutes.')
        try:
            with smtplib.SMTP(settings.smtp_host, settings.smtp_port) as smtp:
                smtp.starttls()
                smtp.login(settings.smtp_user, settings.smtp_password)
                smtp.send_message(message)
        except Exception:
            user.reset_hash = None
            user.reset_expires_at = None
            db.commit()
            return MessageOut(message=generic)
        return MessageOut(message=generic)

    if settings.is_production:
        return MessageOut(message=generic)
    return MessageOut(message=f'Email delivery is not configured. Development reset token: {token}')


@router.post('/password-reset/confirm', response_model=MessageOut, dependencies=[Depends(verify_origin), Depends(rate_limit)])
async def confirm_password_reset(payload: PasswordResetConfirmIn, db: DbSession) -> MessageOut:
    claims = decode_token(payload.token, purpose='reset')
    if not claims:
        raise HTTPException(status_code=400, detail='This reset token is invalid or has expired.')
    user = db.get(User, claims.get('sub'))
    if not user or not user.reset_hash or user.reset_hash != token_hash(payload.token):
        raise HTTPException(status_code=400, detail='This reset token is invalid or has expired.')
    if user.reset_expires_at and user.reset_expires_at.replace(tzinfo=user.reset_expires_at.tzinfo or timezone.utc) < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail='This reset token has expired.')
    user.hashed_password = hash_password(payload.password)
    user.reset_hash = None
    user.reset_expires_at = None
    db.commit()
    return MessageOut(message='Password updated. You can now sign in.')


# Preferences and account data are kept under /api/v1 but reuse the auth router prefix.
@account_router.get('/preferences', response_model=PreferencesOut, include_in_schema=True)
async def get_preferences(user: OptionalUser) -> PreferencesOut:
    if not user:
        return PreferencesOut()
    data: dict = {}
    if user.preferences:
        for field in [
            'temperature_unit', 'wind_unit', 'pressure_unit', 'precipitation_unit', 'theme',
            'notifications_enabled', 'alert_email',
        ]:
            data[field] = getattr(user.preferences, field)
    if user.alert_preferences:
        mapping = {
            'high_uv': 'alert_high_uv', 'heavy_rain': 'alert_heavy_rain',
            'strong_wind': 'alert_strong_wind', 'poor_air': 'alert_poor_air',
            'high_temperature': 'alert_high_temperature',
        }
        for source, target in mapping.items():
            data[target] = getattr(user.alert_preferences, source)
    return PreferencesOut(**data)


@account_router.put('/preferences', response_model=PreferencesOut, dependencies=[Depends(verify_origin), Depends(require_csrf_strict)])
async def update_preferences(payload: PreferencesUpdate, user: CurrentUser, db: DbSession) -> PreferencesOut:
    allowed_units = {
        'temperature_unit': {'celsius', 'fahrenheit'},
        'wind_unit': {'kmh', 'mph', 'ms'},
        'pressure_unit': {'hpa', 'inhg', 'mmhg'},
        'precipitation_unit': {'mm', 'inch'},
        'theme': {'dark', 'light', 'system'},
    }
    values = payload.model_dump(exclude_none=True)
    for field, choices in allowed_units.items():
        if field in values and values[field] not in choices:
            raise HTTPException(status_code=422, detail=f'Invalid value for {field}.')

    prefs = user.preferences
    if prefs is None:
        prefs = UserPreference(user_id=user.id)
        db.add(prefs)
    alerts = user.alert_preferences
    if alerts is None:
        alerts = AlertPreference(user_id=user.id)
        db.add(alerts)

    pref_fields = set(UserPreference.__table__.columns.keys()) - {'user_id', 'updated_at'}
    alert_fields = set(AlertPreference.__table__.columns.keys()) - {'user_id', 'updated_at'}
    alert_aliases = {
        'alert_high_uv': 'high_uv', 'alert_heavy_rain': 'heavy_rain',
        'alert_strong_wind': 'strong_wind', 'alert_poor_air': 'poor_air',
        'alert_high_temperature': 'high_temperature',
    }
    for key, value in values.items():
        if key in pref_fields:
            setattr(prefs, key, value)
        elif key in alert_fields:
            setattr(alerts, key, value)
        elif key in alert_aliases:
            setattr(alerts, alert_aliases[key], value)
    db.commit()
    return await get_preferences(user)
