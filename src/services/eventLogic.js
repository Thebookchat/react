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

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request(path, options = {}) {
  const url = `${API_BASE_URL}${path}`;
  const method = options.method ?? 'GET';

  let response;
  try {
    response = await fetch(url, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
  } catch (error) {
    throw new Error(`${method} ${url} could not reach the server`, { cause: error });
  }

  if (!response.ok) {
    const message = await readErrorMessage(response);
    throw new ApiError(`${message} (${method} ${url} → ${response.status})`, response.status);
  }

  if (response.status === 204) {
    return null;
  }

  try {
    return await response.json();
  } catch (error) {
    throw new Error(`${method} ${url} returned a response that is not valid JSON`, { cause: error });
  }
}

async function readErrorMessage(response) {
  const body = await response.text().catch(() => '');

  try {
    return JSON.parse(body).error || response.statusText || 'Request failed';
  } catch {
    return body || response.statusText || 'Request failed';
  }
}

export async function fetchEvents(user) {
  if (!canPerformAction('loadEvents', user)) {
    throw new Error('You are not allowed to view events.');
  }

  return request('/');
}

export async function fetchEventById(eventId, user) {
  if (!canPerformAction('loadEvent', user)) {
    throw new Error('You are not allowed to view event details.');
  }

  return request(`/${eventId}`);
}

export async function createEvent(event, user) {
  if (!canPerformAction('createEvent', user)) {
    throw new Error('You are not allowed to create events.');
  }

  return request('/', {
    method: 'POST',
    body: JSON.stringify(createEventRecord(event)),
  });
}

export async function updateEvent(updatedEvent, user) {
  if (!canPerformAction('updateEvent', user)) {
    throw new Error('You are not allowed to update events.');
  }

  return request(`/${updatedEvent.id}`, {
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

  return request(`/${eventId}`, { method: 'DELETE' });
}

export async function addActivity(eventId, activity, user) {
  if (!canPerformAction('addActivity', user)) {
    throw new Error('You are not allowed to add activities.');
  }

  return request(`/${eventId}/activities`, {
    method: 'POST',
    body: JSON.stringify(activity),
  });
}

export async function updateActivity(eventId, activity, user) {
  if (!canPerformAction('updateActivity', user)) {
    throw new Error('You are not allowed to update activities.');
  }

  return request(`/${eventId}/activities/${activity.id}`, {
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

  return request(`/${eventId}/activities/${activityId}`, { method: 'DELETE' });
}
