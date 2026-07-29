import { SqliteEventDao } from '../daos/SqliteEventDao.js';
import type {
  ActivityInput,
  ActivityUpdates,
  CreateEventInput,
  EventRecord,
  EventUpdates,
  OperationResult,
} from '../daos/eventRecords.js';

function requireFound<T>(value: T | null, message: string): T {
  if (!value) {
    throw new Error(message);
  }
  return value;
}

export class EventService {
  constructor(private readonly dao: SqliteEventDao) {}

  async listEvents(): Promise<EventRecord[]> {
    return this.dao.findAll();
  }

  async getEventById(id: string): Promise<EventRecord> {
    return requireFound(await this.dao.findById(id), 'Event not found');
  }

  async createEvent(input: CreateEventInput): Promise<OperationResult<EventRecord>> {
    return this.dao.create(input);
  }

  async updateEvent(id: string, updates: EventUpdates): Promise<OperationResult<EventRecord>> {
    return requireFound(await this.dao.update(id, updates), 'Event not found');
  }

  async deleteEvent(id: string): Promise<OperationResult<{ deletedId: string }>> {
    return requireFound(await this.dao.delete(id), 'Event not found');
  }

  async addActivity(eventId: string, activity: ActivityInput): Promise<OperationResult<EventRecord>> {
    return requireFound(await this.dao.addActivity(eventId, activity), 'Event not found');
  }

  async updateActivity(
    eventId: string,
    activityId: string,
    updates: ActivityUpdates
  ): Promise<OperationResult<EventRecord>> {
    return requireFound(await this.dao.updateActivity(eventId, activityId, updates), 'Activity not found');
  }

  async deleteActivity(eventId: string, activityId: string): Promise<OperationResult<EventRecord>> {
    return requireFound(await this.dao.deleteActivity(eventId, activityId), 'Activity not found');
  }
}
