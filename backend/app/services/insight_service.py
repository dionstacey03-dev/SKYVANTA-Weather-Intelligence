from __future__ import annotations

from app.schemas.weather import ActivityScoreOut, InsightOut
from app.services.weather_service import WeatherService, get_weather_service

UNCERTAINTY = (
    'Forecast uncertainty increases with lead time. Model forecast skill decreases beyond seven days. '
    'These scores are interpretations of the displayed data, not safety guarantees or official guidance.'
)


class InsightService:
    def __init__(self, weather: WeatherService | None = None) -> None:
        self.weather = weather or get_weather_service()

    async def insights(self, latitude: float, longitude: float) -> InsightOut:
        bundle = await self.weather.get_bundle(latitude, longitude, hours=24, days=7)
        current = bundle.current
        today = bundle.daily[0] if bundle.daily else None
        tomorrow = bundle.daily[1] if len(bundle.daily) > 1 else None
        rain_chance = max(
            [point.precipitation_probability for point in bundle.hourly if point.precipitation_probability is not None],
            default=None,
        )
        peak_uv = max([point.uv_index for point in bundle.hourly if point.uv_index is not None], default=None)
        peak_wind = max([point.wind_speed for point in bundle.hourly if point.wind_speed is not None], default=None)

        insights: list[str] = []
        if today:
            insights.append(
                f'Today’s model range is {today.temperature_min:.1f}°C to {today.temperature_max:.1f}°C '
                f'with a peak rain chance of {today.precipitation_probability:.0f}%.' if today.precipitation_probability is not None
                else f'Today’s model range is {today.temperature_min:.1f}°C to {today.temperature_max:.1f}°C.'
            )
        if tomorrow:
            change = tomorrow.temperature_max - today.temperature_max if today else 0.0
            direction = 'warmer' if change > 0.5 else 'cooler' if change < -0.5 else 'similar'
            insights.append(f'Tomorrow is forecast to be {direction} than today (high {tomorrow.temperature_max:.1f}°C).')
        if current.condition:
            insights.append(f'Current provider condition: {current.condition}.')
        if rain_chance is not None:
            insights.append(f'Highest hourly precipitation probability in the next 24 hours is {rain_chance:.0f}%.')
        if peak_uv is not None:
            insights.append(f'Peak UV index in the next 24 hours is {peak_uv:.1f}.')
        if not insights:
            insights.append('No derived insights could be computed because the provider returned no usable values.')

        headline = (
            f'{current.condition} around {current.temperature:.1f}°C; '
            f'{f"up to {rain_chance:.0f}% rain chance" if rain_chance is not None else "rain chance unavailable"} in the next 24 hours.'
        )

        def score_from_rain(base: int) -> tuple[int, str]:
            if rain_chance is None:
                return base, 'Rain probability is unavailable, so this score reflects temperature only.'
            penalty = int(rain_chance * 0.45)
            return max(5, base - penalty), f'Based on a {rain_chance:.0f}% peak rain chance and forecast temperature.'

        def score_from_wind(base: int) -> tuple[int, str]:
            if peak_wind is None:
                return base, 'Wind speed is unavailable, so this score reflects temperature only.'
            penalty = max(0, int((peak_wind - 20) * 1.2))
            return max(5, base - penalty), f'Based on a peak wind speed of {peak_wind:.0f} km/h.'

        scores: list[ActivityScoreOut] = []
        walk_score, walk_reason = score_from_rain(88)
        scores.append(ActivityScoreOut(activity='Walking', score=walk_score, reason=walk_reason))
        cycle_score, cycle_reason = score_from_wind(82)
        scores.append(ActivityScoreOut(activity='Cycling', score=cycle_score, reason=cycle_reason))
        if today:
            hike_penalty = int((today.precipitation_probability or 0) * 0.4)
            scores.append(ActivityScoreOut(
                activity='Hiking',
                score=max(5, 84 - hike_penalty),
                reason=f'Based on today’s forecast high of {today.temperature_max:.1f}°C and {today.precipitation_probability:.0f}% rain chance.' if today.precipitation_probability is not None else 'Rain probability unavailable; score based on temperature only.',
            ))
        if peak_uv is not None:
            scores.append(ActivityScoreOut(
                activity='Sun exposure',
                score=max(5, 100 - int(peak_uv * 6)),
                reason=f'Based on a peak UV index of {peak_uv:.1f}. Lower scores mean more protection is advisable.',
            ))
        scores.append(ActivityScoreOut(
            activity='Outdoor events',
            score=max(5, int(85 - (rain_chance or 0) * 0.35 - max(0, (peak_wind or 0) - 25) * 0.5)),
            reason='Combined from forecast rain probability and wind speed. Re-check closer to the event.',
        ))

        return InsightOut(headline=headline, insights=insights, activity_scores=scores, uncertainty=UNCERTAINTY)


_service: InsightService | None = None


def get_insight_service() -> InsightService:
    global _service
    if _service is None:
        _service = InsightService()
    return _service
