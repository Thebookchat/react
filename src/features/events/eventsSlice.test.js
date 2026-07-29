import { describe, expect, it } from 'vitest';
import reducer, {
  appendActivity,
  deleteActivity,
  deleteEvent,
  loadEventById,
  loadEvents,
  saveEvent,
  updateActivity,
  updateEvent,
} from './eventsSlice';

const initialState = { items: [], status: 'idle', error: null };

const eventA = { id: 'event-1', title: 'A', date: 'd', location: 'l', activities: [] };
const eventB = { id: 'event-2', title: 'B', date: 'd', location: 'l', activities: [] };

describe('eventsSlice reducer', () => {
  it('returns the initial state', () => {
    expect(reducer(undefined, { type: '@@INIT' })).toEqual(initialState);
  });

  describe('loadEvents', () => {
    it('sets loading on pending', () => {
      const state = reducer({ ...initialState, error: 'x' }, loadEvents.pending());
      expect(state.status).toBe('loading');
      expect(state.error).toBeNull();
    });

    it('stores items on fulfilled', () => {
      const state = reducer(initialState, loadEvents.fulfilled([eventA, eventB]));
      expect(state.status).toBe('succeeded');
      expect(state.items).toEqual([eventA, eventB]);
    });

    it('stores the rejection payload on rejected', () => {
      const action = { type: loadEvents.rejected.type, payload: 'Denied' };
      const state = reducer(initialState, action);
      expect(state.status).toBe('failed');
      expect(state.error).toBe('Denied');
    });

    it('falls back to the error message when no payload is present', () => {
      const action = { type: loadEvents.rejected.type, error: { message: 'Network' } };
      const state = reducer(initialState, action);
      expect(state.error).toBe('Network');
    });
  });

  describe('saveEvent', () => {
    it('appends the created event on fulfilled', () => {
      const state = reducer(initialState, saveEvent.fulfilled(eventA));
      expect(state.items).toEqual([eventA]);
      expect(state.status).toBe('succeeded');
    });

    it('unwraps a data-wrapped payload', () => {
      const state = reducer(initialState, saveEvent.fulfilled({ data: eventA }));
      expect(state.items).toEqual([eventA]);
    });

    it('marks saving on pending', () => {
      expect(reducer(initialState, saveEvent.pending()).status).toBe('saving');
    });
  });

  describe('updateEvent', () => {
    it('replaces the matching event', () => {
      const start = { ...initialState, items: [eventA, eventB] };
      const updated = { ...eventA, title: 'A2' };
      const state = reducer(start, updateEvent.fulfilled({ data: updated }));
      expect(state.items[0].title).toBe('A2');
      expect(state.items[1]).toEqual(eventB);
    });

    it('leaves state unchanged when the event is missing', () => {
      const start = { ...initialState, items: [eventA] };
      const state = reducer(start, updateEvent.fulfilled({ id: 'nope', title: 'x' }));
      expect(state.items).toEqual([eventA]);
    });
  });

  describe('deleteEvent', () => {
    it('removes the event by deletedId', () => {
      const start = { ...initialState, items: [eventA, eventB] };
      const state = reducer(start, deleteEvent.fulfilled({ data: { deletedId: 'event-1' } }));
      expect(state.items).toEqual([eventB]);
    });

    it('removes the event by plain id payload', () => {
      const start = { ...initialState, items: [eventA, eventB] };
      const state = reducer(start, deleteEvent.fulfilled('event-2'));
      expect(state.items).toEqual([eventA]);
    });
  });

  describe('activity thunks', () => {
    it('appendActivity replaces the matching event', () => {
      const start = { ...initialState, items: [eventA] };
      const updated = { ...eventA, activities: [{ id: 'a1', title: 't', description: 'd' }] };
      const state = reducer(start, appendActivity.fulfilled({ data: updated }));
      expect(state.items[0].activities).toHaveLength(1);
    });

    it('updateActivity replaces the matching event', () => {
      const start = { ...initialState, items: [eventA] };
      const updated = { ...eventA, title: 'changed' };
      const state = reducer(start, updateActivity.fulfilled(updated));
      expect(state.items[0].title).toBe('changed');
    });

    it('deleteActivity replaces the matching event', () => {
      const start = { ...initialState, items: [eventA] };
      const updated = { ...eventA, activities: [] };
      const state = reducer(start, deleteActivity.fulfilled({ data: updated }));
      expect(state.items[0]).toEqual(updated);
    });
  });

  describe('loadEventById', () => {
    it('adds the event when it is not already present', () => {
      const state = reducer(initialState, loadEventById.fulfilled({ data: eventA }));
      expect(state.items).toEqual([eventA]);
    });

    it('replaces the event when it already exists', () => {
      const start = { ...initialState, items: [eventA] };
      const updated = { ...eventA, title: 'refreshed' };
      const state = reducer(start, loadEventById.fulfilled(updated));
      expect(state.items).toEqual([updated]);
    });

    it('ignores an empty payload', () => {
      const start = { ...initialState, items: [eventA] };
      const state = reducer(start, loadEventById.fulfilled(null));
      expect(state.items).toEqual([eventA]);
    });
  });
});
