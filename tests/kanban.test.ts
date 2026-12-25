import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SIGNS } from '../src/lib/kanban';
import { PHOTOS } from '../src/lib/kanban-photo';

/** What burns at night, read off the drawing: `[…]` goes out. */
const drawn = (id: string) => {
  const src = readFileSync('signs/signs.js', 'utf8');
  const from = src.indexOf(`\n  ${id}: () =>`);
  return src.slice(from, src.indexOf('\n  /* ----', from + 5));
};

describe('the signs of the town', () => {
  it('leave at night only letters that were there by day, in the same order', () => {
    for (const { id, day, night } of SIGNS) {
      let at = -1;
      for (const c of night) expect((at = day.indexOf(c, at + 1)), `${id}: ${c}`).toBeGreaterThanOrEqual(0);
    }
  });
  it('say what the drawing shows', () => {
    // The letters of a sign that stands in one piece in signs.js.
    for (const [id, text] of [['karaoke', 'カ[ラ]オ[ケ]'], ['yakiniku', '[焼]肉まん[ぷく]'], ['osoba', 'お[そ]ば[屋]さん'], ['juku', 'ねむ[らな]い塾'], ['gasorin', '[ガソ]リ[ン]ス[タンド]'], ['anshin', '[安]心ホ[ールディン]グス'], ['yakata', '[うら]ない[の]館'], ['kuma', 'ク[リス]マ[ス大売り]出[し]中']] as const) {
      const sign = SIGNS.find((s) => s.id === id)!;
      expect(drawn(id), id).toContain(text);
      expect(text.replace(/[[\]]/g, ''), id).toBe(sign.day);
      expect(text.replace(/\[[^\]]*\]/g, ''), id).toBe(sign.night);
    }
  });
  it('are short, and printed three times', () => {
    for (const s of [...SIGNS.map((x) => x.id), 'title', 'title-phone']) for (const mode of ['day', 'lit', 'night']) expect(existsSync(`public/kanban/${s}-${mode}.jpg`), `${s}-${mode}`).toBe(true);
    for (const s of SIGNS) expect(s.say.length, s.id).toBeLessThanOrEqual(44);
  });
  it('fill the wall without a hole, with two columns and with four', () => {
    for (const cols of [2, 4]) {
      const taken = new Set<string>();
      let rows = 0;
      for (const { w, h } of SIGNS) {
        place: for (let y = 0; ; y++) for (let x = 0; x + w <= cols; x++) {
          const cells = Array.from({ length: w * h }, (_, i) => `${x + (i % w)},${y + Math.floor(i / w)}`);
          if (cells.some((c) => taken.has(c))) continue;
          cells.forEach((c) => taken.add(c));
          rows = Math.max(rows, y + h);
          break place;
        }
      }
      expect(taken.size, `${cols} columns`).toBe(rows * cols);
    }
  });
});

describe('the photographed signs', () => {
  it('are there from afar and from near, and hang in rows of one tall and one wide', () => {
    for (const { id, say } of PHOTOS) {
      for (const f of [id, `${id}-near`]) expect(existsSync(`public/kanban/photo/${f}.jpg`), f).toBe(true);
      expect(say.length, id).toBeLessThanOrEqual(30);
    }
    for (let i = 0; i < PHOTOS.length; i += 2) expect(PHOTOS[i].tall, PHOTOS[i].id).not.toBe(PHOTOS[i + 1]?.tall);
  });
});
