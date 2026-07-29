import { Router } from 'express';
import { EventService } from '../services/EventService.js';
import { SqliteEventDao } from '../daos/SqliteEventDao.js';
import { asyncRoute } from './asyncRoute.js';

type EventParams = { eventId: string };
type ActivityParams = EventParams & { activityId: string };

const router = Router();
const dao = new SqliteEventDao('server/data/events.sqlite');
const service = new EventService(dao);

router.get('/health', (_req, res) => {
  res.json({ status: 'ok', message: 'Event API is running' });
});

router.get(
  '/',
  asyncRoute(() => service.listEvents(), {
    errorStatus: 500,
    errorMessage: 'Unable to load events',
    exposeErrorMessage: false,
  })
);

router.get(
  '/:eventId',
  asyncRoute<EventParams>((req) => service.getEventById(req.params.eventId), {
    errorStatus: 404,
    errorMessage: 'Event not found',
  })
);

router.post(
  '/',
  asyncRoute((req) => service.createEvent(req.body), {
    successStatus: 201,
    errorStatus: 400,
    errorMessage: 'Unable to create event',
  })
);

router.put(
  '/:eventId',
  asyncRoute<EventParams>((req) => service.updateEvent(req.params.eventId, req.body), {
    errorStatus: 404,
    errorMessage: 'Unable to update event',
  })
);

router.delete(
  '/:eventId',
  asyncRoute<EventParams>((req) => service.deleteEvent(req.params.eventId), {
    errorStatus: 404,
    errorMessage: 'Unable to delete event',
  })
);

router.post(
  '/:eventId/activities',
  asyncRoute<EventParams>((req) => service.addActivity(req.params.eventId, req.body), {
    successStatus: 201,
    errorStatus: 404,
    errorMessage: 'Unable to add activity',
  })
);

router.put(
  '/:eventId/activities/:activityId',
  asyncRoute<ActivityParams>((req) => service.updateActivity(req.params.eventId, req.params.activityId, req.body), {
    errorStatus: 404,
    errorMessage: 'Unable to update activity',
  })
);

router.delete(
  '/:eventId/activities/:activityId',
  asyncRoute<ActivityParams>((req) => service.deleteActivity(req.params.eventId, req.params.activityId), {
    errorStatus: 404,
    errorMessage: 'Unable to delete activity',
  })
);

export default router;
