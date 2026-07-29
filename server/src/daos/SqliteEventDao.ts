import Database from 'better-sqlite3';
import fs from 'node:fs';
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

export interface OperationResult<T> {
  data: T;
  sql: string | string[];
  params?: unknown;
}

export class SqliteEventDao {
  private readonly db: Database.Database;

  constructor(private readonly filePath: string) {
    this.filePath = path.resolve(filePath);
    try {
      fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
      this.db = new Database(this.filePath);
      this.initialize();
    } catch (error) {
      throw new Error(`Unable to open the events database at ${this.filePath}`, { cause: error });
    }
  }

  async findAll(): Promise<EventRecord[]> {
    const rows = this.db.prepare(`
      SELECT
        e.id AS event_id,
        e.title AS event_title,
        e.date AS event_date,
        e.location AS event_location,
        a.id AS activity_id,
        a.title AS activity_title,
        a.description AS activity_description
      FROM events e
      LEFT JOIN event_activities ea ON ea.event_id = e.id
      LEFT JOIN activities a ON a.id = ea.activity_id
      ORDER BY e.id, a.id
    `).all() as Array<{
      event_id: string;
      event_title: string;
      event_date: string;
      event_location: string;
      activity_id: string | null;
      activity_title: string | null;
      activity_description: string | null;
    }>;

    const eventsMap = new Map<string, EventRecord>();

    for (const row of rows) {
      if (!eventsMap.has(row.event_id)) {
        eventsMap.set(row.event_id, {
          id: row.event_id,
          title: row.event_title,
          date: row.event_date,
          location: row.event_location,
          activities: [],
        });
      }

      if (row.activity_id) {
        const event = eventsMap.get(row.event_id)!;
        event.activities.push({
          id: row.activity_id,
          title: row.activity_title ?? '',
          description: row.activity_description ?? '',
        });
      }
    }

    return Array.from(eventsMap.values());
  }

  async findById(id: string): Promise<EventRecord | null> {
    const event = this.db.prepare('SELECT id, title, date, location FROM events WHERE id = ?').get(id) as
      | { id: string; title: string; date: string; location: string }
      | undefined;

    if (!event) {
      return null;
    }

    const activities = this.db
      .prepare(
        'SELECT a.id, a.title, a.description FROM activities a JOIN event_activities ea ON ea.activity_id = a.id WHERE ea.event_id = ? ORDER BY a.id'
      )
      .all(id) as Array<{ id: string; title: string; description: string }>;

    return {
      id: event.id,
      title: event.title,
      date: event.date,
      location: event.location,
      activities,
    };
  }

  async create(input: CreateEventInput): Promise<OperationResult<EventRecord>> {
    const event = this.buildEvent(input);
    const insertEventSql = 'INSERT INTO events (id, title, date, location) VALUES (?, ?, ?, ?)';
    const insertActivitySql = 'INSERT INTO activities (id, title, description) VALUES (?, ?, ?)';
    const insertBridgeSql = 'INSERT INTO event_activities (event_id, activity_id) VALUES (?, ?)';

    const params: unknown[] = [[event.id, event.title, event.date, event.location]];

    this.db.transaction(() => {
      this.db.prepare(insertEventSql).run(event.id, event.title, event.date, event.location);

      for (const activity of event.activities) {
        this.db.prepare(insertActivitySql).run(activity.id, activity.title, activity.description);
        this.db.prepare(insertBridgeSql).run(event.id, activity.id);
        params.push([activity.id, activity.title, activity.description]);
        params.push([event.id, activity.id]);
      }
    })();

    return { data: event, sql: [insertEventSql, insertActivitySql, insertBridgeSql], params };
  }

  async update(id: string, updates: Partial<Pick<EventRecord, 'title' | 'date' | 'location'>>): Promise<OperationResult<EventRecord> | null> {
    const current = await this.findById(id);
    if (!current) {
      return null;
    }

    const sql = 'UPDATE events SET title = ?, date = ?, location = ? WHERE id = ?';
    const params = [updates.title ?? current.title, updates.date ?? current.date, updates.location ?? current.location, id];

    this.db.prepare(sql).run(...params);

    const updated = await this.findById(id);
    if (!updated) {
      return null;
    }

    return { data: updated, sql, params };
  }

  async delete(id: string): Promise<OperationResult<{ deletedId: string }> | null> {
    const exists = this.db.prepare('SELECT id FROM events WHERE id = ?').get(id);
    if (!exists) {
      return null;
    }

    const sqls: string[] = ['DELETE FROM activities WHERE id IN (SELECT activity_id FROM event_activities WHERE event_id = ?)', 'DELETE FROM event_activities WHERE event_id = ?', 'DELETE FROM events WHERE id = ?'];
    const params: unknown[] = [[id], [id], [id]];

    this.db.transaction(() => {
      this.db.prepare(sqls[0]).run(id);
      this.db.prepare(sqls[1]).run(id);
      this.db.prepare(sqls[2]).run(id);
    })();

    return { data: { deletedId: id }, sql: sqls, params };
  }

  async addActivity(eventId: string, activity: { title: string; description: string }): Promise<OperationResult<EventRecord> | null> {
    const event = await this.findById(eventId);
    if (!event) {
      return null;
    }

    const activityRecord: ActivityRecord = {
      id: `activity-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      title: activity.title,
      description: activity.description,
    };

    const insertActivitySql = 'INSERT INTO activities (id, title, description) VALUES (?, ?, ?)';
    const insertBridgeSql = 'INSERT INTO event_activities (event_id, activity_id) VALUES (?, ?)';
    const params = [activityRecord.id, activityRecord.title, activityRecord.description, eventId, activityRecord.id];

    this.db.transaction(() => {
      this.db.prepare(insertActivitySql).run(activityRecord.id, activityRecord.title, activityRecord.description);
      this.db.prepare(insertBridgeSql).run(eventId, activityRecord.id);
    })();

    const updated = await this.findById(eventId);
    if (!updated) {
      return null;
    }

    return { data: updated, sql: [insertActivitySql, insertBridgeSql], params };
  }

  async updateActivity(eventId: string, activityId: string, updates: Partial<Pick<ActivityRecord, 'title' | 'description'>>): Promise<OperationResult<EventRecord> | null> {
    const existing = this.db.prepare('SELECT 1 FROM event_activities WHERE event_id = ? AND activity_id = ?').get(eventId, activityId);
    if (!existing) {
      return null;
    }

    const sql = 'UPDATE activities SET title = ?, description = ? WHERE id = ?';
    const params = [updates.title ?? '', updates.description ?? '', activityId];

    this.db.prepare(sql).run(...params);

    const updated = await this.findById(eventId);
    if (!updated) {
      return null;
    }

    return { data: updated, sql, params };
  }

  async deleteActivity(eventId: string, activityId: string): Promise<OperationResult<EventRecord> | null> {
    const existing = this.db.prepare('SELECT 1 FROM event_activities WHERE event_id = ? AND activity_id = ?').get(eventId, activityId);
    if (!existing) {
      return null;
    }

    const sqls = ['DELETE FROM event_activities WHERE event_id = ? AND activity_id = ?', 'DELETE FROM activities WHERE id = ?'];
    const params = [[eventId, activityId], [activityId]];

    this.db.transaction(() => {
      this.db.prepare(sqls[0]).run(eventId, activityId);
      this.db.prepare(sqls[1]).run(activityId);
    })();

    const updated = await this.findById(eventId);
    if (!updated) {
      return null;
    }

    return { data: updated, sql: sqls, params };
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

  private initialize(): void {
    this.db.exec(`
      PRAGMA foreign_keys = ON;

      CREATE TABLE IF NOT EXISTS events (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        date TEXT NOT NULL,
        location TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS activities (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS event_activities (
        event_id TEXT NOT NULL,
        activity_id TEXT NOT NULL,
        PRIMARY KEY (event_id, activity_id),
        FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
        FOREIGN KEY (activity_id) REFERENCES activities(id) ON DELETE CASCADE
      );
    `);
  }
}
