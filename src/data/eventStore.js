const STORAGE_KEY = 'nested-events-demo';

export async function loadEvents() {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return [];
  }

  try {
    return JSON.parse(raw);
  } catch (error) {
    throw new Error(`Stored events under "${STORAGE_KEY}" are corrupted`, { cause: error });
  }
}

export async function saveEvents(events) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
  } catch (error) {
    throw new Error(`Unable to persist events under "${STORAGE_KEY}"`, { cause: error });
  }
}
