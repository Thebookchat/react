import fs from 'node:fs/promises';
import path from 'node:path';

export interface ActivityRecord {
  id: string;
  title: string;
  description: string;
}

export interface EventRecord {
  id: string;
  title: string;
  date: string;
  location: string;
  activities: ActivityRecord[];
}

export interface CreateEventInput {
  title: string;
  date: string;
  location: string;
  activities?: Array<{ title: string; description: string }>;
}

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
    const event = this.buildEvent(input);
    events.push(event);
    await this.writeStore(events);
    return event;
  }

  async update(id: string, updates: Partial<Pick<EventRecord, 'title' | 'date' | 'location'>>): Promise<EventRecord | null> {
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

  async addActivity(eventId: string, activity: { title: string; description: string }): Promise<EventRecord | null> {
    const events = await this.findAll();
    const event = events.find((item) => item.id === eventId);
    if (!event) {
      return null;
    }

    const activityRecord: ActivityRecord = {
      id: `activity-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      title: activity.title,
      description: activity.description,
    };

    event.activities = [...event.activities, activityRecord];
    await this.writeStore(events);
    return event;
  }

  async updateActivity(eventId: string, activityId: string, updates: Partial<Pick<ActivityRecord, 'title' | 'description'>>): Promise<EventRecord | null> {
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

  private buildEvent(input: CreateEventInput): EventRecord {
    const now = Date.now();
    return {
      id: `event-${now}`,
      title: input.title,
      date: input.date,
      location: input.location,
      activities: (input.activities ?? []).map((activity, index) => ({
        id: `activity-${now}-${index}`,
        title: activity.title,
        description: activity.description,
      })),
    };
  }

  private async readStore(): Promise<{ events: EventRecord[] }> {
    let existing: string;
    try {
      existing = await fs.readFile(this.filePath, 'utf8');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return { events: [] };
      }
      throw error;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(existing);
    } catch (error) {
      throw new Error(`Event store at ${this.filePath} contains invalid JSON`, { cause: error });
    }

    const events = (parsed as { events?: unknown } | null)?.events;
    if (!Array.isArray(events)) {
      throw new Error(`Event store at ${this.filePath} is missing an "events" array`);
    }

    return { events: events as EventRecord[] };
  }

  private async writeStore(events: EventRecord[]): Promise<void> {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    await fs.writeFile(this.filePath, JSON.stringify({ events }, null, 2), 'utf8');
  }
}
