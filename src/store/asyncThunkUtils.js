import { createAsyncThunk } from '@reduxjs/toolkit';
import { buildUser } from '../policies/authorization';

function resolveUserRole(arg) {
  return typeof arg === 'string' ? arg : arg?.userRole;
}

export function createRoleThunk(type, run) {
  return createAsyncThunk(type, async (arg, { rejectWithValue }) => {
    try {
      return await run(arg, buildUser(resolveUserRole(arg)));
    } catch (error) {
      return rejectWithValue(error.message);
    }
  });
}

export function addAsyncCases(builder, thunk, { pendingStatus, onFulfilled }) {
  return builder
    .addCase(thunk.pending, (state) => {
      state.status = pendingStatus;
      state.error = null;
    })
    .addCase(thunk.fulfilled, (state, action) => {
      state.status = 'succeeded';
      onFulfilled(state, action);
    })
    .addCase(thunk.rejected, (state, action) => {
      state.status = 'failed';
      state.error = action.payload || action.error.message;
    });
}
