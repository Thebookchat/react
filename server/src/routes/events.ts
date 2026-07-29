import { Router } from 'express';
import { EventService } from '../services/EventService.js';
import { SqliteEventDao } from '../daos/SqliteEventDao.js';

const router = Router();
const dao = new SqliteEventDao('server/data/events.sqlite');
const service = new EventService(dao);

router.get('/health', (_req, res) => {
  res.json({ status: 'ok', message: 'Event API is running' });
});

router.get('/', async (_req, res) => {
  try {
    const events = await service.listEvents();
    res.json(events);
  } catch (error) {
    res.status(500).json({ error: 'Unable to load events' });
  }
});

router.get('/:eventId', async (req, res) => {
  try {
    const event = await service.getEventById(req.params.eventId);
    res.json(event);
  } catch (error) {
    res.status(404).json({ error: (error as Error).message || 'Event not found' });
  }
});

router.post('/', async (req, res) => {
  try {
    const event = await service.createEvent(req.body);
    res.status(201).json(event);
  } catch (error) {
    res.status(400).json({ error: (error as Error).message || 'Unable to create event' });
  }
});

router.put('/:eventId', async (req, res) => {
  try {
    const event = await service.updateEvent(req.params.eventId, req.body);
    res.json(event);
  } catch (error) {
    res.status(404).json({ error: (error as Error).message || 'Unable to update event' });
  }
});

router.delete('/:eventId', async (req, res) => {
  try {
    const result = await service.deleteEvent(req.params.eventId);
    res.status(200).json(result);
  } catch (error) {
    res.status(404).json({ error: (error as Error).message || 'Unable to delete event' });
  }
});

router.post('/:eventId/activities', async (req, res) => {
  try {
    const event = await service.addActivity(req.params.eventId, req.body);
    res.status(201).json(event);
  } catch (error) {
    res.status(404).json({ error: (error as Error).message || 'Unable to add activity' });
  }
});

router.put('/:eventId/activities/:activityId', async (req, res) => {
  try {
    const event = await service.updateActivity(req.params.eventId, req.params.activityId, req.body);
    res.json(event);
  } catch (error) {
    res.status(404).json({ error: (error as Error).message || 'Unable to update activity' });
  }
});

router.delete('/:eventId/activities/:activityId', async (req, res) => {
  try {
    const event = await service.deleteActivity(req.params.eventId, req.params.activityId);
    res.status(200).json(event);
  } catch (error) {
    res.status(404).json({ error: (error as Error).message || 'Unable to delete activity' });
  }
});

export default router;
