import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  MAX_PICS, PRAISE, addDays, dateWords, fateOf, pagesOf, parseBook, parseKids, picsIn, placesOf, praiseOf, skyOf, squares, threeOf, todayOf, trim, write, type Book,
} from '../src/lib/enikki';
import { KIDS_GUIDES } from '../src/lib/kodomo';
import * as yomawari from '../public/play/yomawari/logic.js';
import * as yomawariSaid from '../public/play/yomawari/diary.js';
import * as tako from '../public/play/takoage/diary.js';
import { WORKS } from '../public/play/takoage/logic.js';
import * as poi from '../public/play/poi-ichimai/logic.js';
import * as poiSaid from '../public/play/poi-ichimai/diary.js';
import * as danchi from '../public/play/oyasumi-danchi/logic.js';
import * as danchiSaid from '../public/play/oyasumi-danchi/diary.js';
import * as ohajikiSaid from '../public/play/engawa-ohajiki/diary.js';
import * as fuku from '../public/play/fukuwarai/logic.js';
import * as fukuSaid from '../public/play/fukuwarai/diary.js';
import * as door from '../public/play/jidou-door/kids-logic.js';
import * as doorSaid from '../public/play/jidou-door/diary.js';
import * as paint from '../public/play/rakugaki-aruku/kids-logic.js';
import * as paintSaid from '../public/play/rakugaki-aruku/diary.js';
import * as sled from '../public/play/rakugaki-aruku/kids-sled.js';
import * as mochi from '../public/play/mochi-wo-kaesu/logic.js';
import * as mochiSaid from '../public/play/mochi-wo-kaesu/diary.js';

const GAMES = Object.keys(KIDS_GUIDES);
const pic = (n = 0) => `data:image/webp;base64,AAAA${'B'.repeat(n)}`;

describe('the day', () => {
  it('turns at midnight in Japan', () => {
    expect(todayOf(Date.parse('2026-12-24T14:59:59Z'))).toBe('2026-12-24');
    expect(todayOf(Date.parse('2026-12-24T15:00:00Z'))).toBe('2026-12-25');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(dateWords('2026-12-24')).toEqual({ month: '12', day: '24', week: 'もく' });
  });

  it('has three games, two of them not from yesterday, and all of them come equally often', () => {
    const count = new Map<string, number>();
    for (let i = 0; i < GAMES.length * 7; i++) {
      const day = addDays('2026-12-24', i);
      const three = threeOf(day, GAMES);
      expect(new Set(three).size).toBe(3);
      expect(three.filter((g) => threeOf(addDays(day, -1), GAMES).includes(g)).length).toBeLessThanOrEqual(1);
      for (const g of three) count.set(g, (count.get(g) ?? 0) + 1);
    }
    expect([...count.values()]).toEqual(GAMES.map(() => 21));
  });

  it('knows the weather it was given, and says fine weather when it was given none', () => {
    expect(skyOf('2026-12-25', '2026-12-24', 'csr')).toBe('snow');
    expect(skyOf('2030-01-01', '2026-12-24', 'csr')).toBe('clear');
  });

  it('has a word of the tortoise for every day, in kana, and another one tomorrow', () => {
    for (const w of PRAISE) expect(w).toMatch(/^[ぁ-んー０-９0-9、。 ]+$/);
    for (let i = 0; i < 40; i++) expect(praiseOf(addDays('2026-12-24', i))).not.toBe(praiseOf(addDays('2026-12-24', i + 1)));
  });
});

describe('the book', () => {
  const day = '2026-12-24';
  const entry = (g: string, i?: string) => ({ g, s: 'きんぎょを すくった。', i });

  it('takes three rounds a day, and another round of the same game in place of the first', () => {
    let b: Book = {};
    for (const g of ['yomawari', 'takoage']) b = write(b, day, entry(g, pic()));
    expect(fateOf(b, day, 'yomawari')).toBe('again');
    b = write(b, day, { g: 'yomawari', s: 'さいごは たぬき。', i: pic() });
    expect(b[day].p.map((e) => e.g)).toEqual(['yomawari', 'takoage']);
    expect(b[day].p[0]).toMatchObject({ s: 'さいごは たぬき。', n: 1 });
    b = write(b, day, entry('poi-ichimai', pic()));
    expect(fateOf(b, day, 'oyasumi-danchi')).toBe('full');
    expect(write(b, day, entry('oyasumi-danchi', pic()))).toBe(b);
    expect(fateOf(b, addDays(day, 1), 'oyasumi-danchi')).toBe('new');
  });

  it('lets the oldest pictures go, never the words', () => {
    let b: Book = {};
    for (let i = 0; i < 30; i++) for (const g of ['a', 'b', 'c']) b = write(b, addDays(day, i), entry(g, pic(i)));
    expect(picsIn(b)).toBe(MAX_PICS);
    expect(b[day].p).toEqual(['a', 'b', 'c'].map((g) => ({ g, s: 'きんぎょを すくった。' })));
    expect(b[addDays(day, 29)].p.every((e) => e.i)).toBe(true);
    expect(picsIn(trim(b, 5))).toBe(5);
  });

  it('comes back from the browser as it was, and nothing else gets in', () => {
    const b = write({}, day, entry('takoage', pic(8)));
    expect(parseBook(JSON.stringify(b))).toEqual(b);
    for (const bad of [null, '', '{', '[]', '{"x":1}', '{"2026-12-24":{"p":"no"}}']) expect(parseBook(bad)).toEqual({});
    expect(parseBook(JSON.stringify({ [day]: { p: [{ g: 'takoage', s: '<b>x</b>' }, { g: 'takoage', s: 'たこ。', i: 'https://example.com/x.png' }] } }))).toEqual({});
  });

  it('has a page for every day since the first, the empty ones too', () => {
    const b = write(write({}, '2026-12-24', entry('takoage')), '2026-12-27', entry('takoage'));
    expect(pagesOf(b, '2026-12-28')).toEqual(['2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27', '2026-12-28']);
    expect(pagesOf({}, '2026-12-28')).toEqual(['2026-12-28']);
  });

  it('puts a game nobody asked for into a free place', () => {
    const three = ['yomawari', 'takoage', 'poi-ichimai'];
    const at = (list: string[]) => placesOf(three, list.map((g) => entry(g))).map((p) => (p.entry ? `${p.game}!` : p.game));
    expect(at([])).toEqual(three);
    expect(at(['takoage', 'engawa-ohajiki'])).toEqual(['yomawari', 'takoage!', 'engawa-ohajiki!']);
    expect(at(['engawa-ohajiki', 'oyasumi-danchi', 'yomawari'])).toEqual(['yomawari!', 'oyasumi-danchi!', 'engawa-ohajiki!']);
  });
});

describe('the squares', () => {
  it('are filled downwards; marks share a square, and so do two figures', () => {
    expect(squares(['きんぎょを 10ぴき すくった。'], 6)).toEqual([['き', 'ん', 'ぎ', 'ょ', 'を', ' '], ['10', 'ぴ', 'き', ' ', 'す', 'く'], ['っ', 'た。']]);
    expect(squares(['ねた。', 'また。'], 2)).toEqual([['ね', 'た。'], ['ま', 'た。']]);
    expect(squares(['ああ いい'], 2)).toEqual([['あ', 'あ'], ['い', 'い']]);
  });
});

/** What a child can read, and what fits: three sentences a page, each in three columns of ten or four of eight. */
function fits(s: string, slug: string): void {
  expect(parseKids({ type: 'arcade:result', slug, kids: s }, slug), s).toBe(s);
  expect(squares([s], 10).length, s).toBeLessThanOrEqual(3);
  expect(squares([s], 8).length, s).toBeLessThanOrEqual(4);
}

describe('what the games say', () => {
  it('is taken only from the game itself, and only in kana', () => {
    const ok = { type: 'arcade:result', slug: 'takoage', kids: 'たこを あげた。' };
    expect(parseKids(ok, 'takoage')).toBe('たこを あげた。');
    for (const bad of [null, 1, { ...ok, slug: 'x' }, { ...ok, type: 'x' }, { ...ok, kids: 3 }, { ...ok, kids: '凧を あげた。' }, { ...ok, kids: 'あ'.repeat(41) }, { ...ok, kids: '<b>たこ</b>' }]) expect(parseKids(bad, 'takoage')).toBeNull();
  });

  it('夜回り: how often they struck, or how many woke at once, and who came last', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const w: any = yomawari.open(yomawari.nightOf(0), seed, { kids: true });
      const lit: number[] = [];
      while (!w.over && w.t < 200) {
        if (w.quiet > 0.6 + (seed % 4)) yomawari.clap(w);
        yomawari.step(w);
        for (const e of w.events.splice(0)) if (e.k === 'lit') lit.push(e.h.i);
      }
      expect(lit).toHaveLength(20);
      const s = yomawariSaid.said(w);
      fits(s, 'yomawari');
      expect(s).toContain(`さいごの まどは ${['ねこ', 'いぬ', 'たぬき', 'おじいさん', 'あかちゃん'][lit.at(-1)! % 5]}だった。`);
      expect(w.claps.reduce((a: number, c: any) => a + (c.lit ?? 0), 0)).toBe(20);
      const best = Math.max(...w.claps.map((c: any) => c.lit ?? 0));
      expect(s).toContain(best > 7 ? `${best}けん` : `${w.claps.length}かい`);
    }
  });

  it('凧あげ: every picture has its sentence, and each day begins with the next one', () => {
    for (const w of WORKS as any[]) fits(tako.said(w.id), 'takoage');
    expect(new Set((WORKS as any[]).map((w) => tako.said(w.id))).size).toBe(WORKS.length);
    const at = (d: string) => tako.firstOf(Date.parse(`${d}T09:00:00+09:00`), WORKS.length);
    expect(new Set(['2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27', '2026-12-28'].map(at)).size).toBe(5);
    expect(tako.firstOf(Date.parse('2026-12-24T23:59:00+09:00'), 5)).toBe(at('2026-12-24'));
  });

  it('ポイ一枚: how many fish, counted as one counts them, and something seen among them', () => {
    expect([1, 2, 3, 4, 6, 8, 10].map(poiSaid.hiki)).toEqual(['1ぴき', '2ひき', '3びき', '4ひき', '6ぴき', '8ぴき', '10ぴき']);
    for (let seed = 1; seed <= 12; seed++) {
      const g: any = poi.open(seed, { w: 390, h: 700, kids: true });
      const r = poi.rng(seed * 31);
      while (!g.over && g.t < 200) {
        if (g.poi.busy <= 0) {
          Object.assign(g.poi, { tx: 80 + r() * 230, ty: 120 + r() * 460 });
          if (r() < 0.02) poi.scoop(g);
        }
        poi.step(g, 1 / 60);
        g.events.length = 0;
      }
      const s = poiSaid.said(g);
      fits(s, 'poi-ichimai');
      expect(s).toContain(`きんぎょを ${poiSaid.hiki(g.got.length)} すくった。`);
      const best = Math.max(...g.scoops.map((q: any) => q.n));
      if (s.includes('いっぺんに')) expect(s).toContain(poiSaid.hiki(best));
      if (s.includes('でめきん')) expect(g.got.some((q: any) => q.kind === 'demekin')).toBe(true);
    }
  });

  it('おやすみ団地: how many yawns, and who was the last to sleep', () => {
    const WHO: Record<string, string> = { neko: 'ねこ', kodomo: 'こども', jii: 'おじいさん', baa: 'おばあさん', juken: 'おにいさん', haha: 'おかあさん' };
    for (let seed = 1; seed <= 12; seed++) {
      const g: any = danchi.open({ cols: 3, rows: 4, cast: { neko: 3, kodomo: 3 }, seed, tight: 1 } as any, { kids: true });
      for (let i = 0; !g.over && i < 20000; i++) {
        if (i % 90 === 0) danchi.press(g, (i / 90) % 12);
        danchi.step(g);
        g.events.length = 0;
      }
      const s = danchiSaid.said(g);
      fits(s, 'oyasumi-danchi');
      expect(s).toContain(`さいごは ${WHO[g.rooms[g.order.at(-1).i].who]}。`);
      expect(s).toContain(g.yawns.length === 1 ? '１かい' : `${g.yawns.length}かい`);
    }
  });

  it('縁側おはじき: how many, and what is left on the boards', () => {
    for (const left of [[], [0], [1], [2], [3], [4], [5]]) for (const best of [1, 3]) fits(ohajikiSaid.said({ got: Array(12 - left.length).fill(1), left, best }), 'engawa-ohajiki');
    expect(ohajikiSaid.said({ got: Array(11).fill(1), left: [1], best: 2 })).toContain('さいごに あかが のこった。');
    expect(ohajikiSaid.said({ got: Array(12).fill(1), left: [], best: 2 })).toContain('からっぽ');
  });

  it('福笑い: what is really wrong with the face, and only a true copy is called one', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 120; seed++) {
      const g: any = fuku.begin(fuku.kidsRound(seed) as any, seed);
      const r = fuku.dice(seed * 7);
      while (!g.over && g.t < 300) {
        fuku.say(g, ['up', 'left', 'right', 'down', 'up', 'up', 'soko'][Math.floor(r() * 7)]);
        for (let i = 0; i < 40; i++) fuku.tick(g, 1 / 60);
      }
      expect(g.over).toBe(true);
      const s = fukuSaid.said({ face: g.face, put: g.put, far: fuku.worst(g.face, g.put)?.id });
      fits(s, 'fukuwarai');
      seen.add(s.split('。')[1].trim());
      if (s.includes('おでこに くち')) expect(g.put.mo.y).toBeLessThan(Math.min(g.put.el.y, g.put.er.y));
    }
    expect(seen.size).toBeGreaterThan(5);
    for (const [face, f] of Object.entries(fuku.FACES as Record<string, any>)) {
      const put = Object.fromEntries(Object.entries(f.at as Record<string, number[]>).map(([k, [x, y]]) => [k, { x, y }]));
      const s = fukuSaid.said({ face, put, far: fuku.worst(face, put as any)?.id } as any);
      fits(s, 'fukuwarai');
      expect(s).toContain('おてほんと そっくり。');
    }
  });

  it('もちつき: nobody is ever hit, every way of folding ends, and looking makes it longer', () => {
    const play = (seed: number, look: boolean) => {
      const g: any = mochi.open(mochi.KIDS as any, seed);
      for (let i = 0; !g.over && i < 6000; i++) {
        if (i % 45 === 0 && g.next === Infinity) {
          const [x, y] = look ? mochi.grainy(g) : [0, -1];
          mochi.touch(g, -x * 0.95, -y * 0.95);
          mochi.drag(g, x * 0.05, y * 0.05);
          mochi.release(g);
        }
        mochi.tick(g, 1 / 60);
        g.calls.length = 0;
      }
      expect(g.over && g.ouch === 0).toBe(true);
      fits(mochiSaid.said({ cm: mochi.cm(g), folds: g.folds }), 'mochi-wo-kaesu');
      return mochi.cm(g);
    };
    for (let seed = 1; seed <= 3; seed++) expect(play(seed, true)).toBeGreaterThan(play(seed, false) + 30);
  });

  it('だれの かげ？: all seven come in however the finger holds, and only a door that lets go too early pinches', () => {
    const lines = new Set<string>();
    for (let seed = 1; seed <= 40; seed++) {
      expect(new Set(door.lineUp(seed)).size).toBe(door.ROUND);
      for (const kind of ['calm', 'short', 'always'] as const) {
        const w: any = door.open(seed);
        const r = door.dice(seed * 3);
        let shut = 0;
        while (!w.over && w.t < 60) {
          if (kind === 'calm') w.down = w.ph === 'wait' || w.ph === 'pass';
          else if (kind === 'always') w.down = !(w.lock && w.ph === 'wait'); // let go only when asked to
          else if ((shut -= 1 / 60) < 0) [w.down, shut] = [!w.down, (w.down ? 0.2 : 0.7) + r()];
          door.step(w, 1 / 60);
          w.events.length = 0;
        }
        expect(w.over, `${seed} ${kind} ${w.order[w.i]}`).toBe(true);
        expect(w.seen).toEqual(w.order);
        if (kind !== 'short') expect(w.pinched).toEqual({});
        const s = doorSaid.said({ order: w.order, pinched: w.pinched, seed } as any)!;
        fits(s, 'jidou-door');
        lines.add(s);
      }
    }
    expect(lines.size).toBeGreaterThan(12);
    // A finger that never lets go: the door shuts by itself, so that the next shadow can be seen, and waits.
    const w: any = door.open(1);
    for (let i = 0; i < 1500; i++) {
      w.down ||= w.ph === 'wait';
      door.step(w, 1 / 60);
    }
    expect([w.i, w.ph, w.door]).toEqual([1, 'wait', 0]);
  });

  it('えが あるくよ: whatever a child draws gets up, and the diary tells how far it came', () => {
    const ring = (x: number, y: number, r: number, c = 1) => ({ c, pts: Array.from({ length: 30 }, (_, i) => [x + r * Math.cos((i / 29) * 6.283), y + r * Math.sin((i / 29) * 6.283)]) });
    const line = (...pts: number[][]) => ({ c: 0, pts });
    const DRAWINGS: Record<string, any[]> = {
      circle: [ring(180, 150, 60)],
      tiny: [ring(60, 40, 12)],
      dots: [line([100, 100], [109, 100]), line([200, 180], [209, 180])],
      snake: [line([60, 200], [110, 170], [160, 200], [210, 170], [260, 200])],
      person: [ring(180, 60, 30), line([180, 90], [180, 170]), line([180, 170], [150, 240]), line([180, 170], [210, 240])],
      scribble: Array.from({ length: 55 }, (_, i) => line([80 + ((i * 37) % 200), 60 + ((i * 53) % 160)], [90 + ((i * 71) % 200), 70 + ((i * 29) % 160)], [100 + ((i * 17) % 200), 90 + ((i * 91) % 160)])),
    };
    const grown: Record<string, number> = {};
    for (const [name, strokes] of Object.entries(DRAWINGS)) {
      const k: any = paint.born(strokes);
      grown[name] = k?.grown.length;
      expect(k?.rig.hinges.length, name).toBeGreaterThan(0);
      expect(k.flat, name).toHaveLength(k.strokes.length);
      expect(k.rig.ink, name).toHaveLength(k.strokes.length);
    }
    expect(grown).toMatchObject({ circle: 2, tiny: 2, snake: 0, person: 0 });
    // It really learns: after a few rounds a face with two new legs comes farther than at first.
    const far = [...paint.school((paint.born(DRAWINGS.circle) as any).strokes, 7, 8)].filter(Boolean) as any[];
    expect(far.at(-1).m).toBeGreaterThan(far[0].m + 1);
    // Whoever cheers and whoever only watches both come to the end; cheering is what makes it practise a lot.
    for (const [taps, round] of [[0, 11], [7, 30]]) {
      const w = paint.open();
      while (!w.over) {
        for (let i = 0; i < taps; i++) paint.cheer(w);
        paint.endRun(w, 1);
      }
      expect(paint.roundOf(w, 30)).toBe(round);
    }
    for (const m of [-2, 0.5, 1.5, 3, 5.5, 8, 14]) for (const g of [true, false]) fits(paintSaid.said({ m, grown: g }), 'rakugaki-aruku');
    // The snowy mountain: the same road, and however short the walk, the lift fetches the drawing, so it always sleds.
    expect(paint.SNOW.map((q) => q.m)).toEqual(paint.MARKS.map((q) => q.m));
    for (const m of [-2, 0.5, 3, 14]) for (const jumps of [0, 3]) {
      const s = paintSaid.said({ m, grown: true, to: 'yuki', jumps } as any);
      fits(s, 'rakugaki-aruku');
      expect(s).toContain('そり');
    }
    for (const name of ['circle', 'snake', 'person']) {
      const kid = { k: paint.born(DRAWINGS[name]), sim: {} };
      const quiet = new Proxy({}, { get: () => () => {} });
      const run: any = sled.openSled({ kid, friends: [kid, kid, kid], actor: () => {}, sfx: quiet, say: () => {} } as any);
      for (let i = 0; !run.done && i < 2000; i++) {
        if (i % 20 === 0) sled.hop(run); // a finger that never stops
        sled.stepSled(run, 1 / 60);
        expect(run.h).toBeGreaterThanOrEqual(0);
      }
      expect(run.done && run.jumps > 0 && run.t < sled.END + 0.1, name).toBe(true);
    }
  });

  it('is sent by every game of the page, with a picture', () => {
    for (const slug of GAMES) {
      const js = readFileSync(`public/play/${slug}/${['jidou-door', 'rakugaki-aruku'].includes(slug) ? 'kids' : 'game'}.js`, 'utf8');
      expect(js, slug).toMatch(/postMessage\(\{ type: 'arcade:result', slug: SLUG, text: kids, kids, image \}/);
      expect(existsSync(`public/kodomo/${slug}.jpg`), slug).toBe(true);
    }
  });
});
