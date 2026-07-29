import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import * as eventService from '../../services/eventLogic';
import { buildUser } from '../../policies/authorization';

export const loadEvents = createAsyncThunk(
  'events/loadEvents',
  async (userRole, { rejectWithValue }) => {
    try {
      const user = buildUser(userRole);
      return await eventService.fetchEvents(user);
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const saveEvent = createAsyncThunk(
  'events/saveEvent',
  async ({ event, userRole }, { rejectWithValue }) => {
    try {
      const user = buildUser(userRole);
      return await eventService.createEvent(event, user);
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const updateEvent = createAsyncThunk(
  'events/updateEvent',
  async ({ event, userRole }, { rejectWithValue }) => {
    try {
      const user = buildUser(userRole);
      return await eventService.updateEvent(event, user);
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const deleteEvent = createAsyncThunk(
  'events/deleteEvent',
  async ({ eventId, userRole }, { rejectWithValue }) => {
    try {
      const user = buildUser(userRole);
      return await eventService.deleteEvent(eventId, user);
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const appendActivity = createAsyncThunk(
  'events/appendActivity',
  async ({ eventId, activity, userRole }, { rejectWithValue }) => {
    try {
      const user = buildUser(userRole);
      return await eventService.addActivity(eventId, activity, user);
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const updateActivity = createAsyncThunk(
  'events/updateActivity',
  async ({ eventId, activity, userRole }, { rejectWithValue }) => {
    try {
      const user = buildUser(userRole);
      return await eventService.updateActivity(eventId, activity, user);
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const deleteActivity = createAsyncThunk(
  'events/deleteActivity',
  async ({ eventId, activityId, userRole }, { rejectWithValue }) => {
    try {
      const user = buildUser(userRole);
      return await eventService.deleteActivity(eventId, activityId, user);
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const loadEventById = createAsyncThunk(
  'events/loadEventById',
  async ({ eventId, userRole }, { rejectWithValue }) => {
    try {
      const user = buildUser(userRole);
      return await eventService.fetchEventById(eventId, user);
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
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
        state.error = action.payload || action.error.message;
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
        state.error = action.payload || action.error.message;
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
        state.error = action.payload || action.error.message;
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
        state.error = action.payload || action.error.message;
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
        state.error = action.payload || action.error.message;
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
        state.error = action.payload || action.error.message;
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
        state.error = action.payload || action.error.message;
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
        state.error = action.payload || action.error.message;
      });
  },
});

export default eventsSlice.reducer;
