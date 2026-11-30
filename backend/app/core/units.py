"""Canonical unit conversions used by derived services and reports."""

from __future__ import annotations


def c_to_f(celsius: float) -> float:
    return celsius * 9 / 5 + 32


def kmh_to_mph(kmh: float) -> float:
    return kmh * 0.6213711922


def kmh_to_ms(kmh: float) -> float:
    return kmh / 3.6


def mm_to_inch(mm: float) -> float:
    return mm / 25.4


def hpa_to_inhg(hpa: float) -> float:
    return hpa * 0.0295299830714


def hpa_to_mmhg(hpa: float) -> float:
    return hpa * 0.750061683


def km_to_miles(km: float) -> float:
    return km * 0.6213711922


def clamp(value: float, minimum: float, maximum: float) -> float:
    return min(maximum, max(minimum, value))
