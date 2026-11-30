import { describe, expect, it, vi } from 'vitest';
import { downloadWeatherReport } from '@/services/reportService';

describe('downloadWeatherReport', () => {
  it('includes CSRF protection and downloads the server PDF', async () => {
    document.cookie = 'skyvanta_csrf=report-token; path=/';
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      blob: async () => new Blob(['%PDF-1.4'], { type: 'application/pdf' }),
    });
    vi.stubGlobal('fetch', fetchMock);
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);

    await downloadWeatherReport({
      location: { name: 'Colombo', country: 'Sri Lanka', latitude: 6.9271, longitude: 79.8612 },
      days: 3,
      include_air_quality: true,
    });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/v1/reports/weather.pdf');
    expect(init.credentials).toBe('include');
    const headers = new Headers(init.headers);
    expect(headers.get('X-CSRF-Token')).toBe('report-token');
    expect(click).toHaveBeenCalledOnce();
  });
});
