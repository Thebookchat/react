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

function authHeaders(user) {
  const token = import.meta.env?.VITE_API_TOKEN;

  return {
    'Content-Type': 'application/json',
    'X-User-Role': user.role,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function request(path, user, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: { ...authHeaders(user), ...(options.headers || {}) },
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

export async function fetchEvents(user) {
  if (!canPerformAction('loadEvents', user)) {
    throw new Error('You are not allowed to view events.');
  }

  return request('/', user);
}

export async function fetchEventById(eventId, user) {
  if (!canPerformAction('loadEvent', user)) {
    throw new Error('You are not allowed to view event details.');
  }

  return request(`/${eventId}`, user);
}

export async function createEvent(event, user) {
  if (!canPerformAction('createEvent', user)) {
    throw new Error('You are not allowed to create events.');
  }

  return request('/', user, {
    method: 'POST',
    body: JSON.stringify(createEventRecord(event)),
  });
}

export async function updateEvent(updatedEvent, user) {
  if (!canPerformAction('updateEvent', user)) {
    throw new Error('You are not allowed to update events.');
  }

  return request(`/${updatedEvent.id}`, user, {
    method: 'PUT',
    body: JSON.stringify({
      title: updatedEvent.title,
      date: updatedEvent.date,
      location: updatedEvent.location,
    }),
  });
}

export async function deleteEvent(eventId, user) {
  if (!canPerformAction('deleteEvent', user)) {
    throw new Error('You are not allowed to delete events.');
  }

  return request(`/${eventId}`, user, { method: 'DELETE' });
}

export async function addActivity(eventId, activity, user) {
  if (!canPerformAction('addActivity', user)) {
    throw new Error('You are not allowed to add activities.');
  }

  return request(`/${eventId}/activities`, user, {
    method: 'POST',
    body: JSON.stringify(activity),
  });
}

export async function updateActivity(eventId, activity, user) {
  if (!canPerformAction('updateActivity', user)) {
    throw new Error('You are not allowed to update activities.');
  }

  return request(`/${eventId}/activities/${activity.id}`, user, {
    method: 'PUT',
    body: JSON.stringify({
      title: activity.title,
      description: activity.description,
    }),
  });
}

export async function deleteActivity(eventId, activityId, user) {
  if (!canPerformAction('deleteActivity', user)) {
    throw new Error('You are not allowed to delete activities.');
  }

  return request(`/${eventId}/activities/${activityId}`, user, { method: 'DELETE' });
}
