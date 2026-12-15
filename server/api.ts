import type { DatabaseSync } from 'node:sqlite';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { dbBytes } from './db.ts';
import { clientKey, sameOrigin, type RateLimiter } from './guard.ts';

export interface ApiContext {
  readonly db: DatabaseSync;
  readonly limiter: RateLimiter;
  /** Writes stop (507) once the database is this big. */
  readonly maxBytes?: number;
}

/** A feature's endpoints. Add one in server/routes/ and list it in server/routes/index.ts. */
export type ApiRoute = (api: Hono, ctx: ApiContext) => void;

export const MAX_BODY_BYTES = 8 * 1024;
export const MAX_DB_BYTES = 512 * 1024 * 1024;

/** `/api/*`: JSON endpoints. Every write is same-origin, rate limited, small and size-capped. */
export function createApi(ctx: ApiContext, routes: readonly ApiRoute[]): Hono {
  const api = new Hono();
  const maxBytes = ctx.maxBytes ?? MAX_DB_BYTES;

  api.use('*', async (c, next) => {
    c.header('Cache-Control', 'no-store');
    const method = c.req.method;
    if (method !== 'GET' && method !== 'HEAD') {
      if (!sameOrigin(c.req.header('Origin'), c.req.header('Host'))) return c.json({ error: 'forbidden' }, 403);
      if (!ctx.limiter.take(clientKey(c.req.header('X-Real-IP')))) return c.json({ error: 'too many requests' }, 429);
      if (dbBytes(ctx.db) >= maxBytes) return c.json({ error: 'storage full' }, 507);
    }
    await next();
  });
  api.use('*', bodyLimit({ maxSize: MAX_BODY_BYTES, onError: (c) => c.json({ error: 'too large' }, 413) }));

  routes.forEach((route) => route(api, ctx));
  api.all('*', (c) => c.json({ error: 'not found' }, 404));
  return api;
}
