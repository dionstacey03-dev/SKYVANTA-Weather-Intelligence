from __future__ import annotations

import asyncio
import json
from typing import Any

import httpx
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.logging import get_logger
from app.core.security import new_id
from app.models.ai import Conversation, ConversationMessage
from app.schemas.ai import ChatIn, ChatOut
from app.schemas.weather import WeatherBundleOut
from app.services.weather_service import WeatherService, get_weather_service

logger = get_logger(__name__)

DISCLAIMER = (
    'SKYVANTA AI answers are interpretations of live provider data. They are not official warnings or safety advice. '
    'For severe weather decisions, contact your national meteorological service.'
)

SYSTEM_PROMPT = (
    'You are SKYVANTA AI, a weather assistant. You must answer ONLY using the WEATHER CONTEXT supplied by the user. '
    'Never invent temperatures, rain chances, warnings, times or locations. If a value is missing, say it is unavailable. '
    'Clearly distinguish current conditions, forecast and model estimates. Do not claim to issue official warnings. '
    'Keep answers under 160 words and mention uncertainty when discussing forecasts.'
)


def _fmt(value: float | None, suffix: str = '') -> str:
    return 'unavailable' if value is None else f'{value:.1f}{suffix}'


def _context(bundle: WeatherBundleOut) -> dict[str, Any]:
    current = bundle.current
    today = bundle.daily[0] if bundle.daily else None
    tomorrow = bundle.daily[1] if len(bundle.daily) > 1 else None
    return {
        'location': bundle.location.name,
        'data_kind': 'current observation/model estimate and model forecast',
        'source': bundle.source.provider,
        'stale': bundle.stale,
        'current': {
            'condition': current.condition,
            'temperature_c': current.temperature,
            'feels_like_c': current.apparent_temperature,
            'humidity_percent': current.humidity,
            'wind_kmh': current.wind_speed,
            'precipitation_mm': current.precipitation,
            'uv_index': current.uv_index,
        },
        'today': {
            'high_c': today.temperature_max if today else None,
            'low_c': today.temperature_min if today else None,
            'rain_chance_percent': today.precipitation_probability if today else None,
        },
        'tomorrow': {
            'high_c': tomorrow.temperature_max if tomorrow else None,
            'low_c': tomorrow.temperature_min if tomorrow else None,
            'rain_chance_percent': tomorrow.precipitation_probability if tomorrow else None,
        },
        'next_24h': {
            'peak_rain_chance_percent': max(
                [point.precipitation_probability for point in bundle.hourly if point.precipitation_probability is not None],
                default=None,
            ),
            'peak_wind_kmh': max(
                [point.wind_speed for point in bundle.hourly if point.wind_speed is not None],
                default=None,
            ),
            'peak_uv_index': max(
                [point.uv_index for point in bundle.hourly if point.uv_index is not None],
                default=None,
            ),
        },
        'air_quality': {
            'european_aqi': bundle.air_quality.european_aqi if bundle.air_quality else None,
            'pm2_5': bundle.air_quality.pm2_5 if bundle.air_quality else None,
        },
    }


def grounded_reply(message: str, bundle: WeatherBundleOut) -> str:
    """Deterministic responder built only from fetched values (no credentials needed)."""
    text = message.lower()
    ctx = _context(bundle)
    current = ctx['current']
    today = ctx['today']
    tomorrow = ctx['tomorrow']
    next24 = ctx['next_24h']
    location = ctx['location']

    if 'air' in text or 'pollut' in text or 'aqi' in text:
        aqi = ctx['air_quality']['european_aqi']
        pm = ctx['air_quality']['pm2_5']
        if aqi is None:
            return f'Air-quality data for {location} is unavailable from the provider right now. I will not estimate it.'
        return (
            f'The modelled European AQI for {location} is {aqi:.0f}. '
            f'PM2.5 is {_fmt(pm, " µg/m³")}. These are modelled values, not an official station reading.'
        )

    if 'tomorrow' in text or 'next day' in text:
        if tomorrow['high_c'] is None:
            return f'Tomorrow’s forecast for {location} is unavailable from the provider.'
        return (
            f'Tomorrow in {location}, the model forecasts a high of {tomorrow["high_c"]:.1f}°C and a low of '
            f'{_fmt(tomorrow["low_c"], "°C")}, with a peak rain chance of '
            f'{_fmt(tomorrow["rain_chance_percent"], "%")}. Forecast skill decreases with lead time.'
        )

    if 'rain' in text or 'wet' in text or 'umbrella' in text:
        chance = today['rain_chance_percent']
        if chance is None:
            return f'Rain chance data for {location} is unavailable. I will not guess.'
        verdict = 'rain is possible' if chance >= 40 else 'rain is not prominent in the forecast'
        return (
            f'For {location} today, the model gives a peak daily rain chance of {chance:.0f}%, and '
            f'{_fmt(next24["peak_rain_chance_percent"], "%")} in the next 24 hours. So {verdict}. '
            'This is a model estimate, not a guarantee.'
        )

    if 'wear' in text or 'clothes' in text or 'jacket' in text:
        temp = current['temperature_c']
        rain = today['rain_chance_percent']
        wind = current['wind_kmh']
        parts = [f'In {location} it is currently {temp:.1f}°C ({current["condition"]}).']
        if rain is not None and rain >= 40:
            parts.append('With a rain chance around that level, a rain shell is sensible.')
        else:
            parts.append('Rain is not prominent in today’s forecast.')
        if wind is not None and wind >= 30:
            parts.append(f'Wind is about {wind:.0f} km/h, so a light windbreaker may help.')
        return ' '.join(parts)

    if 'outdoor' in text or 'walk' in text or 'hike' in text or 'cycle' in text or 'activity' in text:
        rain = next24['peak_rain_chance_percent']
        wind = next24['peak_wind_kmh']
        if rain is None or wind is None:
            return f'Some data needed for an outdoor assessment in {location} is unavailable, so I cannot score it reliably.'
        suitability = 'reasonable' if rain < 50 and wind < 40 else 'mixed' if rain < 75 else 'poor'
        return (
            f'Outdoor conditions in {location} look {suitability} from the available data: '
            f'peak rain chance {rain:.0f}% and peak wind {wind:.0f} km/h in the next 24 hours. '
            'Check conditions again before heading out.'
        )

    if 'travel' in text or 'trip' in text or 'journey' in text:
        rain = today['rain_chance_percent']
        wind = next24['peak_wind_kmh']
        return (
            f'For travel in {location} today, the forecast high is {_fmt(today["high_c"], "°C")} with '
            f'a rain chance of {_fmt(rain, "%")} and peak wind of {_fmt(wind, " km/h")}. '
            'Re-check nearer departure; this is not a travel safety assessment.'
        )

    if 'explain' in text or 'simple' in text or 'summary' in text or 'weather' in text:
        return (
            f'In {location}, current conditions are {current["condition"]} at {current["temperature_c"]:.1f}°C '
            f'(feels like {_fmt(current["feels_like_c"], "°C")}). Today’s forecast range is '
            f'{_fmt(today["low_c"], "°C")} to {_fmt(today["high_c"], "°C")}, with a rain chance of '
            f'{_fmt(today["rain_chance_percent"], "%")}. The next 24 hours show a peak UV index of '
            f'{_fmt(next24["peak_uv_index"], "")}. These are provider values and model estimates, not official warnings.'
        )

    return (
        f'I can answer using live weather data for {location}. Right now it is {current["condition"]} at '
        f'{current["temperature_c"]:.1f}°C, with today’s high forecast at {_fmt(today["high_c"], "°C")}. '
        f'Ask me about rain, tomorrow, clothing, outdoor plans, air quality or a general explanation.'
    )


class AIService:
    def __init__(self, weather: WeatherService | None = None) -> None:
        self.weather = weather or get_weather_service()

    async def _model_reply(self, payload: ChatIn, ctx: dict[str, Any]) -> str | None:
        user_content = (
            f'QUESTION: {payload.message}\n\n'
            f'WEATHER CONTEXT (JSON):\n{json.dumps(ctx, ensure_ascii=False)}'
        )
        history = [{'role': item.role, 'content': item.content} for item in payload.history[-8:]]
        messages = [{'role': 'system', 'content': SYSTEM_PROMPT}, *history, {'role': 'user', 'content': user_content}]
        try:
            async with httpx.AsyncClient(timeout=20.0) as client:
                if settings.ai_provider == 'openai':
                    response = await client.post(
                        'https://api.openai.com/v1/chat/completions',
                        headers={'Authorization': f'Bearer {settings.openai_api_key}'},
                        json={'model': settings.openai_model, 'messages': messages, 'temperature': 0.2, 'max_tokens': 500},
                    )
                    response.raise_for_status()
                    return response.json()['choices'][0]['message']['content'].strip()
                response = await client.post(
                    f'{settings.ollama_base_url.rstrip("/")}/api/chat',
                    json={'model': settings.ollama_model, 'messages': messages, 'stream': False},
                )
                response.raise_for_status()
                return response.json()['message']['content'].strip()
        except Exception as exc:
            logger.warning('ai_model_failed', provider=settings.ai_provider, error=str(exc))
            return None

    async def ask(self, payload: ChatIn, user_id: str | None = None, db: Session | None = None) -> ChatOut:
        try:
            bundle = await self.weather.get_bundle(
                payload.location.latitude, payload.location.longitude, hours=24, days=2
            )
        except Exception as exc:
            logger.warning('ai_context_unavailable', error=str(exc))
            return ChatOut(
                reply='I could not fetch live weather data right now, so I will not guess. Please try again shortly.',
                provider='grounded',
                grounded=False,
                sources=[],
                conversation_id=None,
                disclaimer=DISCLAIMER,
            )

        ctx = _context(bundle)
        sources = [bundle.source.provider]
        conversation_id = payload.conversation_id

        if user_id and db:
            conversation = self._persist_user_message(db, user_id, payload, conversation_id)
            conversation_id = conversation.id

        if settings.ai_provider != 'grounded':
            model_reply = await self._model_reply(payload, ctx)
            if model_reply:
                reply = model_reply
                provider = settings.ai_provider
                grounded = True
            else:
                reply = grounded_reply(payload.message, bundle)
                provider = 'grounded (model fallback)'
                grounded = True
        else:
            reply = grounded_reply(payload.message, bundle)
            provider = 'grounded'
            grounded = True

        if user_id and db and conversation_id:
            self._persist_assistant_message(db, conversation_id, reply)

        return ChatOut(
            reply=reply,
            provider=provider,
            grounded=grounded,
            sources=sources,
            conversation_id=conversation_id,
            disclaimer=DISCLAIMER,
        )

    @staticmethod
    def _persist_user_message(db: Session, user_id: str, payload: ChatIn, conversation_id: str | None) -> Conversation:
        conversation = None
        if conversation_id:
            conversation = db.query(Conversation).filter(
                Conversation.id == conversation_id, Conversation.user_id == user_id
            ).first()
        if conversation is None:
            conversation = Conversation(id=new_id(), user_id=user_id, title=payload.message[:80])
            db.add(conversation)
            db.flush()
        db.add(ConversationMessage(
            id=new_id(), conversation_id=conversation.id, role='user', content=payload.message
        ))
        db.commit()
        return conversation

    @staticmethod
    def _persist_assistant_message(db: Session, conversation_id: str, content: str) -> None:
        db.add(ConversationMessage(id=new_id(), conversation_id=conversation_id, role='assistant', content=content))
        db.commit()


_service: AIService | None = None


def get_ai_service() -> AIService:
    global _service
    if _service is None:
        _service = AIService()
    return _service
