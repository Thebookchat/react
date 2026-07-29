import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildUser } from '../policies/authorization';
import {
  addActivity,
  createEvent,
  deleteActivity,
  deleteEvent,
  fetchEventById,
  fetchEvents,
  updateActivity,
  updateEvent,
} from './eventLogic';

const organizer = buildUser('organizer');
const viewer = buildUser('viewer');

function mockFetch(response) {
  const fetchMock = vi.fn().mockResolvedValue(response);
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function jsonResponse(body, { ok = true, status = 200 } = {}) {
  return { ok, status, json: () => Promise.resolve(body) };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('eventLogic authorization', () => {
  beforeEach(() => {
    mockFetch(jsonResponse([]));
  });

  it('rejects viewers from creating events', async () => {
    await expect(createEvent({ title: 'x' }, viewer)).rejects.toThrow(
      'You are not allowed to create events.'
    );
  });

  it('rejects viewers from updating events', async () => {
    await expect(updateEvent({ id: '1' }, viewer)).rejects.toThrow(
      'You are not allowed to update events.'
    );
  });

  it('rejects viewers from deleting events', async () => {
    await expect(deleteEvent('1', viewer)).rejects.toThrow('You are not allowed to delete events.');
  });

  it('rejects viewers from adding activities', async () => {
    await expect(addActivity('1', {}, viewer)).rejects.toThrow(
      'You are not allowed to add activities.'
    );
  });

  it('rejects viewers from updating activities', async () => {
    await expect(updateActivity('1', { id: 'a' }, viewer)).rejects.toThrow(
      'You are not allowed to update activities.'
    );
  });

  it('rejects viewers from deleting activities', async () => {
    await expect(deleteActivity('1', 'a', viewer)).rejects.toThrow(
      'You are not allowed to delete activities.'
    );
  });

  it('allows viewers to load events', async () => {
    await expect(fetchEvents(viewer)).resolves.toEqual([]);
  });
});

describe('eventLogic requests', () => {
  it('fetches all events from the API root', async () => {
    const events = [{ id: 'event-1' }];
    const fetchMock = mockFetch(jsonResponse(events));

    await expect(fetchEvents(organizer)).resolves.toEqual(events);
    expect(fetchMock).toHaveBeenCalledWith('/api/events/', expect.any(Object));
  });

  it('fetches a single event by id', async () => {
    const fetchMock = mockFetch(jsonResponse({ id: 'event-9' }));

    await fetchEventById('event-9', organizer);
    expect(fetchMock).toHaveBeenCalledWith('/api/events/event-9', expect.any(Object));
  });

  it('creates an event with a generated id and activity ids', async () => {
    const fetchMock = mockFetch(jsonResponse({ id: 'event-1' }, { status: 201 }));

    await createEvent(
      { title: 'Party', activities: [{ title: 'Setup' }] },
      organizer
    );

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/events/');
    expect(options.method).toBe('POST');
    const body = JSON.parse(options.body);
    expect(body.id).toMatch(/^event-/);
    expect(body.activities[0].id).toMatch(/^activity-/);
  });

  it('sends only editable fields when updating an event', async () => {
    const fetchMock = mockFetch(jsonResponse({}));

    await updateEvent(
      { id: 'event-1', title: 'T', date: 'D', location: 'L', extra: 'ignored' },
      organizer
    );

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/events/event-1');
    expect(options.method).toBe('PUT');
    expect(JSON.parse(options.body)).toEqual({ title: 'T', date: 'D', location: 'L' });
  });

  it('sends a DELETE request when deleting an event', async () => {
    const fetchMock = mockFetch(jsonResponse({}));

    await deleteEvent('event-1', organizer);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/events/event-1');
    expect(options.method).toBe('DELETE');
  });

  it('returns null for 204 responses', async () => {
    mockFetch({ ok: true, status: 204, json: () => Promise.resolve(null) });
    await expect(deleteEvent('event-1', organizer)).resolves.toBeNull();
  });

  it('throws the API-provided error message on failure', async () => {
    mockFetch(jsonResponse({ error: 'Boom' }, { ok: false, status: 400 }));
    await expect(fetchEvents(organizer)).rejects.toThrow('Boom');
  });

  it('throws a generic error when the failure body has no message', async () => {
    mockFetch({ ok: false, status: 500, json: () => Promise.reject(new Error('no body')) });
    await expect(fetchEvents(organizer)).rejects.toThrow('Request failed');
  });

  it('posts an activity to the nested endpoint', async () => {
    const fetchMock = mockFetch(jsonResponse({}, { status: 201 }));

    await addActivity('event-1', { title: 'Talk', description: 'desc' }, organizer);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/events/event-1/activities');
    expect(options.method).toBe('POST');
  });

  it('sends only editable fields when updating an activity', async () => {
    const fetchMock = mockFetch(jsonResponse({}));

    await updateActivity(
      'event-1',
      { id: 'activity-1', title: 'T', description: 'D', extra: 'x' },
      organizer
    );

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/events/event-1/activities/activity-1');
    expect(JSON.parse(options.body)).toEqual({ title: 'T', description: 'D' });
  });

  it('deletes an activity from the nested endpoint', async () => {
    const fetchMock = mockFetch(jsonResponse({}));

    await deleteActivity('event-1', 'activity-1', organizer);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/events/event-1/activities/activity-1');
    expect(options.method).toBe('DELETE');
  });
});
