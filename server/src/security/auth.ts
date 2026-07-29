import type { NextFunction, Request, Response } from 'express';
import { canPerformAction, isRole, type Action, type Actor, type Role } from './policy.js';

declare module 'express-serve-static-core' {
  interface Request {
    actor?: Actor;
  }
}

const TOKEN_ENV_BY_ROLE: Record<Role, string> = {
  organizer: 'ORGANIZER_API_TOKEN',
  viewer: 'VIEWER_API_TOKEN',
};

function isProduction(): boolean {
  return process.env.NODE_ENV === 'production';
}

function tokenToRole(token: string): Role | null {
  for (const [role, envName] of Object.entries(TOKEN_ENV_BY_ROLE) as Array<[Role, string]>) {
    const expected = process.env[envName];
    if (expected && expected === token) {
      return role;
    }
  }

  return null;
}

function configuredTokenCount(): number {
  return Object.values(TOKEN_ENV_BY_ROLE).filter((envName) => Boolean(process.env[envName])).length;
}

function bearerToken(req: Request): string | null {
  const header = req.header('authorization');
  if (!header) {
    return null;
  }

  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return match ? match[1] : null;
}

/**
 * Resolves the actor for a request. Tokens are the only accepted credential when
 * any *_API_TOKEN is configured, and are mandatory in production. Without tokens
 * (local demo runs) the requested role is read from the x-user-role header, which
 * is unauthenticated and therefore only ever grants the least-privileged role in
 * production-like setups.
 */
export function authenticate(req: Request, res: Response, next: NextFunction): void {
  const token = bearerToken(req);

  if (configuredTokenCount() > 0) {
    const role = token ? tokenToRole(token) : null;
    if (!role) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    req.actor = { role };
    next();
    return;
  }

  if (isProduction()) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const requestedRole = req.header('x-user-role');
  req.actor = { role: isRole(requestedRole) ? requestedRole : 'viewer' };
  next();
}

export function requirePermission(action: Action) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const actor = req.actor;

    if (!actor) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    if (!canPerformAction(action, actor)) {
      res.status(403).json({ error: 'You are not allowed to perform this action.' });
      return;
    }

    next();
  };
}
