// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  ValidationError,
  validateActivityUpdates,
  validateCreateEventInput,
  validateEventUpdates,
  validateId,
} from './eventValidation.js';

describe('validateCreateEventInput', () => {
  it('keeps only known fields and trims values', () => {
    const input = validateCreateEventInput({
      title: '  Launch Party ',
      date: '2026-08-01',
      location: 'Seattle',
      id: 'event-attacker-controlled',
      activities: [{ title: 'Setup', description: 'Open doors' }],
    });

    expect(input).toEqual({
      title: 'Launch Party',
      date: '2026-08-01',
      location: 'Seattle',
      activities: [{ title: 'Setup', description: 'Open doors' }],
    });
  });

  it.each([
    [{}, 'missing fields'],
    [{ title: 'x', date: 'not-a-date', location: 'y' }, 'invalid date'],
    [{ title: 'x'.repeat(201), date: '2026-08-01', location: 'y' }, 'title too long'],
    [{ title: 'x', date: '2026-08-01', location: 'y', activities: 'nope' }, 'activities not an array'],
    [{ title: { $ne: null }, date: '2026-08-01', location: 'y' }, 'non-string title'],
  ])('rejects %j (%s)', (body: unknown, _reason: string) => {
    expect(() => validateCreateEventInput(body)).toThrow(ValidationError);
  });
});

describe('validateEventUpdates', () => {
  it('requires at least one updatable field', () => {
    expect(() => validateEventUpdates({})).toThrow(ValidationError);
  });

  it('returns only provided fields', () => {
    expect(validateEventUpdates({ location: 'Remote' })).toEqual({
      title: undefined,
      date: undefined,
      location: 'Remote',
    });
  });
});

describe('validateActivityUpdates', () => {
  it('requires at least one updatable field', () => {
    expect(() => validateActivityUpdates({})).toThrow(ValidationError);
  });
});

describe('validateId', () => {
  it('accepts generated identifiers', () => {
    expect(validateId('event-1750000000000')).toBe('event-1750000000000');
  });

  it.each(["event-1' OR 1=1 --", '../../etc/passwd', '', 'a'.repeat(101)])('rejects %j', (id) => {
    expect(() => validateId(id)).toThrow(ValidationError);
  });
});
