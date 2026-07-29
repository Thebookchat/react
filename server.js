import express from 'express';
import cors from 'cors';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;
const DATA_FILE = path.join(__dirname, 'data', 'events.json');

app.use(cors());
app.use(express.json());

async function readEvents() {
  try {
    const raw = await fs.readFile(DATA_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (error) {
    if (error.code === 'ENOENT') {
      return [];
    }

    throw error;
  }
}

async function writeEvents(events) {
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(events, null, 2));
}

function buildEventRecord(event) {
  const now = Date.now();

  return {
    ...event,
    id: `event-${now}`,
    activities: (event.activities || []).map((activity, index) => ({
      ...activity,
      id: `activity-${now}-${index}`,
    })),
  };
}

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Event API is running' });
});

app.get('/api/events', async (req, res) => {
  try {
    const events = await readEvents();
    res.json(events);
  } catch (error) {
    console.error('Failed to read events', error);
    res.status(500).json({ error: 'Unable to load events' });
  }
});

app.post('/api/events', async (req, res) => {
  try {
    const event = req.body;

    if (!event?.title || !event?.date || !event?.location) {
      return res.status(400).json({ error: 'Title, date, and location are required' });
    }

    const events = await readEvents();
    const eventRecord = buildEventRecord(event);
    events.push(eventRecord);
    await writeEvents(events);

    res.status(201).json(eventRecord);
  } catch (error) {
    console.error('Failed to create event', error);
    res.status(500).json({ error: 'Unable to create event' });
  }
});

app.put('/api/events/:eventId', async (req, res) => {
  try {
    const { eventId } = req.params;
    const updates = req.body;
    const events = await readEvents();
    const index = events.findIndex((event) => event.id === eventId);

    if (index === -1) {
      return res.status(404).json({ error: 'Event not found' });
    }

    const updatedEvent = {
      ...events[index],
      title: updates.title ?? events[index].title,
      date: updates.date ?? events[index].date,
      location: updates.location ?? events[index].location,
    };

    events[index] = updatedEvent;
    await writeEvents(events);
    res.json(updatedEvent);
  } catch (error) {
    console.error('Failed to update event', error);
    res.status(500).json({ error: 'Unable to update event' });
  }
});

app.delete('/api/events/:eventId', async (req, res) => {
  try {
    const { eventId } = req.params;
    const events = await readEvents();
    const nextEvents = events.filter((event) => event.id !== eventId);

    if (nextEvents.length === events.length) {
      return res.status(404).json({ error: 'Event not found' });
    }

    await writeEvents(nextEvents);
    res.status(204).send();
  } catch (error) {
    console.error('Failed to delete event', error);
    res.status(500).json({ error: 'Unable to delete event' });
  }
});

app.post('/api/events/:eventId/activities', async (req, res) => {
  try {
    const { eventId } = req.params;
    const activity = req.body;
    const events = await readEvents();
    const event = events.find((item) => item.id === eventId);

    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    const newActivity = {
      ...activity,
      id: `activity-${Date.now()}`,
    };

    event.activities = [...event.activities, newActivity];
    await writeEvents(events);
    res.status(201).json(event);
  } catch (error) {
    console.error('Failed to add activity', error);
    res.status(500).json({ error: 'Unable to add activity' });
  }
});

app.put('/api/events/:eventId/activities/:activityId', async (req, res) => {
  try {
    const { eventId, activityId } = req.params;
    const updates = req.body;
    const events = await readEvents();
    const event = events.find((item) => item.id === eventId);

    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    const activity = event.activities.find((item) => item.id === activityId);

    if (!activity) {
      return res.status(404).json({ error: 'Activity not found' });
    }

    Object.assign(activity, {
      title: updates.title ?? activity.title,
      description: updates.description ?? activity.description,
    });

    await writeEvents(events);
    res.json(event);
  } catch (error) {
    console.error('Failed to update activity', error);
    res.status(500).json({ error: 'Unable to update activity' });
  }
});

app.delete('/api/events/:eventId/activities/:activityId', async (req, res) => {
  try {
    const { eventId, activityId } = req.params;
    const events = await readEvents();
    const event = events.find((item) => item.id === eventId);

    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    const beforeCount = event.activities.length;
    event.activities = event.activities.filter((item) => item.id !== activityId);

    if (event.activities.length === beforeCount) {
      return res.status(404).json({ error: 'Activity not found' });
    }

    await writeEvents(events);
    res.status(204).send();
  } catch (error) {
    console.error('Failed to delete activity', error);
    res.status(500).json({ error: 'Unable to delete activity' });
  }
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
