import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { compress } from 'hono/compress';
import { createApi, type ApiRoute } from './api.ts';
import { createRateLimiter, type RateLimiter } from './guard.ts';

export interface AppOptions {
  /** The built site (`dist/`). */
  readonly staticRoot: string;
  /** The site's database. Without it there is no /api. */
  readonly db?: DatabaseSync;
  readonly routes?: readonly ApiRoute[];
  readonly limiter?: RateLimiter;
}

/** Hashed file names under /_astro/ never change, so they may be kept for a year. */
export function cacheControl(path: string, contentType: string | null): string {
  if (path.startsWith('/_astro/')) return 'public, max-age=31536000, immutable';
  // Pages change every few hours (the site is updated every three hours).
  if (contentType?.startsWith('text/html')) return 'no-cache';
  return 'public, max-age=300';
}

/**
 * `/games/x` → `/games/x/` when `/games/x/index.html` exists.
 * The site uses trailing slashes everywhere; links typed by hand often lack one.
 */
export function slashRedirect(root: string, path: string): string | undefined {
  if (path.endsWith('/')) return undefined;
  const last = path.slice(path.lastIndexOf('/') + 1);
  if (last.includes('.')) return undefined;
  if (path.split('/').some((part) => part === '..' || part.startsWith('.'))) return undefined;
  const index = join(root, path, 'index.html');
  try {
    return statSync(index).isFile() ? `${path}/` : undefined;
  } catch {
    return undefined;
  }
}

/** Dotfiles, `..` and undecodable paths are never served. */
export function hiddenPath(path: string): boolean {
  let decoded: string;
  try {
    decoded = decodeURIComponent(path);
  } catch {
    return true;
  }
  return decoded.includes('\0') || decoded.split(/[/\\]/).some((part) => part.startsWith('.'));
}

export function createApp(options: AppOptions): Hono {
  const { staticRoot, db } = options;
  const app = new Hono();

  app.get('/healthz', (c) => {
    db?.prepare('select 1').get();
    return c.text('ok');
  });

  app.use('*', async (c, next) => {
    await next();
    c.res.headers.set('X-Content-Type-Options', 'nosniff');
    c.res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    if (c.res.status === 200 && !c.res.headers.has('Cache-Control')) {
      c.res.headers.set('Cache-Control', cacheControl(c.req.path, c.res.headers.get('Content-Type')));
    }
  });

  if (db) {
    const limiter = options.limiter ?? createRateLimiter({ limit: 30, windowMs: 60_000 });
    app.route('/api', createApi({ db, limiter }, options.routes ?? []));
  }

  // Pages and files are read-only: nothing but GET and HEAD reaches them.
  app.use('*', async (c, next) => {
    if (c.req.method !== 'GET' && c.req.method !== 'HEAD') {
      return c.text('Method Not Allowed', 405, { Allow: 'GET, HEAD' });
    }
    if (hiddenPath(c.req.path)) return c.notFound();
    await next();
  });

  app.use('*', compress());

  app.use('*', async (c, next) => {
    const to = slashRedirect(staticRoot, c.req.path);
    if (to) {
      const query = new URL(c.req.url).search;
      return c.redirect(`${to}${query}`, 301);
    }
    await next();
  });

  app.use('*', serveStatic({ root: staticRoot }));

  const notFoundFile = join(staticRoot, '404.html');
  const notFoundHtml = existsSync(notFoundFile) ? readFileSync(notFoundFile, 'utf8') : null;
  app.notFound((c) => (notFoundHtml ? c.html(notFoundHtml, 404) : c.text('Not Found', 404)));

  return app;
}
