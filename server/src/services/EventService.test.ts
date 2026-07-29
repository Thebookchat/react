// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { EventService } from './EventService.js';
import { SqliteEventDao } from '../daos/SqliteEventDao.js';
import { NotFoundError, ValidationError } from '../errors.js';

describe('EventService error handling', () => {
  let tempDir: string;
  let service: EventService;

  beforeEach(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'event-service-'));
    service = new EventService(new SqliteEventDao(path.join(tempDir, 'nested', 'events.sqlite')));
  });

  afterEach(async () => {
    await fs.rm(tempDir, { recursive: true, force: true });
  });

  it('rejects incomplete events with a validation error', async () => {
    await expect(service.createEvent({ title: 'Retro', date: '', location: '' })).rejects.toBeInstanceOf(
      ValidationError
    );
    await expect(service.createEvent({ title: 'Retro', date: '', location: '' })).rejects.toThrow(
      /date, location/
    );
  });

  it('rejects activities that are missing a title', async () => {
    const created = await service.createEvent({ title: 'Retro', date: '2026-01-01', location: 'Remote' });

    await expect(
      service.addActivity(created.data.id, { title: '', description: 'No title' })
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it('reports missing events and activities as not found', async () => {
    await expect(service.getEventById('event-missing')).rejects.toBeInstanceOf(NotFoundError);
    await expect(service.deleteEvent('event-missing')).rejects.toBeInstanceOf(NotFoundError);
    await expect(service.updateEvent('event-missing', { title: 'New' })).rejects.toBeInstanceOf(NotFoundError);
    await expect(service.deleteActivity('event-missing', 'activity-missing')).rejects.toBeInstanceOf(
      NotFoundError
    );
  });

  it('exposes a clear error when the database cannot be opened', () => {
    expect(() => new SqliteEventDao(tempDir)).toThrow(/Unable to open the events database/);
  });
});
