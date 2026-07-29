// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { configureStore } from '@reduxjs/toolkit';
import eventsReducer, { loadEvents, saveEvent } from './eventsSlice';
import * as eventService from '../../services/eventLogic';
import { createEvent, fetchEvents } from '../../controllers/eventActions';

const makeStore = () => configureStore({ reducer: { events: eventsReducer } });

afterEach(() => {
  vi.restoreAllMocks();
});

describe('events thunks', () => {
  it('surfaces the failure reason in state and rejects the controller call', async () => {
    vi.spyOn(eventService, 'fetchEvents').mockRejectedValue(new Error('API is down'));
    const store = makeStore();

    await expect(fetchEvents(store.dispatch, 'organizer')).rejects.toThrow('API is down');
    expect(store.getState().events).toMatchObject({ status: 'failed', error: 'API is down' });
  });

  it('does not treat a rejected write as a success', async () => {
    vi.spyOn(eventService, 'createEvent').mockRejectedValue(new Error('Missing required event fields: title'));
    const store = makeStore();

    await expect(createEvent(store.dispatch, { title: '' }, 'organizer')).rejects.toThrow(
      /Missing required event fields/
    );
    expect(store.getState().events.items).toHaveLength(0);
  });

  it('keeps a readable message when a non-error value is thrown', async () => {
    vi.spyOn(eventService, 'fetchEvents').mockRejectedValue('boom');
    const store = makeStore();

    await store.dispatch(loadEvents('organizer'));
    expect(store.getState().events.error).toBe('boom');
  });

  it('records the payload on success', async () => {
    vi.spyOn(eventService, 'createEvent').mockResolvedValue({ data: { id: 'event-1', activities: [] } });
    const store = makeStore();

    await store.dispatch(saveEvent({ event: { title: 'Retro' }, userRole: 'organizer' }));
    expect(store.getState().events.items[0].id).toBe('event-1');
  });
});
