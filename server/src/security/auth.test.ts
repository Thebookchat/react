// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { NextFunction, Request, Response } from 'express';
import { authenticate, requirePermission } from './auth.js';

function mockRequest(headers: Record<string, string> = {}): Request {
  const lower = Object.fromEntries(Object.entries(headers).map(([key, value]) => [key.toLowerCase(), value]));
  return { header: (name: string) => lower[name.toLowerCase()] } as unknown as Request;
}

function mockResponse(): Response & { statusCode?: number; body?: unknown } {
  const res = {
    statusCode: undefined as number | undefined,
    body: undefined as unknown,
    status(code: number) {
      res.statusCode = code;
      return res;
    },
    json(payload: unknown) {
      res.body = payload;
      return res;
    },
  };

  return res as unknown as Response & { statusCode?: number; body?: unknown };
}

describe('authenticate', () => {
  afterEach(() => {
    delete process.env.ORGANIZER_API_TOKEN;
    delete process.env.NODE_ENV;
  });

  it('reads the requested role from the header when no tokens are configured', () => {
    const req = mockRequest({ 'x-user-role': 'organizer' });
    const next = vi.fn() as unknown as NextFunction;

    authenticate(req, mockResponse(), next);

    expect(req.actor).toEqual({ role: 'organizer' });
    expect(next).toHaveBeenCalled();
  });

  it('falls back to the least-privileged role for unknown roles', () => {
    const req = mockRequest({ 'x-user-role': 'admin' });

    authenticate(req, mockResponse(), vi.fn() as unknown as NextFunction);

    expect(req.actor).toEqual({ role: 'viewer' });
  });

  it('rejects header-only roles once tokens are configured', () => {
    process.env.ORGANIZER_API_TOKEN = 'super-secret';
    const req = mockRequest({ 'x-user-role': 'organizer' });
    const res = mockResponse();
    const next = vi.fn() as unknown as NextFunction;

    authenticate(req, res, next);

    expect(res.statusCode).toBe(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('accepts a matching bearer token', () => {
    process.env.ORGANIZER_API_TOKEN = 'super-secret';
    const req = mockRequest({ authorization: 'Bearer super-secret' });

    authenticate(req, mockResponse(), vi.fn() as unknown as NextFunction);

    expect(req.actor).toEqual({ role: 'organizer' });
  });

  it('denies unauthenticated requests in production', () => {
    process.env.NODE_ENV = 'production';
    const res = mockResponse();

    authenticate(mockRequest({ 'x-user-role': 'organizer' }), res, vi.fn() as unknown as NextFunction);

    expect(res.statusCode).toBe(401);
  });
});

describe('requirePermission', () => {
  it('rejects actions outside the role policy', () => {
    const req = mockRequest();
    req.actor = { role: 'viewer' };
    const res = mockResponse();
    const next = vi.fn() as unknown as NextFunction;

    requirePermission('deleteEvent')(req, res, next);

    expect(res.statusCode).toBe(403);
    expect(next).not.toHaveBeenCalled();
  });

  it('allows actions granted to the role', () => {
    const req = mockRequest();
    req.actor = { role: 'organizer' };
    const next = vi.fn() as unknown as NextFunction;

    requirePermission('deleteEvent')(req, mockResponse(), next);

    expect(next).toHaveBeenCalled();
  });
});
