import { SqliteEventDao, type CreateEventInput, type EventRecord, type OperationResult } from '../daos/SqliteEventDao.js';
import { NotFoundError, ValidationError } from '../errors.js';

export class EventService {
  constructor(private readonly dao: SqliteEventDao) {}

  async listEvents(): Promise<EventRecord[]> {
    return this.dao.findAll();
  }

  async getEventById(id: string): Promise<EventRecord> {
    const event = await this.dao.findById(id);
    if (!event) {
      throw new NotFoundError(`Event ${id} not found`);
    }
    return event;
  }

  async createEvent(input: CreateEventInput): Promise<OperationResult<EventRecord>> {
    this.assertValidEventInput(input);
    return this.dao.create(input);
  }

  async updateEvent(id: string, updates: Partial<Pick<EventRecord, 'title' | 'date' | 'location'>>): Promise<OperationResult<EventRecord>> {
    const event = await this.dao.update(id, updates);
    if (!event) {
      throw new NotFoundError(`Event ${id} not found`);
    }
    return event;
  }

  async deleteEvent(id: string): Promise<OperationResult<{ deletedId: string }>> {
    const deleted = await this.dao.delete(id);
    if (!deleted) {
      throw new NotFoundError(`Event ${id} not found`);
    }
    return deleted;
  }

  async addActivity(eventId: string, activity: { title: string; description: string }): Promise<OperationResult<EventRecord>> {
    this.assertValidActivityInput(activity);
    const event = await this.dao.addActivity(eventId, activity);
    if (!event) {
      throw new NotFoundError(`Event ${eventId} not found`);
    }
    return event;
  }

  async updateActivity(eventId: string, activityId: string, updates: { title?: string; description?: string }): Promise<OperationResult<EventRecord>> {
    const event = await this.dao.updateActivity(eventId, activityId, updates);
    if (!event) {
      throw new NotFoundError(`Activity ${activityId} not found on event ${eventId}`);
    }
    return event;
  }

  async deleteActivity(eventId: string, activityId: string): Promise<OperationResult<EventRecord>> {
    const event = await this.dao.deleteActivity(eventId, activityId);
    if (!event) {
      throw new NotFoundError(`Activity ${activityId} not found on event ${eventId}`);
    }
    return event;
  }

  private assertValidEventInput(input: CreateEventInput | undefined | null): void {
    const missing = (['title', 'date', 'location'] as const).filter((field) => !input?.[field]);
    if (missing.length > 0) {
      throw new ValidationError(`Missing required event fields: ${missing.join(', ')}`);
    }

    if (input?.activities && !Array.isArray(input.activities)) {
      throw new ValidationError('Event activities must be an array');
    }

    for (const activity of input?.activities ?? []) {
      if (typeof activity?.title !== 'string' || typeof activity?.description !== 'string') {
        throw new ValidationError('Each activity requires a title and a description');
      }
    }
  }

  private assertValidActivityInput(activity: { title?: string; description?: string } | undefined | null): void {
    if (!activity?.title) {
      throw new ValidationError('Activity title is required');
    }
  }
}
