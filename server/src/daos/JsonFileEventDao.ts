import fs from 'node:fs/promises';
import path from 'node:path';

import {
  buildActivityRecord,
  buildEventRecord,
  type ActivityInput,
  type ActivityUpdates,
  type CreateEventInput,
  type EventRecord,
  type EventUpdates,
} from './eventRecords.js';

export type {
  ActivityRecord,
  EventRecord,
  CreateEventInput,
} from './eventRecords.js';

export class JsonFileEventDao {
  constructor(private readonly filePath: string) {
    this.filePath = path.resolve(filePath);
  }

  async findAll(): Promise<EventRecord[]> {
    const data = await this.readStore();
    return data.events;
  }

  async findById(id: string): Promise<EventRecord | null> {
    const events = await this.findAll();
    return events.find((event) => event.id === id) ?? null;
  }

  async create(input: CreateEventInput): Promise<EventRecord> {
    const events = await this.findAll();
    const event = buildEventRecord(input);
    events.push(event);
    await this.writeStore(events);
    return event;
  }

  async update(id: string, updates: EventUpdates): Promise<EventRecord | null> {
    const events = await this.findAll();
    const index = events.findIndex((event) => event.id === id);
    if (index === -1) {
      return null;
    }

    events[index] = { ...events[index], ...updates };
    await this.writeStore(events);
    return events[index];
  }

  async delete(id: string): Promise<boolean> {
    const events = await this.findAll();
    const nextEvents = events.filter((event) => event.id !== id);
    if (nextEvents.length === events.length) {
      return false;
    }

    await this.writeStore(nextEvents);
    return true;
  }

  async addActivity(eventId: string, activity: ActivityInput): Promise<EventRecord | null> {
    const events = await this.findAll();
    const event = events.find((item) => item.id === eventId);
    if (!event) {
      return null;
    }

    const activityRecord = buildActivityRecord(activity);

    event.activities = [...event.activities, activityRecord];
    await this.writeStore(events);
    return event;
  }

  async updateActivity(eventId: string, activityId: string, updates: ActivityUpdates): Promise<EventRecord | null> {
    const events = await this.findAll();
    const event = events.find((item) => item.id === eventId);
    if (!event) {
      return null;
    }

    const activity = event.activities.find((item) => item.id === activityId);
    if (!activity) {
      return null;
    }

    Object.assign(activity, updates);
    await this.writeStore(events);
    return event;
  }

  async deleteActivity(eventId: string, activityId: string): Promise<EventRecord | null> {
    const events = await this.findAll();
    const event = events.find((item) => item.id === eventId);
    if (!event) {
      return null;
    }

    const beforeCount = event.activities.length;
    event.activities = event.activities.filter((item) => item.id !== activityId);
    if (event.activities.length === beforeCount) {
      return null;
    }

    await this.writeStore(events);
    return event;
  }

  private async readStore(): Promise<{ events: EventRecord[] }> {
    try {
      const existing = await fs.readFile(this.filePath, 'utf8');
      const parsed = JSON.parse(existing);
      return { events: Array.isArray(parsed.events) ? parsed.events : [] };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return { events: [] };
      }
      throw error;
    }
  }

  private async writeStore(events: EventRecord[]): Promise<void> {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    await fs.writeFile(this.filePath, JSON.stringify({ events }, null, 2), 'utf8');
  }
}
