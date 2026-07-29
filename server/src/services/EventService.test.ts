// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EventService } from './EventService.js';
import type { SqliteEventDao } from '../daos/SqliteEventDao.js';

type MockDao = {
  [K in keyof SqliteEventDao]: ReturnType<typeof vi.fn>;
};

function createMockDao(): MockDao {
  return {
    findAll: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    addActivity: vi.fn(),
    updateActivity: vi.fn(),
    deleteActivity: vi.fn(),
  } as unknown as MockDao;
}

describe('EventService', () => {
  let dao: MockDao;
  let service: EventService;

  beforeEach(() => {
    dao = createMockDao();
    service = new EventService(dao as unknown as SqliteEventDao);
  });

  it('lists events by delegating to the dao', async () => {
    const events = [{ id: 'event-1', title: 'A', date: 'd', location: 'l', activities: [] }];
    dao.findAll.mockResolvedValue(events);

    expect(await service.listEvents()).toBe(events);
    expect(dao.findAll).toHaveBeenCalledOnce();
  });

  it('returns an event by id', async () => {
    const event = { id: 'event-1', title: 'A', date: 'd', location: 'l', activities: [] };
    dao.findById.mockResolvedValue(event);

    expect(await service.getEventById('event-1')).toBe(event);
    expect(dao.findById).toHaveBeenCalledWith('event-1');
  });

  it('throws when the event is not found', async () => {
    dao.findById.mockResolvedValue(null);
    await expect(service.getEventById('missing')).rejects.toThrow('Event not found');
  });

  it('creates an event', async () => {
    const result = { data: { id: 'event-1' }, sql: 'INSERT' };
    dao.create.mockResolvedValue(result);

    const input = { title: 'A', date: 'd', location: 'l' };
    expect(await service.createEvent(input)).toBe(result);
    expect(dao.create).toHaveBeenCalledWith(input);
  });

  it('updates an event', async () => {
    const result = { data: { id: 'event-1', title: 'B' }, sql: 'UPDATE' };
    dao.update.mockResolvedValue(result);

    expect(await service.updateEvent('event-1', { title: 'B' })).toBe(result);
    expect(dao.update).toHaveBeenCalledWith('event-1', { title: 'B' });
  });

  it('throws when updating a missing event', async () => {
    dao.update.mockResolvedValue(null);
    await expect(service.updateEvent('missing', { title: 'B' })).rejects.toThrow('Event not found');
  });

  it('deletes an event', async () => {
    const result = { data: { deletedId: 'event-1' }, sql: 'DELETE' };
    dao.delete.mockResolvedValue(result);

    expect(await service.deleteEvent('event-1')).toBe(result);
  });

  it('throws when deleting a missing event', async () => {
    dao.delete.mockResolvedValue(null);
    await expect(service.deleteEvent('missing')).rejects.toThrow('Event not found');
  });

  it('adds an activity', async () => {
    const result = { data: { id: 'event-1' }, sql: 'INSERT' };
    dao.addActivity.mockResolvedValue(result);

    expect(await service.addActivity('event-1', { title: 't', description: 'd' })).toBe(result);
    expect(dao.addActivity).toHaveBeenCalledWith('event-1', { title: 't', description: 'd' });
  });

  it('throws when adding an activity to a missing event', async () => {
    dao.addActivity.mockResolvedValue(null);
    await expect(service.addActivity('missing', { title: 't', description: 'd' })).rejects.toThrow(
      'Event not found'
    );
  });

  it('updates an activity', async () => {
    const result = { data: { id: 'event-1' }, sql: 'UPDATE' };
    dao.updateActivity.mockResolvedValue(result);

    expect(await service.updateActivity('event-1', 'activity-1', { title: 't' })).toBe(result);
    expect(dao.updateActivity).toHaveBeenCalledWith('event-1', 'activity-1', { title: 't' });
  });

  it('throws when updating a missing activity', async () => {
    dao.updateActivity.mockResolvedValue(null);
    await expect(service.updateActivity('e', 'a', { title: 't' })).rejects.toThrow('Activity not found');
  });

  it('deletes an activity', async () => {
    const result = { data: { id: 'event-1' }, sql: 'DELETE' };
    dao.deleteActivity.mockResolvedValue(result);

    expect(await service.deleteActivity('event-1', 'activity-1')).toBe(result);
  });

  it('throws when deleting a missing activity', async () => {
    dao.deleteActivity.mockResolvedValue(null);
    await expect(service.deleteActivity('e', 'a')).rejects.toThrow('Activity not found');
  });
});
