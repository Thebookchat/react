export class AppError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = new.target.name;
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Not found') {
    super(message, 404);
  }
}

export class ValidationError extends AppError {
  constructor(message: string) {
    super(message, 400);
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

export function describeError(error: unknown): string {
  if (error instanceof Error) {
    const description = error.stack ?? `${error.name}: ${error.message}`;
    return error.cause ? `${description}\nCaused by: ${describeError(error.cause)}` : description;
  }
  return `Non-error thrown: ${JSON.stringify(error)}`;
}
