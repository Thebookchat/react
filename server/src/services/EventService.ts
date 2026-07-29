import { NotFoundError } from '../errors.js';
import { SqliteEventDao, type CreateEventInput, type EventRecord, type OperationResult } from '../daos/SqliteEventDao.js';

export class EventService {
  constructor(private readonly dao: SqliteEventDao) {}

  async listEvents(): Promise<EventRecord[]> {
    return this.dao.findAll();
  }

  async getEventById(id: string): Promise<EventRecord> {
    const event = await this.dao.findById(id);
    if (!event) {
      throw new NotFoundError('Event not found');
    }
    return event;
  }

  async createEvent(input: CreateEventInput): Promise<OperationResult<EventRecord>> {
    return this.dao.create(input);
  }

  async updateEvent(id: string, updates: Partial<Pick<EventRecord, 'title' | 'date' | 'location'>>): Promise<OperationResult<EventRecord>> {
    const event = await this.dao.update(id, updates);
    if (!event) {
      throw new NotFoundError('Event not found');
    }
    return event;
  }

  async deleteEvent(id: string): Promise<OperationResult<{ deletedId: string }>> {
    const deleted = await this.dao.delete(id);
    if (!deleted) {
      throw new NotFoundError('Event not found');
    }
    return deleted;
  }

  async addActivity(eventId: string, activity: { title: string; description: string }): Promise<OperationResult<EventRecord>> {
    const event = await this.dao.addActivity(eventId, activity);
    if (!event) {
      throw new NotFoundError('Event not found');
    }
    return event;
  }

  async updateActivity(eventId: string, activityId: string, updates: { title?: string; description?: string }): Promise<OperationResult<EventRecord>> {
    const event = await this.dao.updateActivity(eventId, activityId, updates);
    if (!event) {
      throw new NotFoundError('Activity not found');
    }
    return event;
  }

  async deleteActivity(eventId: string, activityId: string): Promise<OperationResult<EventRecord>> {
    const event = await this.dao.deleteActivity(eventId, activityId);
    if (!event) {
      throw new NotFoundError('Activity not found');
    }
    return event;
  }
}
