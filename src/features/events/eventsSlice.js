import { createSlice } from '@reduxjs/toolkit';
import * as eventService from '../../services/eventLogic';
import { addAsyncCases, createRoleThunk } from '../../store/asyncThunkUtils';
import { unwrapData } from '../../utils/payload';

export const loadEvents = createRoleThunk('events/loadEvents', (_userRole, user) =>
  eventService.fetchEvents(user)
);

export const saveEvent = createRoleThunk('events/saveEvent', ({ event }, user) =>
  eventService.createEvent(event, user)
);

export const updateEvent = createRoleThunk('events/updateEvent', ({ event }, user) =>
  eventService.updateEvent(event, user)
);

export const deleteEvent = createRoleThunk('events/deleteEvent', ({ eventId }, user) =>
  eventService.deleteEvent(eventId, user)
);

export const appendActivity = createRoleThunk('events/appendActivity', ({ eventId, activity }, user) =>
  eventService.addActivity(eventId, activity, user)
);

export const updateActivity = createRoleThunk('events/updateActivity', ({ eventId, activity }, user) =>
  eventService.updateActivity(eventId, activity, user)
);

export const deleteActivity = createRoleThunk('events/deleteActivity', ({ eventId, activityId }, user) =>
  eventService.deleteActivity(eventId, activityId, user)
);

export const loadEventById = createRoleThunk('events/loadEventById', ({ eventId }, user) =>
  eventService.fetchEventById(eventId, user)
);

const initialState = {
  items: [],
  status: 'idle',
  error: null,
};

function replaceEvent(state, action) {
  const updatedEvent = unwrapData(action.payload);
  const index = state.items.findIndex((item) => item.id === updatedEvent.id);
  if (index >= 0) {
    state.items[index] = updatedEvent;
  }
}

const eventsSlice = createSlice({
  name: 'events',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    addAsyncCases(builder, loadEvents, {
      pendingStatus: 'loading',
      onFulfilled: (state, action) => {
        state.items = action.payload;
      },
    });

    addAsyncCases(builder, saveEvent, {
      pendingStatus: 'saving',
      onFulfilled: (state, action) => {
        state.items.push(unwrapData(action.payload));
      },
    });

    addAsyncCases(builder, updateEvent, { pendingStatus: 'saving', onFulfilled: replaceEvent });

    addAsyncCases(builder, deleteEvent, {
      pendingStatus: 'saving',
      onFulfilled: (state, action) => {
        const deletedId = action.payload?.data?.deletedId ?? action.payload;
        state.items = state.items.filter((event) => event.id !== deletedId);
      },
    });

    addAsyncCases(builder, appendActivity, { pendingStatus: 'saving', onFulfilled: replaceEvent });
    addAsyncCases(builder, updateActivity, { pendingStatus: 'saving', onFulfilled: replaceEvent });
    addAsyncCases(builder, deleteActivity, { pendingStatus: 'saving', onFulfilled: replaceEvent });

    addAsyncCases(builder, loadEventById, {
      pendingStatus: 'loading',
      onFulfilled: (state, action) => {
        const event = unwrapData(action.payload);
        if (!event) return;
        const index = state.items.findIndex((item) => item.id === event.id);
        if (index >= 0) {
          state.items[index] = event;
        } else {
          state.items.push(event);
        }
      },
    });
  },
});

export default eventsSlice.reducer;
