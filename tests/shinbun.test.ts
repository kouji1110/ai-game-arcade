import { Hono } from 'hono';
import { beforeAll, describe, expect, it } from 'vitest';
import { createApi } from '../server/api.ts';
import { openDb } from '../server/db.ts';
import { createRateLimiter } from '../server/guard.ts';
import { migrations } from '../server/migrations.ts';
import * as server from '../server/routes/shinbun.ts';
import { PICS } from '../src/lib/bangumi';
import { DAYS, FIRST_DAY, closesAt, dayOf, decide, newest, opensAt, parseMine, parseResults } from '../src/lib/shinbun';
import { photoOf, pictureAlt } from '../src/lib/shinbun/draw';
import { ISSUES, type Pick } from '../src/lib/shinbun/issues';
import { printPhoto } from '../src/lib/shinbun/photo/hang';
import { printPlates } from '../src/lib/shinbun/photo/print';
import { tvPhoto } from '../src/lib/shinbun/photo/scenes-tv';
import { lengthOf, setColumns, setHead, upright, wholes } from '../src/lib/shinbun/set';
import { INSIDE } from '../src/lib/shinbun/small';

/** A canvas that draws nothing, and fails on a number that is none. */
const sound = (v: unknown) => {
  if (typeof v === 'number' ? !Number.isFinite(v) : typeof v === 'string' && /NaN|undefined|Infinity/.test(v)) throw new Error(`drawn with ${v}`);
};
class Path {
  constructor(d?: unknown) { sound(d); }
}
for (const name of ['moveTo', 'lineTo', 'bezierCurveTo', 'quadraticCurveTo', 'closePath']) Object.defineProperty(Path.prototype, name, { value: (...args: unknown[]) => args.forEach(sound) });
const strokes = { n: 0 };
const blank = (width: number, height: number) => {
  const gradient = { addColorStop: (at: number, colour: string) => [at, colour].forEach(sound) };
  const c = new Proxy({}, {
    get: (_, name) => (...args: unknown[]) => {
      args.forEach(sound);
      strokes.n++;
      if (String(name).startsWith('create')) return gradient;
      return name === 'getImageData' ? { data: new Uint8ClampedArray(width * height * 4) } : undefined;
    },
    set: (_, __, v) => (sound(v), true),
  });
  return { width, height, getContext: () => c } as unknown as HTMLCanvasElement;
};
beforeAll(() => { Object.assign(globalThis, { Path2D: Path }); });

const jst = (s: string) => Date.parse(`${s}:00+09:00`);

describe('となり町日報', () => {
  it('has a whole page for every way the votes can go', () => {
    for (let bits = 0; bits < 2 ** (DAYS - 1); bits++) {
      const picks = Array.from({ length: DAYS - 1 }, (_, i): Pick => ((bits >> i) & 1 ? 'b' : 'a'));
      ISSUES.forEach((issue, i) => {
        const lead = issue.lead(picks);
        const inside = INSIDE[i + 1];
        const small = inside ? [...inside.news(picks), { head: '', body: inside.voice(picks).said }] : [];
        if (small.some(({ head, body }) => head.length > 16 || body.length > 125)) throw new Error(`第${i + 1}号の小さな記事が長い`);
        const all = [...small.flatMap((s) => [s.head, s.body]), lead.head, lead.deck, ...lead.body, issue.fix(picks), issue.sky.hut(picks)].join('\n');
        if (/undefined|\[object|\$\{/.test(all) || lead.body.length < 2 || lead.head.length > 22) throw new Error(`第${i + 1}号 ${all}`);
        if (/undefined/.test(pictureAlt(i + 1, picks))) throw new Error(`picture ${i + 1} ${picks}`);
      });
    }
    expect(ISSUES.every((issue, i) => Boolean(issue.ask) === i < DAYS - 1)).toBe(true);
    // The first issue was out before the small pieces existed, and an issue that is out never changes.
    expect(Object.keys(INSIDE).map(Number)).toEqual(Array.from({ length: DAYS - 1 }, (_, i) => i + 2));
  });

  it('has a sound photograph for every way the votes can go', () => {
    // A picture looks at one or two of the answers only: all alike, and all but one.
    const ways = (['a', 'b'] as const).flatMap((all) => [undefined, ...Array(DAYS - 1).keys()].map((other) => Array.from({ length: DAYS - 1 }, (_, i): Pick => (i === other ? (all === 'a' ? 'b' : 'a') : all))));
    for (const picks of ways)
      for (let n = 1; n <= DAYS; n++) {
        strokes.n = 0;
        printPhoto(blank(48, 32), photoOf(n, picks), 3, n % 2 > 0, blank);
        expect(strokes.n, `${n} ${picks}`).toBeGreaterThan(100);
      }
  });

  it('has a sound photograph for every programme of the day', () => {
    for (const id of PICS) {
      strokes.n = 0;
      printPhoto(blank(48, 32), tvPhoto(id), 3, false, blank);
      expect(strokes.n, id).toBeGreaterThan(60);
    }
  });

  it('comes out at midnight in Japan, and the last one by the clock that won', () => {
    const early = decide({ 8: 'a' });
    const right = decide({ 8: 'b' });
    expect(newest(jst('2026-12-22T23:59'), early)).toBe(0);
    expect(newest(jst('2026-12-23T00:00'), early)).toBe(1);
    expect(newest(jst('2026-12-31T23:57'), early)).toBe(DAYS);
    expect(newest(jst('2026-12-31T23:59'), right)).toBe(DAYS - 1);
    expect(opensAt(DAYS, right)).toBe(jst('2027-01-01T00:00'));
    expect(newest(jst('2027-03-01T00:00'), right)).toBe(DAYS);
    expect(dayOf(1)).toEqual({ month: 12, date: 23, week: '水' });
    expect(dayOf(DAYS)).toEqual({ month: 1, date: 1, week: '金' });
  });

  it('lets the tortoise choose when the votes are even', () => {
    const d = decide(parseResults({ results: { 1: 'a', 2: 'tie', x: 'b' } })!);
    expect(d[0]).toEqual({ pick: 'a', byBucho: false });
    expect(d[1]).toEqual({ pick: ISSUES[1].bucho, byBucho: true });
    expect(parseResults({})).toBeUndefined();
    expect(parseMine('{"1":"a","2":"c"}')).toEqual({ 1: 'a' });
    expect(parseMine('nope')).toEqual({});
  });
});

describe('the setting', () => {
  it('stands two digits side by side and lets the others go down one by one', () => {
    expect(upright('24日の夜11時10分、1,960個')).toEqual([{ side: '24' }, '日の夜', { side: '11' }, '時', { side: '10' }, '分、１９６０個']);
    expect(upright('柵は1.4キロ')).toEqual(['柵は１・４キロ']);
    expect(lengthOf('12月23日')).toBe(4);
  });

  it('turns a headline between its phrases, as large as the place allows, and loses no letter', () => {
    for (let bits = 0; bits < 2; bits++) {
      const picks = Array.from({ length: DAYS - 1 }, (): Pick => (bits ? 'b' : 'a'));
      for (const issue of ISSUES)
        for (const [w, h] of [[150, 232], [190, 312], [300, 540]]) {
          const { head } = issue.lead(picks);
          const { lines, size } = setHead(head, w, h);
          expect(lines.join('')).toBe(head);
          expect(size).toBeGreaterThan(w / 7);
          expect(Math.max(...lines.map(lengthOf)) * size).toBeLessThanOrEqual(h + 0.01);
          expect(lines.length * size * 1.12).toBeLessThanOrEqual(w + 0.01);
          expect(lines.filter((l) => /^[、。」ぁぃぅぇぉっゃゅょー]|^[ぁ-ゖ]、?$/.test(l))).toEqual([]);
        }
    }
  });

  it('gives the columns room for the whole text', () => {
    const body = ISSUES[0].lead([]).body;
    const { rows, deep } = setColumns(body, 11);
    expect(rows * deep * 11).toBeGreaterThan(body.reduce((n, p) => n + lengthOf(p), 0));
    expect(setColumns(body, 40, 13, 20)).toMatchObject({ rows: 1 });
  });
});

describe('the press', () => {
  const plate = (rgb: number[], night: boolean) => {
    const data = new Uint8ClampedArray(Array.from({ length: 40 * 40 }, () => [...rgb, 255]).flat());
    printPlates(data, 40, 40, { pitch: 5, night, slip: [2, -2] });
    const mean = (c: number) => data.reduce((sum, v, i) => (i % 4 === c ? sum + v : sum), 0) / 1600;
    return [mean(0), mean(1), mean(2)];
  };
  it('prints greys in one ink, darker for darker, and stays a positive at night', () => {
    for (const night of [false, true]) {
      const [dark, middle, light] = [20, 128, 235].map((v) => plate([v, v, v], night)[1]);
      expect(dark).toBeLessThan(middle - 40);
      expect(middle).toBeLessThan(light - 40);
    }
  });
  it('puts only what is yellow on the yellow plate', () => {
    const [r, , b] = plate([255, 229, 0], false);
    expect(r - b).toBeGreaterThan(150);
    const grey = plate([200, 200, 200], false);
    expect(Math.abs(grey[0] - grey[2])).toBeLessThan(3);
  });
});

describe('/api/shinbun', () => {
  const voter = (n: number) => `voter${String(n).padStart(16, '0')}`;
  const post = (body: unknown) => ({
    method: 'POST', body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', Origin: 'http://localhost', Host: 'localhost' },
  });

  it('keeps the same calendar as the page', () => {
    expect(server.FIRST_DAY).toBe(FIRST_DAY);
    expect(server.QUESTIONS).toBe(DAYS - 1);
    for (let n = 1; n < DAYS; n++) expect(server.closesAt(n)).toBe(closesAt(n));
  });

  it('takes one changeable vote a browser, only for the open question, and tells only outcomes', async () => {
    let now = jst('2026-12-23T12:00');
    const limiter = createRateLimiter({ limit: 1000, windowMs: 60_000 });
    const a = new Hono().route('/api', createApi({ db: openDb(null, migrations), limiter }, [server.shinbunRoute(() => now)]));
    const send = async (issue: number, v: number, choice: string) => (await a.request('/api/shinbun', post({ issue, voter: voter(v), choice }))).status;
    const results = async () => ((await (await a.request('/api/shinbun')).json()) as { results: unknown }).results;
    expect([await send(1, 1, 'a'), await send(1, 1, 'b'), await send(1, 2, 'b'), await send(1, 3, 'a')]).toEqual([200, 200, 200, 200]);
    expect([await send(2, 1, 'a'), await send(1, 1, 'c'), await send(10, 1, 'a')]).toEqual([409, 400, 400]);
    expect(await results()).toEqual({});
    now = jst('2026-12-24T00:00');
    expect(await send(1, 4, 'a')).toBe(409);
    expect(await results()).toEqual({ 1: 'b' });
    now = jst('2026-12-25T00:00');
    expect(await results()).toEqual({ 1: 'b', 2: 'tie' });
  });
});

describe('a number and its unit', () => {
  it('are one piece', () => {
    expect(wholes('右が210円、左が1.4キロ').filter((_, i) => i % 2)).toEqual(['210円', '1.4キロ']);
  });
});
