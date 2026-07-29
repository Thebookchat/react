import Database from 'better-sqlite3';
import path from 'node:path';

import {
  buildActivityRecord,
  buildEventRecord,
  type ActivityInput,
  type ActivityUpdates,
  type CreateEventInput,
  type EventRecord,
  type EventUpdates,
  type OperationResult,
} from './eventRecords.js';

export type {
  ActivityRecord,
  EventRecord,
  CreateEventInput,
  OperationResult,
} from './eventRecords.js';

export class SqliteEventDao {
  private readonly db: Database.Database;

  constructor(private readonly filePath: string) {
    this.filePath = path.resolve(filePath);
    this.db = new Database(this.filePath);
    this.initialize();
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
    const event = buildEventRecord(input);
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

  async update(id: string, updates: EventUpdates): Promise<OperationResult<EventRecord> | null> {
    const current = await this.findById(id);
    if (!current) {
      return null;
    }

    const sql = 'UPDATE events SET title = ?, date = ?, location = ? WHERE id = ?';
    const params = [updates.title ?? current.title, updates.date ?? current.date, updates.location ?? current.location, id];

    this.db.prepare(sql).run(...params);

    return this.resultForEvent(id, sql, params);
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

  async addActivity(eventId: string, activity: ActivityInput): Promise<OperationResult<EventRecord> | null> {
    const event = await this.findById(eventId);
    if (!event) {
      return null;
    }

    const activityRecord = buildActivityRecord(activity);

    const insertActivitySql = 'INSERT INTO activities (id, title, description) VALUES (?, ?, ?)';
    const insertBridgeSql = 'INSERT INTO event_activities (event_id, activity_id) VALUES (?, ?)';
    const params = [activityRecord.id, activityRecord.title, activityRecord.description, eventId, activityRecord.id];

    this.db.transaction(() => {
      this.db.prepare(insertActivitySql).run(activityRecord.id, activityRecord.title, activityRecord.description);
      this.db.prepare(insertBridgeSql).run(eventId, activityRecord.id);
    })();

    return this.resultForEvent(eventId, [insertActivitySql, insertBridgeSql], params);
  }

  async updateActivity(eventId: string, activityId: string, updates: ActivityUpdates): Promise<OperationResult<EventRecord> | null> {
    if (!this.hasActivity(eventId, activityId)) {
      return null;
    }

    const sql = 'UPDATE activities SET title = ?, description = ? WHERE id = ?';
    const params = [updates.title ?? '', updates.description ?? '', activityId];

    this.db.prepare(sql).run(...params);

    return this.resultForEvent(eventId, sql, params);
  }

  async deleteActivity(eventId: string, activityId: string): Promise<OperationResult<EventRecord> | null> {
    if (!this.hasActivity(eventId, activityId)) {
      return null;
    }

    const sqls = ['DELETE FROM event_activities WHERE event_id = ? AND activity_id = ?', 'DELETE FROM activities WHERE id = ?'];
    const params = [[eventId, activityId], [activityId]];

    this.db.transaction(() => {
      this.db.prepare(sqls[0]).run(eventId, activityId);
      this.db.prepare(sqls[1]).run(activityId);
    })();

    return this.resultForEvent(eventId, sqls, params);
  }

  private hasActivity(eventId: string, activityId: string): boolean {
    return Boolean(
      this.db
        .prepare('SELECT 1 FROM event_activities WHERE event_id = ? AND activity_id = ?')
        .get(eventId, activityId)
    );
  }

  private async resultForEvent(
    eventId: string,
    sql: string | string[],
    params: unknown
  ): Promise<OperationResult<EventRecord> | null> {
    const updated = await this.findById(eventId);
    if (!updated) {
      return null;
    }

    return { data: updated, sql, params };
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
