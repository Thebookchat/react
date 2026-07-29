// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, createEvent, fetchEvents } from './eventLogic';
import { buildUser } from '../policies/authorization';

const jsonResponse = (body, init) => new Response(JSON.stringify(body), init);

afterEach(() => {
  vi.restoreAllMocks();
});

describe('eventLogic error propagation', () => {
  it('rejects actions the role is not allowed to perform', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    await expect(createEvent({ title: 'Retro' }, buildUser('viewer'))).rejects.toThrow(
      /not allowed to create events/i
    );
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('throws an ApiError carrying the status and the server message', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({ error: 'Event evt-1 not found' }, { status: 404, statusText: 'Not Found' })
    );

    const error = await fetchEvents(buildUser('viewer')).catch((thrown) => thrown);

    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(404);
    expect(error.message).toContain('Event evt-1 not found');
  });

  it('falls back to the response text when the error body is not JSON', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('gateway exploded', { status: 502, statusText: 'Bad Gateway' })
    );

    await expect(fetchEvents(buildUser('viewer'))).rejects.toThrow(/gateway exploded/);
  });

  it('wraps network failures instead of surfacing a bare fetch error', async () => {
    const cause = new TypeError('Failed to fetch');
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(cause);

    const error = await fetchEvents(buildUser('viewer')).catch((thrown) => thrown);

    expect(error.message).toContain('could not reach the server');
    expect(error.cause).toBe(cause);
  });

  it('reports malformed success bodies', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('not json', { status: 200 }));

    await expect(fetchEvents(buildUser('viewer'))).rejects.toThrow(/not valid JSON/);
  });
});
