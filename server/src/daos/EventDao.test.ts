// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { JsonFileEventDao } from './JsonFileEventDao.js';

describe('JsonFileEventDao', () => {
  let tempDir: string;
  let dao: JsonFileEventDao;

  beforeEach(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'events-dao-'));
    dao = new JsonFileEventDao(path.join(tempDir, 'events.sqlite'));
  });

  afterEach(async () => {
    await fs.rm(tempDir, { recursive: true, force: true });
  });

  it('persists and reloads events from a file-backed store', async () => {
    const created = await dao.create({
      title: 'Launch Party',
      date: '2026-08-01',
      location: 'Seattle',
      activities: [{ title: 'Setup', description: 'Open doors' }],
    });

    const stored = await dao.findAll();
    expect(stored).toHaveLength(1);
    expect(stored[0].id).toBe(created.id);
    expect(stored[0].activities[0].title).toBe('Setup');
  });

  it('adds activities and persists them to disk', async () => {
    const created = await dao.create({
      title: 'Workshop',
      date: '2026-09-01',
      location: 'Remote',
      activities: [],
    });

    const updated = await dao.addActivity(created.id, {
      title: 'Check-in',
      description: 'Welcome attendees',
    });

    expect(updated).not.toBeNull();
    expect(updated?.activities).toHaveLength(1);
    expect(updated?.activities[0].title).toBe('Check-in');

    const reloaded = await dao.findById(created.id);
    expect(reloaded?.activities).toHaveLength(1);
  });
});
