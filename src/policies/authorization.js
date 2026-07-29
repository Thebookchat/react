const rolePolicy = {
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

export function buildUser(role = 'viewer') {
  return {
    id: `user-${role}`,
    name: role === 'organizer' ? 'Event Organizer' : 'Read-only Viewer',
    role,
  };
}

export function canPerformAction(action, user) {
  if (!user?.role) {
    return false;
  }

  return rolePolicy[user.role]?.includes(action) ?? false;
}
