import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../features/events/eventsSlice', () => {
  const make = (type) => {
    const creator = vi.fn((arg) => ({ type, arg }));
    return creator;
  };
  return {
    loadEvents: make('events/loadEvents'),
    saveEvent: make('events/saveEvent'),
    updateEvent: make('events/updateEvent'),
    deleteEvent: make('events/deleteEvent'),
    appendActivity: make('events/appendActivity'),
    updateActivity: make('events/updateActivity'),
    deleteActivity: make('events/deleteActivity'),
  };
});

import {
  addActivity,
  createEvent,
  deleteActivity,
  deleteEvent,
  fetchEvents,
  updateActivity,
  updateEvent,
} from './eventActions';
import * as slice from '../features/events/eventsSlice';

describe('eventActions', () => {
  let dispatch;

  beforeEach(() => {
    vi.clearAllMocks();
    dispatch = vi.fn((action) => action);
  });

  it('fetchEvents dispatches loadEvents with the user role', () => {
    fetchEvents(dispatch, 'organizer');
    expect(slice.loadEvents).toHaveBeenCalledWith('organizer');
    expect(dispatch).toHaveBeenCalledWith({ type: 'events/loadEvents', arg: 'organizer' });
  });

  it('createEvent dispatches saveEvent with event and role', () => {
    const event = { title: 'A' };
    createEvent(dispatch, event, 'organizer');
    expect(slice.saveEvent).toHaveBeenCalledWith({ event, userRole: 'organizer' });
  });

  it('updateEvent dispatches updateEvent with event and role', () => {
    const event = { id: '1' };
    updateEvent(dispatch, event, 'organizer');
    expect(slice.updateEvent).toHaveBeenCalledWith({ event, userRole: 'organizer' });
  });

  it('deleteEvent dispatches deleteEvent with id and role', () => {
    deleteEvent(dispatch, 'event-1', 'organizer');
    expect(slice.deleteEvent).toHaveBeenCalledWith({ eventId: 'event-1', userRole: 'organizer' });
  });

  it('addActivity dispatches appendActivity with the nested payload', () => {
    const activity = { title: 't' };
    addActivity(dispatch, 'event-1', activity, 'organizer');
    expect(slice.appendActivity).toHaveBeenCalledWith({
      eventId: 'event-1',
      activity,
      userRole: 'organizer',
    });
  });

  it('updateActivity dispatches updateActivity with the nested payload', () => {
    const activity = { id: 'a1', title: 't' };
    updateActivity(dispatch, 'event-1', activity, 'organizer');
    expect(slice.updateActivity).toHaveBeenCalledWith({
      eventId: 'event-1',
      activity,
      userRole: 'organizer',
    });
  });

  it('deleteActivity dispatches deleteActivity with the nested payload', () => {
    deleteActivity(dispatch, 'event-1', 'a1', 'organizer');
    expect(slice.deleteActivity).toHaveBeenCalledWith({
      eventId: 'event-1',
      activityId: 'a1',
      userRole: 'organizer',
    });
  });

  it('returns the dispatched result', () => {
    const result = fetchEvents(dispatch, 'viewer');
    expect(result).toEqual({ type: 'events/loadEvents', arg: 'viewer' });
  });
});
