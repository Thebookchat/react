// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { SqliteEventDao } from './SqliteEventDao.js';

describe('SqliteEventDao', () => {
  let tempDir: string;
  let dao: SqliteEventDao;

  beforeEach(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'sqlite-dao-'));
    dao = new SqliteEventDao(path.join(tempDir, 'events.sqlite'));
  });

  afterEach(async () => {
    await fs.rm(tempDir, { recursive: true, force: true });
  });

  it('starts with no events', async () => {
    expect(await dao.findAll()).toEqual([]);
  });

  it('creates an event with activities and returns the generated SQL', async () => {
    const result = await dao.create({
      title: 'Launch Party',
      date: '2026-08-01',
      location: 'Seattle',
      activities: [{ title: 'Setup', description: 'Open doors' }],
    });

    expect(result.data.id).toMatch(/^event-/);
    expect(result.data.title).toBe('Launch Party');
    expect(result.data.activities).toHaveLength(1);
    expect(result.data.activities[0].id).toMatch(/^activity-/);
    expect(result.sql).toHaveLength(3);
  });

  it('finds all events including their activities', async () => {
    await dao.create({
      title: 'Workshop',
      date: '2026-09-01',
      location: 'Remote',
      activities: [{ title: 'Check-in', description: 'Welcome' }],
    });

    const events = await dao.findAll();
    expect(events).toHaveLength(1);
    expect(events[0].activities).toHaveLength(1);
    expect(events[0].activities[0].title).toBe('Check-in');
  });

  it('creates an event without activities', async () => {
    const result = await dao.create({ title: 'Solo', date: '2026-10-01', location: 'Here' });
    expect(result.data.activities).toEqual([]);

    const found = await dao.findById(result.data.id);
    expect(found?.activities).toEqual([]);
  });

  it('finds an event by id and returns null for missing ids', async () => {
    const created = await dao.create({ title: 'Meetup', date: '2026-11-01', location: 'Denver' });

    const found = await dao.findById(created.data.id);
    expect(found?.title).toBe('Meetup');
    expect(await dao.findById('does-not-exist')).toBeNull();
  });

  it('updates an event, keeping unchanged fields', async () => {
    const created = await dao.create({ title: 'Old', date: '2026-01-01', location: 'A' });

    const updated = await dao.update(created.data.id, { title: 'New' });
    expect(updated).not.toBeNull();
    expect(updated?.data.title).toBe('New');
    expect(updated?.data.date).toBe('2026-01-01');
    expect(updated?.data.location).toBe('A');
  });

  it('returns null when updating a missing event', async () => {
    expect(await dao.update('missing', { title: 'x' })).toBeNull();
  });

  it('deletes an event and its activities', async () => {
    const created = await dao.create({
      title: 'Temp',
      date: '2026-02-01',
      location: 'B',
      activities: [{ title: 'a', description: 'b' }],
    });

    const deleted = await dao.delete(created.data.id);
    expect(deleted?.data.deletedId).toBe(created.data.id);
    expect(await dao.findById(created.data.id)).toBeNull();
    expect(await dao.findAll()).toEqual([]);
  });

  it('returns null when deleting a missing event', async () => {
    expect(await dao.delete('missing')).toBeNull();
  });

  it('adds an activity to an existing event', async () => {
    const created = await dao.create({ title: 'Conf', date: '2026-03-01', location: 'C' });

    const updated = await dao.addActivity(created.data.id, { title: 'Keynote', description: 'Talk' });
    expect(updated?.data.activities).toHaveLength(1);
    expect(updated?.data.activities[0].title).toBe('Keynote');
  });

  it('returns null when adding an activity to a missing event', async () => {
    expect(await dao.addActivity('missing', { title: 't', description: 'd' })).toBeNull();
  });

  it('updates an existing activity', async () => {
    const created = await dao.create({
      title: 'Conf',
      date: '2026-04-01',
      location: 'D',
      activities: [{ title: 'Old', description: 'Old desc' }],
    });
    const activityId = created.data.activities[0].id;

    const updated = await dao.updateActivity(created.data.id, activityId, {
      title: 'Updated',
      description: 'Updated desc',
    });

    const activity = updated?.data.activities.find((a) => a.id === activityId);
    expect(activity?.title).toBe('Updated');
    expect(activity?.description).toBe('Updated desc');
  });

  it('returns null when updating a missing activity', async () => {
    const created = await dao.create({ title: 'Conf', date: '2026-05-01', location: 'E' });
    expect(await dao.updateActivity(created.data.id, 'nope', { title: 'x' })).toBeNull();
  });

  it('deletes an existing activity', async () => {
    const created = await dao.create({
      title: 'Conf',
      date: '2026-06-01',
      location: 'F',
      activities: [{ title: 'Remove me', description: 'desc' }],
    });
    const activityId = created.data.activities[0].id;

    const updated = await dao.deleteActivity(created.data.id, activityId);
    expect(updated?.data.activities).toHaveLength(0);
  });

  it('returns null when deleting a missing activity', async () => {
    const created = await dao.create({ title: 'Conf', date: '2026-07-01', location: 'G' });
    expect(await dao.deleteActivity(created.data.id, 'nope')).toBeNull();
  });
});
