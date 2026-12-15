// Start with `node server/index.ts` (Node 24 runs TypeScript by stripping the types).
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { serve } from '@hono/node-server';
import { createApp } from './app.ts';
import { backupDb, openDb } from './db.ts';
import { migrations } from './migrations.ts';
import { routes } from './routes/index.ts';

const port = Number(process.env.PORT ?? 3000);
// DATA_DIR is the container's volume (/data). Without it the data lives in memory and is lost on exit.
const dataDir = process.env.DATA_DIR;
if (!dataDir) console.warn('[server] DATA_DIR is not set: the database is in memory only');
const db = openDb(dataDir ? join(dataDir, 'arcade.db') : null, migrations);

const backupDir = dataDir ? join(dataDir, 'backups') : null;
if (backupDir) mkdirSync(backupDir, { recursive: true });
const backup = () => {
  if (!backupDir) return;
  try {
    const date = new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);
    const file = backupDb(db, backupDir, date);
    if (file) console.log(`[server] backup ${file}`);
  } catch (error) {
    console.error('[server] backup failed', error);
  }
};
backup();
const backupTimer = setInterval(backup, 3 * 3600_000);
backupTimer.unref();

const app = createApp({ staticRoot: process.env.STATIC_ROOT ?? './dist', db, routes });

const server = serve({ fetch: app.fetch, port }, (info) => {
  console.log(`[server] listening on http://localhost:${info.port}`);
});

// `docker stop` sends SIGTERM: finish the requests in flight, close the database, then exit.
for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.on(signal, () => {
    server.close(() => {
      db.close();
      process.exit(0);
    });
    setTimeout(() => process.exit(0), 5000).unref();
  });
}
