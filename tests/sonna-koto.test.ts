import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { WEEK, dailyOf, ease, weekdayOf } from '../public/play/sonna-koto/daily.js';
import { TOP, canGrow, changed, duet, first, legal, lost, preview, sentence, shortest, split, tell, up, walk, words } from '../public/play/sonna-koto/logic.js';
import { LONGEST, ROUND, STEP, clean, parseRun, progress, routeFor } from '../public/play/sonna-koto/nagasu.js';
import { STAGES } from '../public/play/sonna-koto/stages.js';
import { BIGGER, IDS, LADDERS, PEOPLE, PLACES, ROUTE, STEPS, VERBS } from '../public/play/sonna-koto/words.js';
import { STOPS } from '../src/lib/bus/route';

const start = first({});
type Id = keyof typeof PEOPLE;
const PLAY = join(import.meta.dirname, '../public/play/sonna-koto');

describe('そんなこと、言ってない: the eight and what each of them always does', () => {
  it('changes one thing, the same way every time', () => {
    expect(sentence(start)).toBe('きょう、駅前で、わたしが、プリンを1こ、食べた');
    const says = (id: string) => sentence(tell(id, start));
    expect(says('soba')).toBe('きょう、駅前で、わたしが、冷蔵庫を1こ、食べた');
    expect(says('kutsu')).toBe('きょう、駅前で、プリンが、わたしを1こ、食べた');
    expect(says('sakana')).toBe('きょう、駅前で、わたしが、プリンを2こ、食べた');
    expect(says('ekichou')).toBe('きょう、駅前で、わたしが、プリンを4こ、食べた');
    expect(says('sankai')).toBe('きょう、駅前で、わたしが、プリンを1こ、食べていない');
    expect(says('shinbun')).toBe('きょう、駅前で、わたしが、プリンを1こ、食べつくした');
    expect(says('bucho')).toBe('きのう、駅前で、わたしが、プリンを1こ、食べた');
    expect(says('unten')).toBe('きょう、鐘の下で、わたしが、プリンを1こ、食べた');
    for (const id of IDS as Id[]) for (const f of changed(start, tell(id, start))) expect(PEOPLE[id].turns).toContain(f);
  });
  it('goes on to 3日前, stops at the fourth step, and goes round the bus stops', () => {
    expect([1, 2, 3, 4].map((n) => words(walk(start, Array(n).fill('bucho'))).day)).toEqual(['きのう', 'おととい', '3日前', '4日前']);
    expect(words(walk(start, Array(6).fill('shinbun'))).verb).toBe('店ごと食べた');
    expect(walk(start, Array(24).fill('unten'))).toEqual(start);
    expect(walk(start, ['kutsu', 'kutsu'])).toEqual(start);
    expect(walk(start, ['sankai', 'sankai'])).toEqual(start);
  });
  it('makes a word bigger until nothing in the town is bigger', () => {
    expect(['課長', '大きな課長', 'とても大きな課長', '町でいちばん大きな課長'].map(up)).toEqual(['大きな課長', 'とても大きな課長', '町でいちばん大きな課長', '町でいちばん大きな課長']);
    expect(up('くじら')).toBe('大きなくじら');
    expect(split('大きな')).toEqual([0, '大きな']);
    expect(canGrow('まめ', '月')).toBe(true);
    expect(canGrow('月', 'まめ')).toBe(false);
  });
  it('names the stops of 3番バス in their order', () => {
    expect([...ROUTE].sort((a, b) => a - b)).toEqual(PLACES.map((_, i) => i));
    expect(PLACES).toHaveLength(STOPS.length);
    // Words under way and the puzzles hold a place by its number: the first sixteen stay where they are.
    expect(PLACES.slice(0, 16)).toEqual(['牧場', '峠の茶屋', '山のふもと', '学校', '団地', '商店街', '駅前', '鐘の下', '船着き場', '灯台', '新聞社', '橋の上', '銭湯', '空き地', '家の前', '神社']);
    const near = ['牧場', '茶屋', 'ふもと', '学校', 'デパート', '団地', '朝市', '商店街', '駅前', '鐘', '操車場', '観覧車', '船着き場', '灯台', '裏門', '転車台', '新聞社', '橋', '銭湯', '印刷所', '空き地', '池', '家', '神社'];
    near.forEach((word, i) => {
      expect(PLACES[ROUTE[i]]).toContain(word);
      expect(STOPS[i].name).toContain(word);
    });
  });
});

describe('what is written under a face', () => {
  it('is what telling that person now would do, and nothing about the way to the end', () => {
    const under = (s: typeof start) => Object.fromEntries((IDS as Id[]).map((id) => [id, preview(id, s)]));
    expect(under(start)).toEqual({ soba: '冷蔵庫', kutsu: 'プリンが', sakana: '2こ', sankai: 'していない', shinbun: '食べつくす', ekichou: '4こ', bucho: 'きのう', unten: '鐘の下' });
    const far = first({ who: '町でいちばん大きなわたし', what: '町でいちばん大きな課長', n: 8, lv: TOP, neg: true, day: 1 });
    expect(under(far)).toMatchObject({ soba: 'そのまま', kutsu: '課長が', sakana: '16こ', sankai: 'した', shinbun: 'そのまま', bucho: 'おととい' });
    expect(preview('soba', first({ what: '課長' }))).toBe('大きな');
    expect(preview('soba', first({ what: 'とても大きな課長' }))).toBe('町でいちばん');
    expect(preview('kutsu', first({ who: 'ねこ', what: 'ねこ' }))).toBe('そのまま');
  });
  it('is short, and says そのまま exactly when nothing changes', () => {
    for (const steps of Object.values(STEPS)) for (const w of steps) expect([...w].length, w).toBeLessThanOrEqual(6);
    expect(Object.keys(STEPS)).toEqual(Object.keys(VERBS));
    for (const q of STAGES) q.path.reduce((s: typeof start, id: string) => {
      for (const other of IDS as Id[]) {
        const line = preview(other, s);
        expect(line === 'そのまま', `${sentence(s)} ${other}`).toBe(changed(s, tell(other, s)).length === 0);
        expect([...line].length, line).toBeLessThanOrEqual(10);
      }
      return tell(id, s);
    }, q.from);
  });
});

describe('the words', () => {
  it('are long enough, each in one place only', () => {
    expect(LADDERS.length).toBeGreaterThanOrEqual(8);
    for (const l of LADDERS) expect(l).toHaveLength(5);
    expect(new Set(LADDERS.flat()).size).toBe(LADDERS.length * 5);
    for (const w of LADDERS.flat()) expect(BIGGER.slice(1).some((b) => w.startsWith(b)), w).toBe(false);
  });
  it('have a 「していない」 for every step, and no word nobody should put a name beside', () => {
    expect(Object.keys(VERBS).length).toBeGreaterThanOrEqual(10);
    for (const steps of Object.values(VERBS)) {
      expect(steps).toHaveLength(4);
      for (const [yes, no] of steps) {
        expect(yes).toMatch(/[たっだ]$/);
        expect(no).toMatch(/ない$/);
        expect(yes + no).not.toMatch(/殺|死|盗|ぬす|奪|うば|なぐ|けった|刺|燃|爆|だまし|脱|うめた|しずめ/);
      }
    }
  });
});

describe('the 32 puzzles', () => {
  it('are as many as the teeth of a grown-up', () => expect(STAGES).toHaveLength(32));
  it.each(STAGES.map((q, i) => [i + 1, q] as const))('%i can be done, and not in fewer people than it says', (_, q) => {
    const goal = walk(q.from, q.path);
    expect(q.path.every((id: string) => q.cast.includes(id))).toBe(true);
    expect(legal(q.path)).toBe(true);
    expect(shortest(q.from, goal, q.cast)?.len).toBe(q.best);
    expect(q.back.length).toBeLessThan(26);
  });
  it('are never two people taking turns: that is work, not thinking', () => {
    STAGES.forEach((q, i) => expect(duet(q.from, walk(q.from, q.path), q.cast, q.best), `${i + 1}`).toBe(false));
  });
  it('end with everybody, and with the word becoming true', () => {
    const last = STAGES[31];
    expect(new Set(last.path).size).toBe(8);
    expect(sentence(last.from)).toBe('きょう、駅前で、わたしが、プリンを1こ、食べていない');
    expect(sentence(walk(last.from, last.path))).toContain('プリンを14こ、食べつくした');
    for (const q of STAGES.slice(30)) expect(ease(q.from, walk(q.from, q.path), q.cast, q.best)).toBeLessThan(0.03);
  });
  it('bring in one new person at a time, all eight in the first eight', () => {
    const met = new Set<string>();
    for (const q of STAGES.slice(0, 8)) {
      expect(q.cast.filter((id: string) => !met.has(id)).length).toBe(1);
      q.cast.forEach((id: string) => met.add(id));
    }
    expect(met.size).toBe(8);
  });
  it('come to where groping no longer helps', () => {
    const hard = STAGES.map((q) => ease(q.from, walk(q.from, q.path), q.cast, q.best));
    expect(hard[0]).toBe(1);
    expect(hard.slice(16).filter((p) => p < 0.03).length).toBeGreaterThanOrEqual(10);
  });
  it('do not repeat a first word and its people', () => {
    expect(new Set(STAGES.map((q) => sentence(q.from) + sentence(walk(q.from, q.path)))).size).toBe(32);
  });
});

describe('今日のうわさ', () => {
  const days = Array.from({ length: 90 }, (_, i) => new Date(Date.parse('2026-12-24T00:00:00Z') + i * 864e5).toISOString().slice(0, 10));
  it('can be done every day, and is as long as the day of the week says', () => {
    const seen = new Set<string>();
    for (const day of days) {
      const q = dailyOf(day);
      const goal = walk(q.from, q.path);
      const want = WEEK[weekdayOf(day)];
      const best = shortest(q.from, goal, q.cast);
      expect(best?.len, day).toBe(want.len);
      expect(q.best, day).toBe(want.len);
      expect(q.cast, day).toHaveLength(want.cast);
      expect(best!.count, day).toBeLessThanOrEqual(want.ways);
      expect(ease(q.from, goal, q.cast, q.best), day).toBeLessThanOrEqual(want.to);
      if (day > '2026-12-24') expect(duet(q.from, goal, q.cast, q.best), day).toBe(false);
      seen.add(sentence(q.from) + sentence(goal));
    }
    expect(seen.size).toBe(days.length);
  });
  it('is the same for everybody: this is the one of 2026-12-25', () => {
    expect(weekdayOf('2026-12-25')).toBe(5);
    expect(dailyOf('2026-12-25')).toEqual(dailyOf('2026-12-25'));
  });
  it('gets longer from Monday to Sunday', () => {
    const len = [1, 2, 3, 4, 5, 6, 0].map((d) => WEEK[d].len);
    expect([...len].sort((a, b) => a - b)).toEqual(len);
  });
});

describe('hints', () => {
  it('go on from where one stands, and never name the person who just spoke', () => {
    const q = STAGES[16];
    const goal = walk(q.from, q.path);
    const now = walk(q.from, q.path.slice(0, 2));
    const way = shortest(now, goal, q.cast, 12, q.path[1])!;
    expect(way.path[0]).not.toBe(q.path[1]);
    expect(sentence(walk(now, way.path))).toBe(sentence(goal));
    expect(lost(walk(q.from, ['soba', 'kutsu', 'soba']), goal, q.from)).toBe(true);
  });
});

describe('自分の一言', () => {
  const pick = () => {
    let n = 7;
    return (k: number) => (n = (n * 48271) % 2147483647) % k;
  };
  it('survives whatever is written on the cards', () => {
    expect(clean('  プリンを ', 'x')).toBe('プリン');
    expect(clean('', 'プリン')).toBe('プリン');
    expect(clean('\n\u202e\u200b', 'わたし')).toBe('わたし');
    expect(clean('あいうえおかきくけこさしすせそ', 'x')).toBe('あいうえおかきくけこ');
    expect([...new Intl.Segmenter('ja').segment(clean('👨‍👩‍👧‍👦'.repeat(20), 'x'))].length).toBeLessThanOrEqual(LONGEST);
    const odd = ['', '😀', '🍣🍣🍣', '<b>太字</b>', '大きな', '大きなくま', 'を', 'が', '　', '"\'&', '１２３', 'www.x', 'わたし', '町でいちばん大きな猫', '\\', '%00', 'A'.repeat(99), 'カ゛', '…', '㍿'];
    for (const who of odd) for (const what of odd) {
      const from = first({ who: clean(who, 'わたし'), what: clean(what, 'プリン') });
      const route = routeFor(from, pick());
      expect(legal(route)).toBe(true);
      expect(route).toHaveLength(ROUND);
      const end = walk(from, route);
      expect(sentence(end)).toMatch(/で、.+が、.+を\d+こ、.+/u);
      expect(Object.values(words(end)).every((w) => w.length > 0 && w.length < 60)).toBe(true);
    }
  });
  it('goes past all eight, and something is changed at every one of them', () => {
    for (let i = 0; i < 40; i++) {
      const from = first({ who: 'たけし', what: '自転車のかぎ', v: Object.keys(VERBS)[i % 12], place: i % 20 });
      const roll = pick();
      for (let k = 0; k < i; k++) roll(9);
      const route = routeFor(from, roll);
      expect(new Set(route).size).toBe(8);
      route.forEach((_, k) => expect(changed(walk(from, route.slice(0, k)), walk(from, route.slice(0, k + 1))).length).toBeGreaterThan(0));
    }
  });
  it('is told on every 20 minutes, and comes home after the last', () => {
    const run = { at: 1000, route: ['soba', 'kutsu', 'sakana'], from: start, heard: false };
    expect(progress(run, 999)).toMatchObject({ done: 0, home: false });
    expect(progress(run, 1000 + STEP)).toMatchObject({ done: 1, home: false, next: STEP });
    expect(progress(run, 1000 + STEP * 2.5)).toMatchObject({ done: 2, next: STEP * 0.5 });
    expect(progress(run, 1000 + STEP * 99)).toMatchObject({ done: 3, home: true });
  });
  it('is read back from the browser, or not at all', () => {
    const run = { at: 5, route: ['soba', 'kutsu'], from: first({ who: 'ねこ' }), heard: false };
    expect(parseRun(JSON.stringify(run))).toMatchObject({ at: 5, route: ['soba', 'kutsu'], from: { who: 'ねこ', what: 'プリン' } });
    for (const bad of [null, '', '{', '[]', '{}', '{"at":1,"route":["x"],"from":{}}', '{"at":1,"route":["soba"]}', '{"at":1,"route":["soba"],"from":{"place":99,"n":1,"v":"tabeta"}}', '{"at":1,"route":["shinbun"],"from":{"place":1,"n":1,"v":"nai"}}']) expect(parseRun(bad)).toBeNull();
  });
});

describe('the screen', () => {
  const file = (f: string) => readFileSync(join(PLAY, f), 'utf8');
  const html = file('index.html');
  it('says from the start how many people may be told, away from the buttons the faces once ran into', () => {
    const bar = html.slice(html.indexOf('id="where"'), html.indexOf('id="left"'));
    expect(bar).toContain('id="path"');
    expect(bar).toContain('id="count"');
    const tools = html.slice(html.indexOf('id="tools"'), html.indexOf('id="after"'));
    expect(tools).not.toContain('id="path"');
    // A row that may shrink, and never pushes its neighbours.
    expect(file('style.css')).toMatch(/#path \{ flex: 1 1 0; min-width: 0;/);
  });
  it('is never covered by a picture without a button', () => {
    expect(html).not.toContain('id="shout"');
    expect(file('style.css')).toMatch(/\.mouth \{[^}]*pointer-events: none/);
    // The buttons are written together with the big mouth, not after it.
    expect(file('game.js').replace(/\s+/g, ' ')).toMatch(/id="next"[^;]*;( if \(loud\))? openMouth/);
    expect(file('screen.js')).not.toMatch(/async function (shout|openMouth)/);
  });
  it('promises as many people for a word of one’s own as it sends round', () => {
    expect(html).toContain(`${ROUND}人ぶんを、つづけて`);
    expect(html).toContain(`${Math.floor((ROUND * STEP) / 3600e3)}時間${((ROUND * STEP) / 60e3) % 60}分で帰ってくる`);
  });
});

describe('its files', () => {
  it('carry the licence of the letters on the cards', () => {
    expect(readFileSync(join(PLAY, 'fuda-LICENSE.txt'), 'utf8')).toContain('SIL Open Font License');
  });
  it('never send what was written anywhere', () => {
    for (const f of ['game', 'own', 'save', 'nagasu', 'screen', 'photo', 'end', 'teller']) expect(readFileSync(join(PLAY, `${f}.js`), 'utf8')).not.toMatch(/fetch\(|XMLHttpRequest|sendBeacon|WebSocket/);
  });
});
