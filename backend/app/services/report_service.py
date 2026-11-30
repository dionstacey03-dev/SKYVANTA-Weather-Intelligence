from __future__ import annotations

from datetime import datetime, timezone
from io import BytesIO
from typing import Any

from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from app.schemas.weather import LocationOut, ReportIn
from app.services.weather_service import WeatherService, get_weather_service

NAVY = colors.HexColor('#0B1F3A')
CYAN = colors.HexColor('#22D3EE')
MUTED = colors.HexColor('#64748B')


def _value(value: Any, suffix: str = '') -> str:
    return 'Unavailable' if value is None else f'{value}{suffix}'


class ReportService:
    def __init__(self, weather: WeatherService | None = None) -> None:
        self.weather = weather or get_weather_service()

    async def build_pdf(self, payload: ReportIn) -> bytes:
        days = max(1, min(int(payload.days), 14))
        bundle = await self.weather.get_bundle(
            payload.location.latitude, payload.location.longitude, hours=24, days=days
        )
        buffer = BytesIO()
        doc = SimpleDocTemplate(
            buffer,
            pagesize=A4,
            rightMargin=18 * mm,
            leftMargin=18 * mm,
            topMargin=18 * mm,
            bottomMargin=18 * mm,
            title='SKYVANTA Weather Briefing',
            author='SKYVANTA Weather Intelligence',
        )
        styles = getSampleStyleSheet()
        title_style = ParagraphStyle('SkyvantaTitle', parent=styles['Title'], textColor=NAVY, fontSize=24, spaceAfter=6)
        heading_style = ParagraphStyle('SkyvantaHeading', parent=styles['Heading2'], textColor=CYAN, fontSize=13, spaceBefore=12, spaceAfter=6)
        body_style = ParagraphStyle('SkyvantaBody', parent=styles['BodyText'], fontSize=9, leading=13, alignment=TA_LEFT)
        small_style = ParagraphStyle('SkyvantaSmall', parent=body_style, fontSize=7.5, textColor=MUTED)

        generated = datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')
        location: LocationOut = bundle.location
        location_text = ', '.join(part for part in [location.name, location.admin1, location.country] if part)

        story: list[Any] = [
            Paragraph('SKYVANTA', title_style),
            Paragraph('Weather Intelligence Briefing', styles['Heading2']),
            Paragraph(f'Location: {location_text} &nbsp;&nbsp;|&nbsp;&nbsp; Generated: {generated}', small_style),
            Spacer(1, 6 * mm),
        ]

        current = bundle.current
        story.extend([
            Paragraph('Current conditions', heading_style),
            Paragraph(
                f'Observed/model time: {current.time} &nbsp;&nbsp;|&nbsp;&nbsp; Condition: {current.condition}<br/>'
                f'Temperature: {current.temperature:.1f} degC &nbsp;&nbsp;|&nbsp;&nbsp; '
                f'Feels like: {_value(current.apparent_temperature, " degC")}<br/>'
                f'Humidity: {_value(current.humidity, "%")} &nbsp;&nbsp;|&nbsp;&nbsp; '
                f'Wind: {_value(current.wind_speed, " km/h")} &nbsp;&nbsp;|&nbsp;&nbsp; '
                f'Precipitation: {_value(current.precipitation, " mm")}',
                body_style,
            ),
        ])

        rows = [[
            'Day', 'High (degC)', 'Low (degC)', 'Rain chance', 'Wind (km/h)', 'Code'
        ]]
        for day in bundle.daily:
            rows.append([
                str(day.date),
                f'{day.temperature_max:.1f}',
                f'{day.temperature_min:.1f}',
                _value(day.precipitation_probability, '%'),
                _value(day.wind_speed, ''),
                _value(day.weather_code, ''),
            ])
        table = Table(rows, repeatRows=1, hAlign='LEFT', colWidths=[34 * mm, 24 * mm, 24 * mm, 28 * mm, 24 * mm, 18 * mm])
        table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), NAVY),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, -1), 8),
            ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#F1F5F9')]),
            ('GRID', (0, 0), (-1, -1), 0.4, colors.HexColor('#CBD5E1')),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('TOPPADDING', (0, 0), (-1, -1), 4),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
        ]))
        story.extend([table, Spacer(1, 4 * mm)])

        if payload.include_air_quality:
            story.append(Paragraph('Air quality', heading_style))
            air = bundle.air_quality
            if air:
                aqi = air.european_aqi if air.european_aqi is not None else air.us_aqi
                story.append(Paragraph(
                    f'European AQI: {_value(aqi)} &nbsp;&nbsp;|&nbsp;&nbsp; PM2.5: {_value(air.pm2_5, " ug/m3")}<br/>'
                    f'Modelled values from CAMS via Open-Meteo. Not a government station reading.',
                    body_style,
                ))
            else:
                story.append(Paragraph('Air-quality data is unavailable for this location from the configured provider.', body_style))

        story.extend([
            Paragraph('Data provenance and uncertainty', heading_style),
            Paragraph(
                f'Provider: {bundle.source.provider} ({bundle.source.url or "see provider documentation"}). '
                f'Provider update: {bundle.source.updated_at}. '
                f'Cached/stale: {"yes" if bundle.stale else "no"}.',
                body_style,
            ),
            Paragraph(
                'SKYVANTA does not generate its own forecasts. Current values are provider observations or model estimates; '
                'daily and hourly values are model forecasts. Forecast uncertainty increases with lead time. '
                'Missing values are shown as unavailable and are never estimated. This briefing is not an official warning '
                'or safety assessment.',
                body_style,
            ),
        ])

        doc.build(story)
        return buffer.getvalue()


_service: ReportService | None = None


def get_report_service() -> ReportService:
    global _service
    if _service is None:
        _service = ReportService()
    return _service
