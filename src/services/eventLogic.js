import { canPerformAction } from '../policies/authorization';

const API_BASE_URL = '/api/events';

function createEventRecord(event) {
  return {
    ...event,
    id: `event-${Date.now()}`,
    activities: (event.activities || []).map((activity, index) => ({
      ...activity,
      id: `activity-${Date.now()}-${index}`,
    })),
  };
}

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.error || 'Request failed');
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

function authorizedRequest({ action, user, deniedMessage, path, options }) {
  if (!canPerformAction(action, user)) {
    throw new Error(deniedMessage);
  }

  return request(path, options);
}

export async function fetchEvents(user) {
  return authorizedRequest({
    action: 'loadEvents',
    user,
    deniedMessage: 'You are not allowed to view events.',
    path: '/',
  });
}

export async function fetchEventById(eventId, user) {
  return authorizedRequest({
    action: 'loadEvent',
    user,
    deniedMessage: 'You are not allowed to view event details.',
    path: `/${eventId}`,
  });
}

export async function createEvent(event, user) {
  return authorizedRequest({
    action: 'createEvent',
    user,
    deniedMessage: 'You are not allowed to create events.',
    path: '/',
    options: {
      method: 'POST',
      body: JSON.stringify(createEventRecord(event)),
    },
  });
}

export async function updateEvent(updatedEvent, user) {
  return authorizedRequest({
    action: 'updateEvent',
    user,
    deniedMessage: 'You are not allowed to update events.',
    path: `/${updatedEvent.id}`,
    options: {
      method: 'PUT',
      body: JSON.stringify({
        title: updatedEvent.title,
        date: updatedEvent.date,
        location: updatedEvent.location,
      }),
    },
  });
}

export async function deleteEvent(eventId, user) {
  return authorizedRequest({
    action: 'deleteEvent',
    user,
    deniedMessage: 'You are not allowed to delete events.',
    path: `/${eventId}`,
    options: { method: 'DELETE' },
  });
}

export async function addActivity(eventId, activity, user) {
  return authorizedRequest({
    action: 'addActivity',
    user,
    deniedMessage: 'You are not allowed to add activities.',
    path: `/${eventId}/activities`,
    options: {
      method: 'POST',
      body: JSON.stringify(activity),
    },
  });
}

export async function updateActivity(eventId, activity, user) {
  return authorizedRequest({
    action: 'updateActivity',
    user,
    deniedMessage: 'You are not allowed to update activities.',
    path: `/${eventId}/activities/${activity.id}`,
    options: {
      method: 'PUT',
      body: JSON.stringify({
        title: activity.title,
        description: activity.description,
      }),
    },
  });
}

export async function deleteActivity(eventId, activityId, user) {
  return authorizedRequest({
    action: 'deleteActivity',
    user,
    deniedMessage: 'You are not allowed to delete activities.',
    path: `/${eventId}/activities/${activityId}`,
    options: { method: 'DELETE' },
  });
}
