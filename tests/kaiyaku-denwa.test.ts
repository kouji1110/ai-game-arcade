import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import { parseResultHash } from '../src/lib/share';
import { fromFriend } from '../src/lib/quick-start';

// 「解約ボタンはどこですか」の3社目。index.html の道具のかわりに、決まった順の乱数だけを渡して読みこむ
const src = readFileSync('public/play/kaiyaku/denwa.js', 'utf8');
const html = readFileSync('public/play/kaiyaku/index.html', 'utf8');
const box = {
  deck: [] as string[],
  mulberry32: (seed: number) => () => (seed = (seed * 16807 + 11) % 2147483647) / 2147483647,
  shuffle: <T>(a: T[], r: () => number) => a.map((v) => [r(), v] as const).sort((x, y) => x[0] - y[0]).map((x) => x[1]),
};
const d = runInNewContext(`${src};({ denwaBuild, call: () => ({ deck, ...D }), dWanted, dOpen, dClock, DENWA_SCREENS, DENWA_TALK, DENWA_PATTERNS, DENWA_STAGES })`, box);

describe('あんしんパック', () => {
  it('has a screen, something to say and an explanation for every trick', () => {
    const keys = d.DENWA_PATTERNS.map((p: string[]) => p[0]);
    for (const s of [...d.DENWA_STAGES, 'd-menu', 'd-owari']) {
      expect(typeof d.DENWA_SCREENS[s]).toBe('function');
      expect(typeof d.DENWA_TALK[s]).toBe('function');
      expect(keys).toContain(s);
    }
  });

  it('can always be left: no two ways share a number', () => {
    for (let n = 1; n <= 300; n++) {
      d.denwaBuild(n);
      const c = d.call();
      expect(new Set(c.deck).size).toBe(5);
      expect(new Set(c.menu.map((m: { n: number }) => m.n)).size).toBe(5);
      expect(c.menu.some((m: { k: string }) => m.k === 'hoka')).toBe(true);
      expect(new Set(c.turn).size).toBe(3);
      expect(c.small).not.toBe(c.first);
      expect(c.mimi.words.filter((w: string[]) => w[2] === 'ok')).toHaveLength(1);
      expect([...c.keys].toSorted().join('')).toBe('0123456789');
      expect(d.dWanted()).toBe([...c.card].toReversed().join(''));
      expect(d.dOpen(`${String(c.hour).padStart(2, '0')}00`)).toBe(true);
      expect(d.dOpen('0805')).toBe(false);
    }
  });

  it('reads four figures as a time only when they are one', () => {
    expect(d.dClock('0900')).toBe('9時ちょうど');
    expect(d.dClock('2114')).toBe('21時14分');
    expect(d.dClock('2561')).toBeNull();
  });

  it('sends a friend to the same round, by a link the page lets through', () => {
    const hash = '#kaiyaku-dekiru=3n9999s5999m1220';
    expect(parseResultHash({ hash })).toBe(hash);
    expect(fromFriend(hash)).toBe(true);
    expect(html).toContain('/^#kaiyaku-dekiru=([123])n(\\d{1,4})s(\\d{1,4})m(\\d{1,4})$/');
  });
});
