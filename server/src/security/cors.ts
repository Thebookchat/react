import type { CorsOptions } from 'cors';

const DEFAULT_ORIGINS = ['http://localhost:3000', 'http://127.0.0.1:3000'];

export function allowedOrigins(): string[] {
  const configured = process.env.CORS_ALLOWED_ORIGINS;

  if (!configured) {
    return DEFAULT_ORIGINS;
  }

  return configured
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

export function corsOptions(): CorsOptions {
  const origins = allowedOrigins();

  return {
    origin(origin, callback) {
      // Same-origin and non-browser requests send no Origin header.
      // Disallowed origins get no CORS headers, so the browser blocks the response.
      callback(null, !origin || origins.includes(origin));
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-User-Role'],
    maxAge: 600,
  };
}
