export type Role = 'organizer' | 'viewer';

export type Action =
  | 'loadEvents'
  | 'loadEvent'
  | 'createEvent'
  | 'addActivity'
  | 'updateEvent'
  | 'deleteEvent'
  | 'updateActivity'
  | 'deleteActivity';

export interface Actor {
  role: Role;
}

const rolePolicy: Record<Role, Action[]> = {
  organizer: [
    'loadEvents',
    'loadEvent',
    'createEvent',
    'addActivity',
    'updateEvent',
    'deleteEvent',
    'updateActivity',
    'deleteActivity',
  ],
  viewer: ['loadEvents', 'loadEvent'],
};

export const ROLES = Object.keys(rolePolicy) as Role[];

export function isRole(value: unknown): value is Role {
  return typeof value === 'string' && (ROLES as string[]).includes(value);
}

export function canPerformAction(action: Action, actor: Actor): boolean {
  return rolePolicy[actor.role]?.includes(action) ?? false;
}
