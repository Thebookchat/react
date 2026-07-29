import {
  loadEvents as loadEventsThunk,
  saveEvent as saveEventThunk,
  updateEvent as updateEventThunk,
  deleteEvent as deleteEventThunk,
  appendActivity as appendActivityThunk,
  updateActivity as updateActivityThunk,
  deleteActivity as deleteActivityThunk,
  loadEventById as loadEventByIdThunk,
} from '../features/events/eventsSlice';

export function fetchEvents(dispatch, userRole) {
  return dispatch(loadEventsThunk(userRole));
}

export function fetchEventById(dispatch, eventId, userRole) {
  return dispatch(loadEventByIdThunk({ eventId, userRole }));
}

export function createEvent(dispatch, event, userRole) {
  return dispatch(saveEventThunk({ event, userRole }));
}

export function updateEvent(dispatch, event, userRole) {
  return dispatch(updateEventThunk({ event, userRole }));
}

export function deleteEvent(dispatch, eventId, userRole) {
  return dispatch(deleteEventThunk({ eventId, userRole }));
}

export function addActivity(dispatch, eventId, activity, userRole) {
  return dispatch(appendActivityThunk({ eventId, activity, userRole }));
}

export function updateActivity(dispatch, eventId, activity, userRole) {
  return dispatch(updateActivityThunk({ eventId, activity, userRole }));
}

export function deleteActivity(dispatch, eventId, activityId, userRole) {
  return dispatch(deleteActivityThunk({ eventId, activityId, userRole }));
}
