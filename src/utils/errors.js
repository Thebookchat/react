export function toErrorMessage(error, fallback = 'Unexpected error') {
  if (error instanceof Error) {
    return error.message || fallback;
  }

  if (typeof error === 'string') {
    return error || fallback;
  }

  if (error && typeof error.message === 'string') {
    return error.message || fallback;
  }

  return fallback;
}

export function logError(context, error) {
  console.error(`[${context}] ${toErrorMessage(error)}`, error);
}
