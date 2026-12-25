import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { describe, expect, it } from 'vitest';

const DIR = 'public/play/jidou-door/';
const FILES = ['front.js', 'above.js', 'places.js', 'anoyo.js', 'first.js', 'game.js'];

/** 画面のないところで、ゲームをそのまま動かす。絵と音は、何もしない代わりのものが受ける */
function boot(saved: Record<string, unknown> = {}, seed = 1) {
  const nothing: unknown = new Proxy(function () {}, {
    get: (_t, key) => (key === Symbol.toPrimitive ? () => 0 : key === Symbol.iterator ? () => [][Symbol.iterator]() : nothing),
    set: () => true,
    apply: () => nothing,
  });
  const store = new Map(Object.entries(saved).map(([k, v]) => [`jidou-door:${k}`, JSON.stringify(v)]));
  const random = Object.create(Math);
  let s = seed;
  random.random = () => ((s = (s * 48271) % 2147483647) - 1) / 2147483646;
  const waiting: (() => void)[] = [];
  const box: Record<string, unknown> = {
    document: nothing, performance: { now: () => 0 }, location: { origin: '' }, Math: random, console,
    matchMedia: () => ({ matches: true }), requestAnimationFrame: () => 0, setTimeout: (fn: () => void) => waiting.push(fn),
    localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) },
    addEventListener: () => {}, innerWidth: 390, innerHeight: 844, devicePixelRatio: 1,
  };
  box.window = box;
  box.parent = box;
  createContext(box);
  runInContext(FILES.map((f) => readFileSync(DIR + f, 'utf8')).join('\n;\n') + '\n;soundOn = false;', box);
  return { run: (code: string) => runInContext(code, box), store, waiting };
}

/** 1日働く。reach: 開けはじめる近さ、slip: 相手を見まちがえる割合 */
const WORK = `(place_, how, reach, slip) => {
  place = PLACES.find((p) => p.id === place_);
  startGame();
  let steps = 0;
  const seen = new Map();
  while (state === 'playing' && steps++ < 30 * 200) {
    const wants = entities.some((e) => {
      if (!e.willCross || e.crossed) return false;
      const key = e.line ? e.kind + 'line' : e.kind;
      if (!seen.has(e) || seen.get(e).key !== key) seen.set(e, { key, right: Math.random() >= slip, at: t });
      const s = seen.get(e);
      if (Math.hypot(e.x - DOOR_X, e.y - DOOR_Y) > reach || t - s.at < 0.3) return false;
      return how === 'anyone' || isEarly(e) !== (s.right || e.bumped); // しめ出したら、さすがに気づいて開ける
    });
    holding = how === 'open' ? true : how === 'shut' ? false : wants;
    update(1 / 30);
    pigeonWantsOut();
  }
  return { state, ended, score, bumps, early: pigeonsIn, sent: anoyo && anoyo.sent, met: hasMet(), word: managerWord(), said: speaker(), t };
}`;
type Day = { state: string; ended: string; score: number; bumps: number; early: number; sent: number; met: boolean; word: string; said: string; t: number };
const days = (n: number, how: string, reach = 62, slip = 0, where = 'anoyo') =>
  Array.from({ length: n }, (_, i) => boot({}, i * 977 + 5).run(`(${WORK})('${where}', '${how}', ${reach}, ${slip})`) as Day);

describe('わたしは自動ドア: 勤務先', () => {
  it('keeps the old workplaces in their order and adds the new one at the end', () => {
    expect([...(boot().run('PLACES.map((p) => p.id)') as string[])]).toEqual(['mart', 'vet', 'obake', 'suizoku', 'anoyo']);
  });

  it('has everything each workplace needs', () => {
    const lost = boot().run(`PLACES.flatMap((p) => [
      ...p.rules.map((r) => r.who).concat(p.guests, p.intruder).filter((k) => !FRONT[k] || !TALLNESS[k]).map((k) => p.id + ': ' + k),
      ...(p.id === 'mart' || (INSIDE[p.id] && MIXES[p.id]) ? [] : [p.id]),
      ...Object.values(p.hints || {}).filter((h) => h.length > 24),
    ])`) as string[];
    expect([...lost]).toEqual([]);
  });

  it('opens the fifth workplace for people who had finished the first four, with their records kept', () => {
    const career = Object.fromEntries(['mart', 'vet', 'obake', 'suizoku'].map((id, i) => [id, { best: 100 + i, word: 'あ' }]));
    const g = boot({ career, place: 'suizoku' });
    expect(g.run('place.id + isOpen(PLACES[4]) + bestHere() + careerLabel()')).toBe('suizokutrue103勤務先4か所・合計406点');
    // とちゅうで止められた日には、辞令はこない（2026-12-26 のレビュー）
    g.run(`(${WORK})('suizoku', 'shut', 0, 0)`);
    expect(g.waiting).toHaveLength(0);
    // もう一度、水族館で終わりまで働くと、くる。2度は、こない
    g.run("state = 'playing'; place = PLACES[3]; endGame('morning')");
    expect(g.waiting).toHaveLength(1);
    g.run('openOrder(PLACES[4])');
    g.run("state = 'playing'; endGame('morning')");
    expect(g.waiting).toHaveLength(1);
    expect(JSON.parse(g.store.get('jidou-door:career')!).mart).toEqual(career.mart);
  });
});

describe('わたしは自動ドア: あの世・東口', { timeout: 40000 }, () => {
  it('lets a careful door reach the last day, where the two meet and thank it for staying shut', () => {
    const all = days(24, 'look');
    const met = all.filter((d) => d.met);
    expect(met.length).toBeGreaterThanOrEqual(22);
    for (const d of met) {
      expect(d.ended).toBe('morning');
      expect(d.t).toBeLessThan(100);
      if (d.early === 0) expect([d.said, d.word]).toEqual(['ベンチの人', '2回も閉めてくれて、ありがとう']);
    }
    expect(Math.min(...met.map((d) => d.sent))).toBeGreaterThanOrEqual(4);
  });

  it('can be lost: by never opening, by always opening, and often by mixing people up', () => {
    expect(days(8, 'shut').every((d) => d.ended === 'bumps' && !d.met)).toBe(true);
    expect(days(8, 'open').every((d) => d.ended === 'cold')).toBe(true);
    // だれにでも開けると、早い人まで入れてしまう。最後まで行けても、点は低い
    const anyone = days(12, 'anyone');
    expect(anyone.filter((d) => d.met).length).toBeLessThan(5);
    const sloppy = days(24, 'look', 62, 0.25);
    const won = sloppy.filter((d) => d.met).length;
    expect(won).toBeGreaterThan(2);
    expect(won).toBeLessThan(20);
    const mean = (l: Day[]) => l.reduce((n, d) => n + d.score, 0) / l.length;
    expect(mean(days(24, 'look'))).toBeGreaterThan(mean(sloppy) * 1.3);
  });

  it('leaves the older workplaces winnable and every day finite', () => {
    for (const where of ['mart', 'vet', 'obake', 'suizoku']) for (const how of ['shut', 'open']) for (const d of days(4, how, 62, 0, where)) expect(d.state).toBe('over');
  });
});

describe('わたしは自動ドア: はじめての勤務先', () => {
  // 決まりの札を読ませない（第255回）。来た相手のそばで、1回ずつ言う
  type Told = { said: string[]; t: number; score: number; bumps: number; todo: string[] };
  /** はじめて出勤する。wait: はじめのお客さんを、何秒待たせるか */
  const DAY = `(wait, sec) => {
    learn();
    startGame();
    const said = [];
    let left = wait;
    for (let i = 0; i < sec * 30 && state === 'playing'; i++) {
      const q = tip();
      if (q && q.text !== said.at(-1)) said.push(q.text);
      const first = entities.find((e) => e.patient && e.held);
      if (first && left > 0) left -= 1 / 30;
      holding = left <= 0 && entities.some((e) => e.willCross && !e.crossed && !isSneak(e) && !isEarly(e) && Math.hypot(e.x - DOOR_X, e.y - DOOR_Y) < 62);
      update(1 / 30);
      pigeonWantsOut();
    }
    return { said, t, score, bumps, todo };
  }`;

  it('waits at the door with the clock stopped until the first guest is let in', () => {
    const g = boot({});
    const slow = g.run(`(${DAY})(60, 40)`) as Told;
    expect(slow.t).toBeLessThan(1.3);
    expect([...slow.said]).toEqual(['ドアを見ている。入る人', '押しているあいだ、開く']);
    expect(slow.bumps).toBe(0);
  });

  it('then tells about everybody else as they come, once', () => {
    const g = boot({});
    const day = g.run(`(${DAY})(1, 60)`) as Told;
    const said = [...day.said];
    for (const text of ['押しているあいだ、開く', '通るまでそのまま', 'この人は通りすぎるだけ', '出る人にも開ける', 'ハト。開けると、入ってくる']) expect(said.filter((s) => s === text), text).toHaveLength(1);
    // もう一度働いても、言わない。しるしは残る
    expect((g.run(`(${DAY})(0, 60)`) as Told).said.filter((s) => !/冷える|終わり/.test(s))).toEqual([]);
    expect(JSON.parse(g.store.get('jidou-door:rules')!)).toEqual(['mart']);
  });

  it('says nothing to somebody who has read the rules there', () => {
    const day = boot({ rules: ['mart'] }).run(`(${DAY})(0, 60)`) as Told;
    expect([[...day.said], [...day.todo], day.t > 50]).toEqual([[], [], true]);
  });

  it('has a short line for whoever comes for the first time, everywhere', () => {
    const lines = boot().run('PLACES.flatMap((p) => [p.waste, ...Object.values(p.hints)])') as string[];
    expect(lines.length).toBeGreaterThan(20);
    for (const line of lines) expect(line.length, line).toBeLessThanOrEqual(17);
    expect(readFileSync(DIR + 'game.js', 'utf8')).toMatch(/function begin\(\) \{[^}]*learn\(\);\s*startGame\(\);\s*\}/);
  });
});
