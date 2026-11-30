import { beforeEach, describe, expect, it, vi } from 'vitest';
import { markStale, withOfflineCache } from '@/hooks/useWeather';

interface TestPayload {
  stale: boolean;
  source: { name: string; stale: boolean };
  current: { temperature_c: number; source: { name: string; stale: boolean } };
}

const payload: TestPayload = {
  stale: false,
  source: { name: 'Open-Meteo', stale: false },
  current: { temperature_c: 28.5, source: { name: 'Open-Meteo', stale: false } },
};

describe('offline weather cache', () => {
  beforeEach(() => localStorage.clear());

  it('returns fresh data and stores it under the query key', async () => {
    const fetcher = vi.fn().mockResolvedValue(payload);
    const load = withOfflineCache(['skyvanta', 'weather', 'current', 1, 2], fetcher);

    const result = await load();

    expect(result).toEqual(payload);
    expect(fetcher).toHaveBeenCalledOnce();
    expect(localStorage.getItem('skyvanta:offline:["skyvanta","weather","current",1,2]')).toBe(JSON.stringify(payload));
  });

  it('returns explicitly stale cached data when the network fails', async () => {
    const fetcher = vi.fn<() => Promise<TestPayload>>()
      .mockResolvedValueOnce(payload)
      .mockRejectedValueOnce(new Error('offline'));
    const load = withOfflineCache<TestPayload>(['test', 'stale'], fetcher);
    await load();

    const result = await load();

    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(result.stale).toBe(true);
    expect(result.source.stale).toBe(true);
    expect(result.current.source.stale).toBe(true);
    expect(result.current.temperature_c).toBe(28.5);
    expect(payload.stale).toBe(false);
  });

  it('rethrows the original error when no cached data exists', async () => {
    const error = new Error('network down');
    const load = withOfflineCache(['test', 'empty'], () => Promise.reject(error));

    await expect(load()).rejects.toBe(error);
  });

  it('markStale handles arrays and missing provenance without inventing values', () => {
    const input = [{ stale: false, value: 1 }, { value: 2 }, null, 3];

    expect(markStale(input)).toEqual([{ stale: true, value: 1 }, { value: 2 }, null, 3]);
  });
});
