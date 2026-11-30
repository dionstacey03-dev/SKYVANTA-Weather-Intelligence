from __future__ import annotations

from datetime import date, datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, Response

from app.api.deps import rate_limit, require_csrf, verify_origin
from app.core.errors import ServiceError
from app.providers.base import ProviderError
from app.schemas.weather import (
    AirQualityOut,
    AlertResponseOut,
    CompareBatchIn,
    CompareOut,
    DailyResponseOut,
    GeocodeOut,
    HistoricalResponseOut,
    HourlyResponseOut,
    InsightOut,
    MapPointsOut,
    ReportIn,
    TravelIn,
    TravelResponseOut,
    WeatherBundleOut,
)
from app.services.alert_service import get_alert_service
from app.services.insight_service import get_insight_service
from app.services.report_service import get_report_service
from app.services.weather_service import get_weather_service, location_from_provider

router = APIRouter(prefix='', tags=['Weather'])


def _coords(
    latitude: float = Query(ge=-90, le=90),
    longitude: float = Query(ge=-180, le=180),
) -> tuple[float, float]:
    return latitude, longitude


@router.get('/weather/current', response_model=WeatherBundleOut, dependencies=[Depends(rate_limit)])
async def current(latitude: float = Query(ge=-90, le=90), longitude: float = Query(ge=-180, le=180)) -> WeatherBundleOut:
    return await get_weather_service().get_bundle(latitude, longitude, hours=24, days=7)


@router.get('/weather/hourly', response_model=HourlyResponseOut, dependencies=[Depends(rate_limit)])
async def hourly(
    latitude: float = Query(ge=-90, le=90),
    longitude: float = Query(ge=-180, le=180),
    hours: int = Query(default=48, ge=1, le=48),
) -> HourlyResponseOut:
    return await get_weather_service().get_hourly(latitude, longitude, hours)


@router.get('/weather/daily', response_model=DailyResponseOut, dependencies=[Depends(rate_limit)])
async def daily(
    latitude: float = Query(ge=-90, le=90),
    longitude: float = Query(ge=-180, le=180),
    days: int = Query(default=14, ge=1, le=14),
) -> DailyResponseOut:
    return await get_weather_service().get_daily(latitude, longitude, days)


@router.get('/air-quality', response_model=AirQualityOut | None, dependencies=[Depends(rate_limit)])
async def air_quality(
    latitude: float = Query(ge=-90, le=90),
    longitude: float = Query(ge=-180, le=180),
) -> AirQualityOut | None:
    return await get_weather_service().get_air_quality(latitude, longitude)


@router.get('/geocoding/search', response_model=list[GeocodeOut], dependencies=[Depends(rate_limit)])
async def geocode(
    query: str = Query(min_length=1, max_length=120),
    limit: int = Query(default=8, ge=1, le=10),
) -> list[GeocodeOut]:
    service = get_weather_service()
    try:
        results = await service.provider.geocode(query.strip(), limit)
    except ProviderError as exc:
        raise ServiceError(exc.message, 502, 'geocoding_unavailable') from exc
    return [location_from_provider(item) for item in results]


@router.get('/geocoding/reverse', response_model=GeocodeOut, dependencies=[Depends(rate_limit)])
async def reverse_geocode(
    latitude: float = Query(ge=-90, le=90),
    longitude: float = Query(ge=-180, le=180),
) -> GeocodeOut:
    return await get_weather_service().resolve_location(latitude, longitude)


@router.get('/alerts', response_model=AlertResponseOut, dependencies=[Depends(rate_limit)])
async def alerts(
    latitude: float = Query(ge=-90, le=90),
    longitude: float = Query(ge=-180, le=180),
) -> AlertResponseOut:
    return await get_alert_service().alerts(latitude, longitude)


@router.get('/historical', response_model=HistoricalResponseOut, dependencies=[Depends(rate_limit)])
async def historical(
    latitude: float = Query(ge=-90, le=90),
    longitude: float = Query(ge=-180, le=180),
    start_date: date = Query(),
    end_date: date = Query(),
) -> HistoricalResponseOut:
    today = datetime.now(timezone.utc).date()
    if start_date > end_date:
        raise HTTPException(status_code=422, detail='Start date must be before end date.')
    if end_date >= today:
        raise HTTPException(status_code=422, detail='End date must be in the past. Open-Meteo archive begins after the day completes.')
    if start_date < date(1940, 1, 1):
        raise HTTPException(status_code=422, detail='Open-Meteo archive coverage starts in 1940.')
    if (end_date - start_date).days > 366:
        raise HTTPException(status_code=422, detail='Request at most one year of historical data at a time.')
    return await get_weather_service().get_history(latitude, longitude, start_date, end_date)


@router.get('/insights', response_model=InsightOut, dependencies=[Depends(rate_limit)])
async def insights(
    latitude: float = Query(ge=-90, le=90),
    longitude: float = Query(ge=-180, le=180),
) -> InsightOut:
    return await get_insight_service().insights(latitude, longitude)


@router.post('/weather/compare', response_model=list[CompareOut], dependencies=[Depends(verify_origin), Depends(require_csrf), Depends(rate_limit)])
async def compare(payload: CompareBatchIn) -> list[CompareOut]:
    return await get_weather_service().compare(payload.locations)


@router.post('/travel', response_model=TravelResponseOut, dependencies=[Depends(verify_origin), Depends(require_csrf), Depends(rate_limit)])
async def travel(payload: TravelIn) -> TravelResponseOut:
    if payload.end_date < payload.start_date:
        raise HTTPException(status_code=422, detail='Return date must be after departure.')
    if payload.start_date < datetime.now(timezone.utc).date():
        raise HTTPException(status_code=422, detail='Departure date cannot be in the past.')
    return await get_weather_service().travel(payload)


@router.get('/map/points', response_model=MapPointsOut, dependencies=[Depends(rate_limit)])
async def map_points(
    north: float = Query(ge=-90, le=90),
    south: float = Query(ge=-90, le=90),
    east: float = Query(ge=-180, le=180),
    west: float = Query(ge=-180, le=180),
    layer: str = Query(default='temperature', pattern='^(temperature|precipitation|wind|cloud)$'),
) -> MapPointsOut:
    if north <= south or east <= west:
        raise HTTPException(status_code=422, detail='Map bounds must have north > south and east > west.')
    return await get_weather_service().map_points(north, south, east, west, layer)


@router.get('/map/radar', dependencies=[Depends(rate_limit)])
async def radar_status() -> dict:
    return await get_weather_service().radar_status()


@router.post('/reports/weather.pdf', dependencies=[Depends(verify_origin), Depends(require_csrf), Depends(rate_limit)])
async def weather_report(payload: ReportIn) -> Response:
    pdf = await get_report_service().build_pdf(payload)
    filename = f'SKYVANTA-{payload.location.name.replace(" ", "-")}.pdf'
    return Response(
        content=pdf,
        media_type='application/pdf',
        headers={'Content-Disposition': f'attachment; filename="{filename}"'},
    )
