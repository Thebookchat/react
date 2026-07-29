import {
  loadEvents as loadEventsThunk,
  loadEventById as loadEventByIdThunk,
  saveEvent as saveEventThunk,
  updateEvent as updateEventThunk,
  deleteEvent as deleteEventThunk,
  appendActivity as appendActivityThunk,
  updateActivity as updateActivityThunk,
  deleteActivity as deleteActivityThunk,
} from '../features/events/eventsSlice';

export function fetchEvents(dispatch, userRole) {
  return dispatch(loadEventsThunk(userRole)).unwrap();
}

export function fetchEventById(dispatch, eventId, userRole) {
  return dispatch(loadEventByIdThunk({ eventId, userRole })).unwrap();
}

export function createEvent(dispatch, event, userRole) {
  return dispatch(saveEventThunk({ event, userRole })).unwrap();
}

export function updateEvent(dispatch, event, userRole) {
  return dispatch(updateEventThunk({ event, userRole })).unwrap();
}

export function deleteEvent(dispatch, eventId, userRole) {
  return dispatch(deleteEventThunk({ eventId, userRole })).unwrap();
}

export function addActivity(dispatch, eventId, activity, userRole) {
  return dispatch(appendActivityThunk({ eventId, activity, userRole })).unwrap();
}

export function updateActivity(dispatch, eventId, activity, userRole) {
  return dispatch(updateActivityThunk({ eventId, activity, userRole })).unwrap();
}

export function deleteActivity(dispatch, eventId, activityId, userRole) {
  return dispatch(deleteActivityThunk({ eventId, activityId, userRole })).unwrap();
}
