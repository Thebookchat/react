import type { CreateEventInput } from '../daos/SqliteEventDao.js';

export class ValidationError extends Error {}

const MAX_TEXT_LENGTH = 200;
const MAX_DESCRIPTION_LENGTH = 2000;
const MAX_ACTIVITIES = 50;
const MAX_ID_LENGTH = 100;
const ID_PATTERN = /^[A-Za-z0-9._-]+$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function requireString(value: unknown, field: string, maxLength: number): string {
  if (typeof value !== 'string') {
    throw new ValidationError(`${field} must be a string`);
  }

  const trimmed = value.trim();

  if (!trimmed) {
    throw new ValidationError(`${field} is required`);
  }

  if (trimmed.length > maxLength) {
    throw new ValidationError(`${field} must be at most ${maxLength} characters`);
  }

  return trimmed;
}

function optionalString(value: unknown, field: string, maxLength: number): string | undefined {
  if (value === undefined) {
    return undefined;
  }

  return requireString(value, field, maxLength);
}

function requireDate(value: unknown, field: string): string {
  const date = requireString(value, field, MAX_TEXT_LENGTH);

  if (!DATE_PATTERN.test(date) || Number.isNaN(Date.parse(date))) {
    throw new ValidationError(`${field} must be an ISO date (YYYY-MM-DD)`);
  }

  return date;
}

function asObject(value: unknown, field: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new ValidationError(`${field} must be an object`);
  }

  return value as Record<string, unknown>;
}

export function validateId(value: unknown, field = 'id'): string {
  const id = requireString(value, field, MAX_ID_LENGTH);

  if (!ID_PATTERN.test(id)) {
    throw new ValidationError(`${field} contains invalid characters`);
  }

  return id;
}

export function validateActivityInput(body: unknown): { title: string; description: string } {
  const activity = asObject(body, 'activity');

  return {
    title: requireString(activity.title, 'title', MAX_TEXT_LENGTH),
    description: requireString(activity.description, 'description', MAX_DESCRIPTION_LENGTH),
  };
}

export function validateActivityUpdates(body: unknown): { title?: string; description?: string } {
  const activity = asObject(body, 'activity');
  const updates = {
    title: optionalString(activity.title, 'title', MAX_TEXT_LENGTH),
    description: optionalString(activity.description, 'description', MAX_DESCRIPTION_LENGTH),
  };

  if (updates.title === undefined && updates.description === undefined) {
    throw new ValidationError('At least one of title or description is required');
  }

  return updates;
}

export function validateCreateEventInput(body: unknown): CreateEventInput {
  const event = asObject(body, 'event');
  const activities = event.activities ?? [];

  if (!Array.isArray(activities)) {
    throw new ValidationError('activities must be an array');
  }

  if (activities.length > MAX_ACTIVITIES) {
    throw new ValidationError(`activities must contain at most ${MAX_ACTIVITIES} items`);
  }

  return {
    title: requireString(event.title, 'title', MAX_TEXT_LENGTH),
    date: requireDate(event.date, 'date'),
    location: requireString(event.location, 'location', MAX_TEXT_LENGTH),
    activities: activities.map(validateActivityInput),
  };
}

export function validateEventUpdates(body: unknown): { title?: string; date?: string; location?: string } {
  const event = asObject(body, 'event');
  const updates = {
    title: optionalString(event.title, 'title', MAX_TEXT_LENGTH),
    date: event.date === undefined ? undefined : requireDate(event.date, 'date'),
    location: optionalString(event.location, 'location', MAX_TEXT_LENGTH),
  };

  if (updates.title === undefined && updates.date === undefined && updates.location === undefined) {
    throw new ValidationError('At least one of title, date, or location is required');
  }

  return updates;
}
