import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// The owner pays for every generated picture. These checks keep the usage small
// and make sure nothing lands in public/generated/ without a record.
const DAILY_LIMIT = 2;
const MONTHLY_LIMIT = 30;
const MAX_BYTES = 400 * 1024;

interface Generation {
  date: string;
  id: string;
  file: string | null;
}

const root = process.cwd();
const dir = join(root, 'public', 'generated');
const ledger = JSON.parse(readFileSync(join(root, 'docs', 'image-ledger.json'), 'utf-8')) as {
  generations: Generation[];
};
const sheet = readFileSync(join(root, 'docs', 'image-requests.md'), 'utf-8');
// The folder appears with the first picture.
const pictures = existsSync(dir) ? readdirSync(dir) : [];

const countBy = (keys: string[]): Map<string, number> =>
  keys.reduce((map, key) => new Map(map).set(key, (map.get(key) ?? 0) + 1), new Map<string, number>());

describe('generated pictures', () => {
  it('records every generation with a date, an id and a file', () => {
    for (const g of ledger.generations) {
      expect(g.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(g.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(g.file === null || g.file === `public/generated/${g.id}.jpg`).toBe(true);
    }
  });

  it(`stays within ${DAILY_LIMIT} a day and ${MONTHLY_LIMIT} a month`, () => {
    const dates = ledger.generations.map((g) => g.date);
    for (const [date, count] of countBy(dates)) {
      expect(count, date).toBeLessThanOrEqual(DAILY_LIMIT);
    }
    for (const [month, count] of countBy(dates.map((d) => d.slice(0, 7)))) {
      expect(count, month).toBeLessThanOrEqual(MONTHLY_LIMIT);
    }
  });

  it('has no generation dated in the future', () => {
    const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Tokyo' }).format(new Date());
    for (const g of ledger.generations) {
      expect(g.date <= today, g.date).toBe(true);
    }
  });

  it('keeps only small jpg files that the ledger knows', () => {
    const known = new Set(ledger.generations.map((g) => g.file));
    for (const name of pictures) {
      expect(name).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*\.jpg$/);
      expect(known.has(`public/generated/${name}`), name).toBe(true);
      expect(statSync(join(dir, name)).size, name).toBeLessThanOrEqual(MAX_BYTES);
    }
  });

  it('has the file for every kept generation, and the order is marked done', () => {
    for (const g of ledger.generations) {
      if (g.file === null) continue;
      expect(existsSync(join(root, g.file)), g.file).toBe(true);
      const order = sheet.split(/^### /m).find((part) => part.startsWith(`${g.id}\n`));
      expect(order, g.id).toBeDefined();
      expect(order).toMatch(/^- 状態: 済み/m);
    }
  });

  it('states the same limits on the order sheet', () => {
    expect(sheet).toContain(`1日${DAILY_LIMIT}枚まで、1か月${MONTHLY_LIMIT}枚まで`);
  });
});
