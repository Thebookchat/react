import type { Request, RequestHandler, Response } from 'express';

interface AsyncRouteOptions {
  successStatus?: number;
  errorStatus: number;
  errorMessage: string;
  exposeErrorMessage?: boolean;
}

export function asyncRoute<P>(
  handler: (req: Request<P>, res: Response) => Promise<unknown>,
  { successStatus = 200, errorStatus, errorMessage, exposeErrorMessage = true }: AsyncRouteOptions
): RequestHandler<P> {
  return async (req, res) => {
    try {
      const payload = await handler(req, res);
      res.status(successStatus).json(payload);
    } catch (error) {
      const message = exposeErrorMessage ? (error as Error).message || errorMessage : errorMessage;
      res.status(errorStatus).json({ error: message });
    }
  };
}
