import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import * as eventService from '../../services/eventLogic';
import { buildUser } from '../../policies/authorization';
import { logError, toErrorMessage } from '../../utils/errors';

function createEventThunk(typePrefix, work) {
  return createAsyncThunk(typePrefix, async (arg, { rejectWithValue }) => {
    try {
      return await work(arg);
    } catch (error) {
      logError(typePrefix, error);
      return rejectWithValue(toErrorMessage(error));
    }
  });
}

export const loadEvents = createEventThunk('events/loadEvents', (userRole) =>
  eventService.fetchEvents(buildUser(userRole))
);

export const saveEvent = createEventThunk('events/saveEvent', ({ event, userRole }) =>
  eventService.createEvent(event, buildUser(userRole))
);

export const updateEvent = createEventThunk('events/updateEvent', ({ event, userRole }) =>
  eventService.updateEvent(event, buildUser(userRole))
);

export const deleteEvent = createEventThunk('events/deleteEvent', ({ eventId, userRole }) =>
  eventService.deleteEvent(eventId, buildUser(userRole))
);

export const appendActivity = createEventThunk('events/appendActivity', ({ eventId, activity, userRole }) =>
  eventService.addActivity(eventId, activity, buildUser(userRole))
);

export const updateActivity = createEventThunk('events/updateActivity', ({ eventId, activity, userRole }) =>
  eventService.updateActivity(eventId, activity, buildUser(userRole))
);

export const deleteActivity = createEventThunk('events/deleteActivity', ({ eventId, activityId, userRole }) =>
  eventService.deleteActivity(eventId, activityId, buildUser(userRole))
);

export const loadEventById = createEventThunk('events/loadEventById', ({ eventId, userRole }) =>
  eventService.fetchEventById(eventId, buildUser(userRole))
);

const initialState = {
  items: [],
  status: 'idle',
  error: null,
};

const eventsSlice = createSlice({
  name: 'events',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(loadEvents.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(loadEvents.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload;
      })
      .addCase(loadEvents.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload ?? action.error?.message ?? 'Unknown error';
      })
      .addCase(saveEvent.pending, (state) => {
        state.status = 'saving';
        state.error = null;
      })
      .addCase(saveEvent.fulfilled, (state, action) => {
        state.status = 'succeeded';
        const payload = action.payload?.data ?? action.payload;
        state.items.push(payload);
      })
      .addCase(saveEvent.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload ?? action.error?.message ?? 'Unknown error';
      })
      .addCase(updateEvent.pending, (state) => {
        state.status = 'saving';
        state.error = null;
      })
      .addCase(updateEvent.fulfilled, (state, action) => {
        state.status = 'succeeded';
        const updatedEvent = action.payload?.data ?? action.payload;
        const index = state.items.findIndex((item) => item.id === updatedEvent.id);
        if (index >= 0) {
          state.items[index] = updatedEvent;
        }
      })
      .addCase(updateEvent.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload ?? action.error?.message ?? 'Unknown error';
      })
      .addCase(deleteEvent.pending, (state) => {
        state.status = 'saving';
        state.error = null;
      })
      .addCase(deleteEvent.fulfilled, (state, action) => {
        state.status = 'succeeded';
        const deletedId = action.payload?.data?.deletedId ?? action.payload;
        state.items = state.items.filter((event) => event.id !== deletedId);
      })
      .addCase(deleteEvent.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload ?? action.error?.message ?? 'Unknown error';
      })
      .addCase(appendActivity.pending, (state) => {
        state.status = 'saving';
        state.error = null;
      })
      .addCase(appendActivity.fulfilled, (state, action) => {
        state.status = 'succeeded';
        const updatedEvent = action.payload?.data ?? action.payload;
        const index = state.items.findIndex((item) => item.id === updatedEvent.id);
        if (index >= 0) {
          state.items[index] = updatedEvent;
        }
      })
      .addCase(appendActivity.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload ?? action.error?.message ?? 'Unknown error';
      })
      .addCase(updateActivity.pending, (state) => {
        state.status = 'saving';
        state.error = null;
      })
      .addCase(updateActivity.fulfilled, (state, action) => {
        state.status = 'succeeded';
        const updatedEvent = action.payload?.data ?? action.payload;
        const index = state.items.findIndex((item) => item.id === updatedEvent.id);
        if (index >= 0) {
          state.items[index] = updatedEvent;
        }
      })
      .addCase(updateActivity.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload ?? action.error?.message ?? 'Unknown error';
      })
      .addCase(deleteActivity.pending, (state) => {
        state.status = 'saving';
        state.error = null;
      })
      .addCase(deleteActivity.fulfilled, (state, action) => {
        state.status = 'succeeded';
        const updatedEvent = action.payload?.data ?? action.payload;
        const index = state.items.findIndex((item) => item.id === updatedEvent.id);
        if (index >= 0) {
          state.items[index] = updatedEvent;
        }
      })
      .addCase(deleteActivity.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload ?? action.error?.message ?? 'Unknown error';
      })
      .addCase(loadEventById.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(loadEventById.fulfilled, (state, action) => {
        state.status = 'succeeded';
        const event = action.payload?.data ?? action.payload;
        if (!event) return;
        const index = state.items.findIndex((item) => item.id === event.id);
        if (index >= 0) {
          state.items[index] = event;
        } else {
          state.items.push(event);
        }
      })
      .addCase(loadEventById.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload ?? action.error?.message ?? 'Unknown error';
      });
  },
});

export default eventsSlice.reducer;
