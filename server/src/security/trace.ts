import type { OperationResult } from '../daos/SqliteEventDao.js';

/**
 * The demo UI renders the SQL and parameters behind each request. That is debug
 * information, so it is only serialized outside production and can be disabled
 * explicitly with EXPOSE_SQL_TRACE=false.
 */
export function sqlTraceEnabled(): boolean {
  const configured = process.env.EXPOSE_SQL_TRACE;

  if (configured !== undefined) {
    return configured === 'true';
  }

  return process.env.NODE_ENV !== 'production';
}

export function presentResult<T>(result: OperationResult<T>): OperationResult<T> | { data: T } {
  if (sqlTraceEnabled()) {
    return result;
  }

  return { data: result.data };
}
