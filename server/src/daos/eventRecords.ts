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

export type EventUpdates = Partial<Pick<EventRecord, 'title' | 'date' | 'location'>>;

export type ActivityUpdates = Partial<Pick<ActivityRecord, 'title' | 'description'>>;

export type ActivityInput = { title: string; description: string };

export function buildEventRecord(input: CreateEventInput): EventRecord {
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

export function buildActivityRecord(activity: ActivityInput): ActivityRecord {
  return {
    id: `activity-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    title: activity.title,
    description: activity.description,
  };
}
