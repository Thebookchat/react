import { Router, type NextFunction, type Request, type Response } from 'express';
import { EventService } from '../services/EventService.js';
import { SqliteEventDao } from '../daos/SqliteEventDao.js';
import { NotFoundError } from '../errors.js';
import { authenticate, requirePermission } from '../security/auth.js';
import { presentResult } from '../security/trace.js';
import {
  ValidationError,
  validateActivityInput,
  validateActivityUpdates,
  validateCreateEventInput,
  validateEventUpdates,
  validateId,
} from '../validation/eventValidation.js';

const router = Router();
const dao = new SqliteEventDao(process.env.EVENTS_DB_PATH || 'server/data/events.sqlite');
const service = new EventService(dao);

function handleError(error: unknown, res: Response, next: NextFunction): void {
  if (error instanceof ValidationError) {
    res.status(400).json({ error: error.message });
    return;
  }

  if (error instanceof NotFoundError) {
    res.status(404).json({ error: error.message });
    return;
  }

  next(error);
}

router.get('/health', (_req, res) => {
  res.json({ status: 'ok', message: 'Event API is running' });
});

router.use(authenticate);

router.get('/', requirePermission('loadEvents'), async (_req, res, next) => {
  try {
    res.json(await service.listEvents());
  } catch (error) {
    handleError(error, res, next);
  }
});

router.get('/:eventId', requirePermission('loadEvent'), async (req: Request, res, next) => {
  try {
    res.json(await service.getEventById(validateId(req.params.eventId, 'eventId')));
  } catch (error) {
    handleError(error, res, next);
  }
});

router.post('/', requirePermission('createEvent'), async (req, res, next) => {
  try {
    const event = await service.createEvent(validateCreateEventInput(req.body));
    res.status(201).json(presentResult(event));
  } catch (error) {
    handleError(error, res, next);
  }
});

router.put('/:eventId', requirePermission('updateEvent'), async (req, res, next) => {
  try {
    const event = await service.updateEvent(
      validateId(req.params.eventId, 'eventId'),
      validateEventUpdates(req.body)
    );
    res.json(presentResult(event));
  } catch (error) {
    handleError(error, res, next);
  }
});

router.delete('/:eventId', requirePermission('deleteEvent'), async (req, res, next) => {
  try {
    const result = await service.deleteEvent(validateId(req.params.eventId, 'eventId'));
    res.status(200).json(presentResult(result));
  } catch (error) {
    handleError(error, res, next);
  }
});

router.post('/:eventId/activities', requirePermission('addActivity'), async (req, res, next) => {
  try {
    const event = await service.addActivity(
      validateId(req.params.eventId, 'eventId'),
      validateActivityInput(req.body)
    );
    res.status(201).json(presentResult(event));
  } catch (error) {
    handleError(error, res, next);
  }
});

router.put('/:eventId/activities/:activityId', requirePermission('updateActivity'), async (req, res, next) => {
  try {
    const event = await service.updateActivity(
      validateId(req.params.eventId, 'eventId'),
      validateId(req.params.activityId, 'activityId'),
      validateActivityUpdates(req.body)
    );
    res.json(presentResult(event));
  } catch (error) {
    handleError(error, res, next);
  }
});

router.delete('/:eventId/activities/:activityId', requirePermission('deleteActivity'), async (req, res, next) => {
  try {
    const event = await service.deleteActivity(
      validateId(req.params.eventId, 'eventId'),
      validateId(req.params.activityId, 'activityId')
    );
    res.status(200).json(presentResult(event));
  } catch (error) {
    handleError(error, res, next);
  }
});

export default router;
