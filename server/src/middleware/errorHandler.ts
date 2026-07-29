import type { ErrorRequestHandler, NextFunction, Request, RequestHandler, Response } from 'express';
import { describeError, isAppError } from '../errors.js';

export function asyncHandler(
  handler: (req: Request, res: Response, next: NextFunction) => Promise<unknown>
): RequestHandler {
  return (req, res, next) => {
    handler(req, res, next).catch(next);
  };
}

export const notFoundHandler: RequestHandler = (req, res) => {
  res.status(404).json({ error: `Unknown endpoint: ${req.method} ${req.originalUrl}` });
};

function isBodyParserError(error: unknown): error is Error & { type: string } {
  return error instanceof Error && (error as { type?: unknown }).type === 'entity.parse.failed';
}

export const errorHandler: ErrorRequestHandler = (error, req, res, next) => {
  if (res.headersSent) {
    console.error(`Error after response was sent for ${req.method} ${req.originalUrl}:`, describeError(error));
    next(error);
    return;
  }

  if (isAppError(error)) {
    res.status(error.status).json({ error: error.message });
    return;
  }

  if (isBodyParserError(error)) {
    res.status(400).json({ error: `Invalid request body: ${error.message}` });
    return;
  }

  console.error(`Unhandled error for ${req.method} ${req.originalUrl}:`, describeError(error));
  res.status(500).json({ error: 'Internal server error' });
};
