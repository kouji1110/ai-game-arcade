import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { drawKasa } from '../src/lib/radio/draw-kasa';
import { KASA, dateOf, herDay, herScript } from '../src/lib/radio/kasa/script';
import { CUES, lineOf, nowOf, sidesAt, sinceCue, tradeOf } from '../src/lib/radio/kasa/state';
import { SLOTS_PER_HOUR, everyLine, jst, skyAt, slotNumber, slotOf, whoSays } from '../src/lib/radio/schedule';
import { SERIAL_SLOT } from '../src/lib/radio/serial';
import { pictureOf } from '../src/lib/radio/serial-pictures';
import { SERIALS, airing, latestSerial, toldSoFar } from '../src/lib/radio/serials';
import { PIECES } from '../src/lib/radio/town';
import { nameOf } from '../src/lib/radio/who';

const at = (iso: string) => Date.parse(`${iso}+09:00`) / 1000;
const all = KASA.episodes.map((_, i) => i + 1);
const after = (n: number) => ({ n, said: KASA.told(n).length + 1, since: 9 });
const before = (n: number) => ({ n, said: 0, since: 1 });

describe('つづきの電話: which story a day belongs to', () => {
  it('tells them one after another, with a day of rest between', () => {
    expect(SERIALS.map((s) => [s.id, s.on('2027-01-02'), s.on('2027-01-04')])).toEqual([['ue', 10, 0], ['kasa', 0, 1]]);
    expect(airing('2027-01-03')).toBeUndefined();
    expect(airing('2027-01-13')).toMatchObject({ serial: { id: 'kasa' }, n: 10 });
    expect(airing('2027-01-14')).toBeUndefined();
    for (const [i, s] of SERIALS.entries()) if (i) expect(SERIALS[i - 1].on(s.from), s.title).toBe(0);
    expect(['2026-12-23', '2027-01-02', '2027-01-03', '2027-02-01'].map((d) => latestSerial(d).id)).toEqual(['ue', 'ue', 'kasa', 'kasa']);
  });

  it('is on the air at 48 past every hour of its ten days, and leaves room for a tune', () => {
    for (const n of all)
      for (const h of [0, 13, 23]) {
        const s = slotOf(slotNumber(KASA.opensAt(n)) + h * SLOTS_PER_HOUR + SERIAL_SLOT);
        expect(jst(s.start).minute).toBe(48);
        expect([s.kind, s.episode, s.serial, s.title]).toEqual(['serial', n, 'kasa', `傘を、お返しします（${n}）`]);
        // Counted by letters; the recordings are about a sixth shorter.
        expect(s.tune.len, `第${n}回`).toBeGreaterThan(15);
      }
    expect(slotOf(slotNumber(at('2027-01-03T10:48:00'))).kind).toBe('talk');
    expect(slotOf(slotNumber(at('2027-01-14T10:48:00'))).kind).toBe('talk');
  });

  it('names no episode before its day, in search or anywhere it is listed', () => {
    const names = (iso: string) => toldSoFar(at(iso)).filter((e) => e.serial.id === 'kasa').map((e) => e.name);
    expect(names('2027-01-03T23:59:59')).toEqual([]);
    expect(names('2027-01-05T00:00:00')).toEqual(['お返しします', 'きのうは、6日']);
    expect(names('2027-03-01T00:00:00')).toHaveLength(10);
  });

  it('has a cover, a page and a picture for each', async () => {
    for (const s of SERIALS) {
      expect(existsSync(`src/pages/radio/${s.page}.astro`)).toBe(true);
      expect(typeof (await pictureOf(s.id))).toBe('function');
      if (s.cover) for (const f of [`covers/${s.cover}.html`, `public/covers/${s.cover}.jpg`]) expect(existsSync(f), f).toBe(true);
    }
    expect(new Set(SERIALS.map((s) => s.key)).size).toBe(SERIALS.length);
  });
});

describe('傘を、お返しします', () => {
  it('keeps its captions short enough to read', () => {
    for (const l of all.flatMap((n) => [...KASA.script(n), ...herScript(n)])) expect(whoSays(l).text.length, l).toBeLessThanOrEqual(42);
  });

  it('closes each day in its own way', () => {
    const last = all.map((n) => KASA.script(n).at(-1));
    expect(last.slice(0, 2)).toEqual(['hall: つづきは、あしたです。', 'hall: つづきは、あしたです。']);
    expect(new Set(last.slice(2, 9))).toEqual(new Set(['hall: つづきは、あしたです。傘の方には、きのうです。']));
    expect(last[9]).toBe('hall: 「傘を、お返しします」、おしまい。');
  });

  it('finds every line at which something happens', () => {
    CUES.forEach((cues, i) => {
      for (const words of Object.values(cues)) expect(lineOf(i + 1, words), words).toBeGreaterThan(0);
    });
    expect(sinceCue({ n: 2, said: 1, since: 3 }, 'home')).toBeUndefined();
    expect(sinceCue({ n: 2, said: 2, since: 3 }, 'home')).toBe(3);
    expect(sinceCue({ n: 2, said: 5, since: 3 }, 'home')).toBe(99);
    expect(sinceCue({ n: 2, said: 5, since: 3 }, 'nothing')).toBeUndefined();
  });

  it('has the same umbrella on both sides: every day they trade looks, and the nights fit together', () => {
    for (const n of all) {
      const { desk, home } = tradeOf(n);
      expect([desk.to, desk.from], `${dateOf(n)}日`).toEqual([home.from, home.to]);
      if (n > 1) expect(desk.from).toEqual(tradeOf(n - 1).desk.to);
      // Her night before the 7th is the one after it on the desk.
      if (n > 1) expect(home.to).toEqual(tradeOf(n - 1).home.from);
      if (n === 6) continue;
      const [morning, evening] = [sidesAt(before(n)), sidesAt(after(n))];
      expect(nowOf(morning.desk)).toEqual(nowOf(evening.home));
      expect(nowOf(morning.home)).toEqual(nowOf(evening.desk));
    }
  });

  it('puts on what the lines say', () => {
    const made = all.map((n) => nowOf(sidesAt(after(n)).desk));
    expect(made.map((k) => k?.ribs)).toEqual([0, 3, 6, 8, 8, 8, 8, 8, 8, undefined]);
    expect(made.findIndex((k) => k?.cloth) + 1).toBe(5);
    expect(made.findIndex((k) => k?.handle) + 1).toBe(7);
    expect(made.findIndex((k) => k?.cord) + 1).toBe(8);
    expect(made.findIndex((k) => k?.pole === 'new') + 1).toBe(9);
    // On the 13th she has nothing until it comes, and then the finished one.
    expect(nowOf(sidesAt(before(10)).home)).toBeUndefined();
    expect(nowOf(sidesAt(after(10)).home)).toEqual({ ribs: 8, cloth: true, handle: true, cord: true, pole: 'new' });
  });

  it('gives the town its weather for those days, and hands it back', () => {
    expect(all.map((n) => skyAt(KASA.opensAt(n) + 43_200))).toEqual(['clear', 'cloud', 'snow', 'clear', 'wind', 'cloud', 'clear', 'clear', 'cloud', 'snow']);
    const hours = (from: string) => new Set(Array.from({ length: 80 }, (_, i) => skyAt(at(from) + i * 10_800)));
    expect(hours('2027-01-14T00:00:00').size).toBeGreaterThan(2);
  });

  it('can be heard the other way round, day by day, and those lines are recorded too', () => {
    const { again } = KASA;
    expect(again!.order).toEqual([10, 9, 8, 7, 6, 5, 4, 3, 2, 1]);
    expect(again!.order.map(again!.day)).toEqual(all);
    expect([herDay(10), herDay(1)]).toEqual([1, 10]);
    expect(herScript(10)[0]).toBe('hall: 1日目。1月13日。');
    expect(herScript(1).at(-1)).toBe('hall: 「傘を、お返しします」、おしまい。');
    for (const n of all) expect(herScript(n).slice(1, 1 + KASA.told(n).length)).toEqual(KASA.told(n));
    const said = new Set(everyLine().map((l) => `${l.voice}: ${l.text}`));
    for (const l of all.flatMap((n) => [...KASA.script(n), ...herScript(n)])) {
      const { voice, text } = whoSays(l);
      expect(said.has(`${voice}: ${text}`), l).toBe(true);
    }
  });

  it('tells nothing on its page, in the programme or in the letter that follows', () => {
    const page = readFileSync('src/pages/radio/kasa.astro', 'utf8') + readFileSync('src/components/SerialPage.astro', 'utf8').split('<script>')[0];
    expect(page).not.toMatch(/直し|さかさ|反対|10日目|傘の方|日目/);
    const letter = PIECES.find((p) => p.title === '傘のこと')!;
    expect(letter.since).toBe('2027-01-14');
    expect(KASA.on(letter.since!)).toBe(0);
  });

  it('names the speakers', () => {
    expect([nameOf('himari', 'serial', 'kasa'), nameOf('desk', 'serial', 'kasa'), nameOf('kohaku', 'serial', 'kasa'), nameOf('kohaku', 'serial')]).toEqual(['傘の方', '当直', '1階の人', '下の階の人']);
  });

  it('draws every line of every episode, moving and still, without leaving the numbers', () => {
    const bad: string[] = [];
    let calls = 0;
    const ctx = new Proxy({} as Record<string, unknown>, {
      get: (_, key) => (...args: unknown[]) => {
        calls++;
        if (args.some((a) => typeof a === 'number' && !Number.isFinite(a))) bad.push(String(key));
        return String(key).startsWith('create') ? { addColorStop: () => undefined } : undefined;
      },
      set: () => true,
    }) as unknown as CanvasRenderingContext2D;
    for (const n of all)
      KASA.script(n).forEach((l, said) => {
        for (const since of [0, 0.7, 2.6]) drawKasa(ctx, 390, 304, KASA.opensAt(n) + said * 5000, { n, said: said - 1, since, voice: whoSays(l).voice }, since > 2);
      });
    expect(calls).toBeGreaterThan(10_000);
    expect(bad).toEqual([]);
  });
});
