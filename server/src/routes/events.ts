import { Router } from 'express';
import { EventService } from '../services/EventService.js';
import { SqliteEventDao } from '../daos/SqliteEventDao.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { pathParam } from '../params.js';

const router = Router();
const dao = new SqliteEventDao('server/data/events.sqlite');
const service = new EventService(dao);

router.get('/health', (_req, res) => {
  res.json({ status: 'ok', message: 'Event API is running' });
});

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const events = await service.listEvents();
    res.json(events);
  })
);

router.get(
  '/:eventId',
  asyncHandler(async (req, res) => {
    const event = await service.getEventById(pathParam(req, 'eventId'));
    res.json(event);
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const event = await service.createEvent(req.body);
    res.status(201).json(event);
  })
);

router.put(
  '/:eventId',
  asyncHandler(async (req, res) => {
    const event = await service.updateEvent(pathParam(req, 'eventId'), req.body);
    res.json(event);
  })
);

router.delete(
  '/:eventId',
  asyncHandler(async (req, res) => {
    const result = await service.deleteEvent(pathParam(req, 'eventId'));
    res.status(200).json(result);
  })
);

router.post(
  '/:eventId/activities',
  asyncHandler(async (req, res) => {
    const event = await service.addActivity(pathParam(req, 'eventId'), req.body);
    res.status(201).json(event);
  })
);

router.put(
  '/:eventId/activities/:activityId',
  asyncHandler(async (req, res) => {
    const event = await service.updateActivity(pathParam(req, 'eventId'), pathParam(req, 'activityId'), req.body);
    res.json(event);
  })
);

router.delete(
  '/:eventId/activities/:activityId',
  asyncHandler(async (req, res) => {
    const event = await service.deleteActivity(pathParam(req, 'eventId'), pathParam(req, 'activityId'));
    res.status(200).json(event);
  })
);

export default router;
