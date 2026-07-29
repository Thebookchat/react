import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadEvents, saveEvents } from './eventStore';

const STORAGE_KEY = 'nested-events-demo';

describe('eventStore', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns an empty array when nothing is stored', async () => {
    await expect(loadEvents()).resolves.toEqual([]);
  });

  it('persists events and reloads them', async () => {
    const events = [{ id: 'event-1', title: 'A' }];
    await saveEvents(events);

    expect(window.localStorage.getItem(STORAGE_KEY)).toBe(JSON.stringify(events));
    await expect(loadEvents()).resolves.toEqual(events);
  });

  it('returns an empty array and logs when stored data is invalid JSON', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    window.localStorage.setItem(STORAGE_KEY, 'not-json');

    await expect(loadEvents()).resolves.toEqual([]);
    expect(errorSpy).toHaveBeenCalled();
  });
});
