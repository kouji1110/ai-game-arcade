import { existsSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

/** One step of the schema. Ids sort in the order they run (`001-…`, `002-…`). */
export interface Migration {
  readonly id: string;
  readonly sql: string;
}

/**
 * Opens the site's SQLite database and brings its schema up to date.
 * `file` null gives an in-memory database (tests, and `npm start` without DATA_DIR).
 */
export function openDb(file: string | null, migrations: readonly Migration[]): DatabaseSync {
  const db = new DatabaseSync(file ?? ':memory:');
  db.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 3000; PRAGMA foreign_keys = ON;');
  migrate(db, migrations);
  return db;
}

/** Runs each migration not yet recorded, each in its own transaction. */
export function migrate(db: DatabaseSync, migrations: readonly Migration[]): void {
  db.exec('create table if not exists schema_migrations (id text primary key, applied_at integer not null)');
  const rows = db.prepare('select id from schema_migrations').all() as { id: string }[];
  const done = new Set(rows.map((row) => row.id));
  for (const m of migrations.filter((m) => !done.has(m.id))) {
    db.exec('BEGIN');
    try {
      db.exec(m.sql);
      db.prepare('insert into schema_migrations (id, applied_at) values (?, ?)').run(m.id, Date.now());
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }
}

/** Size of the database in bytes. */
export function dbBytes(db: DatabaseSync): number {
  const { n } = db.prepare('select page_count * page_size as n from pragma_page_count(), pragma_page_size()').get() as {
    n: number;
  };
  return n;
}

/**
 * Copies the database to `dir/arcade-<date>.db` once per date and keeps the newest `keep` copies.
 * Returns the path written, or undefined when the folder is missing or today's copy exists.
 */
export function backupDb(db: DatabaseSync, dir: string, date: string, keep = 7): string | undefined {
  if (!existsSync(dir)) return undefined;
  const file = join(dir, `arcade-${date}.db`);
  if (existsSync(file)) return undefined;
  db.prepare('VACUUM INTO ?').run(file);
  const copies = readdirSync(dir)
    .filter((name) => /^arcade-\d{4}-\d{2}-\d{2}\.db$/.test(name))
    .sort();
  copies.slice(0, Math.max(0, copies.length - keep)).forEach((name) => rmSync(join(dir, name)));
  return file;
}
