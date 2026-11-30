import { API_BASE, getCsrfToken } from './api';
import type { GeoLocation } from '@/types/weather';

export interface ReportOptions {
  location: GeoLocation;
  days: number;
  include_air_quality: boolean;
}

/** Requests a server-generated PDF and returns it as a downloadable blob. */
export async function downloadWeatherReport(options: ReportOptions): Promise<void> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const csrf = getCsrfToken();
  if (csrf) headers['X-CSRF-Token'] = csrf;
  const response = await fetch(`${API_BASE}/reports/weather.pdf`, {
    method: 'POST',
    credentials: 'include',
    headers,
    body: JSON.stringify(options),
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as { detail?: string };
    throw new Error(body.detail ?? `Report generation failed (${response.status})`);
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `SKYVANTA-${options.location.name.replace(/[^a-z0-9]+/gi, '-')}-${new Date().toISOString().slice(0, 10)}.pdf`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
