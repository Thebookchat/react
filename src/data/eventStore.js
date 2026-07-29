const STORAGE_KEY = 'nested-events-demo';

export async function loadEvents() {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return [];
  }

  try {
    return JSON.parse(raw);
  } catch (error) {
    console.error('Failed to parse events from storage', error);
    return [];
  }
}

export async function saveEvents(events) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
}
