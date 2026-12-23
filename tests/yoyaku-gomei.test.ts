import { describe, expect, it } from 'vitest';
import type { Game } from '../public/play/yoyaku-gomei/logic.js';
import { DAYS } from '../public/play/yoyaku-gomei/days.js';
import { FIRST, resultOf, streakOf, todayOf, ymdNow } from '../public/play/yoyaku-gomei/daily.js';
import { MINDS, N, WORLDS, YOU, add, autoplay, bathe, belief, claimNose, clue, face, firstNight, newGame, night, order, reasons, rest, sniffTarget, speak, vote, watchTarget, youClaim, youSuspect, youTrust, youWatch } from '../public/play/yoyaku-gomei/logic.js';
import { PLACES, gist, heardOf, murmurs, pushText, reasonText, say, thought } from '../public/play/yoyaku-gomei/words.js';

const seeds = Array.from({ length: 90 }, (_, i) => i * 131 + 7);
const EKI = { place: 'eki', minds: PLACES.eki.minds };

describe.each([['旅館', {}], ['雪の駅', EKI]])('予約は5名様です（%s）', (_name, setup) => {
  const played = { human: seeds.map((seed) => autoplay({ seed, want: 'human', ...setup })), tanuki: seeds.map((seed) => autoplay({ seed, want: 'tanuki', ...setup })) };
  const all = [...played.human, ...played.tanuki];
  const TICS = PLACES['place' in setup ? 'eki' : 'ryokan'].TICS;

  it('deals two tanuki, one nose, one watch, and the side that was asked for', () => {
    expect(WORLDS).toHaveLength(420);
    for (const g of all) expect(g.roles.toSorted()).toEqual(['nose', 'plain', 'plain', 'plain', 'tanuki', 'tanuki', 'watch']);
    expect(played.human.every((g) => g.roles[YOU] !== 'tanuki') && played.tanuki.every((g) => g.roles[YOU] === 'tanuki')).toBe(true);
  });

  it('hears only true things from おかみ, and nobody but a tanuki makes up a smell', () => {
    for (const g of all) for (const e of g.ev) {
      if (e.k === 'clue') {
        const n = e.set!.filter((x) => g.roles[x] === 'tanuki').length;
        expect(e.how === 'one' ? n === 1 : e.how === 'trio' ? n >= 1 : n <= 1).toBe(true);
      }
      if (e.k === 'nose' && g.roles[e.s!] !== 'tanuki') for (const r of e.res!) expect(g.roles[r.x] === 'tanuki').toBe(r.t);
    }
  });

  it('is a fair fight: neither side wins nearly always', () => {
    const people = (list: typeof all) => list.filter((g) => g.over === 'people').length / list.length;
    expect(people(played.human)).toBeGreaterThan(0.5);
    expect(people(played.human)).toBeLessThan(0.82);
    expect(people(played.tanuki)).toBeGreaterThan(0.4);
    expect(people(played.tanuki)).toBeLessThan(0.78);
  });

  it('lets nobody know what they could not know', () => {
    const g = newGame({ seed: 5, want: 'tanuki' });
    firstNight(g);
    // Before a word is said, a plain person has no reason to look at the tanuki more than at anyone.
    const plain = g.roles.indexOf('plain');
    const p = belief(g, plain).filter((_, x) => x !== plain);
    expect(Math.max(...p) - Math.min(...p)).toBeLessThan(0.45);
    // The same person, whatever the others really are, thinks the same.
    const before = belief(g, plain);
    [g.roles[YOU], g.roles[g.roles.lastIndexOf('plain')]] = ['plain', 'tanuki'];
    expect(belief(g, plain)).toEqual(before);
  });

  it('can be talked round: a reason moves the people who hear it', () => {
    const g = newGame({ seed: 11, want: 'human' });
    firstNight(g, g.roles[YOU] === 'nose' ? 1 : null);
    const [x, y] = [3, 4];
    const e = add(g, { k: 'cover', s: x, x: y });
    const listeners = [1, 2, 5, 6].filter((i) => g.roles[i] !== 'tanuki');
    const sum = () => listeners.reduce((s, i) => s + belief(g, i)[x], 0);
    const before = sum();
    youSuspect(g, x, e.id);
    expect(sum()).toBeGreaterThan(before);
  });

  it('has whole sentences for every line and every thought', () => {
    const { san } = PLACES['place' in setup ? 'eki' : 'ryokan'];
    for (const g of all) for (const l of g.log) {
      const text = say(g, l);
      const more = thought(g, l) + gist(g, l) + pushText(g, l);
      expect(text).not.toMatch(/undefined|null|NaN|\{|\}|。。/);
      expect([...text].length, text).toBeLessThanOrEqual(120);
      expect(more).not.toMatch(/undefined|null|NaN|\{|。。/);
      if ('place' in setup) expect(text + more).not.toMatch(/たぬき|おかみ|ゆうべ|きのう|寝ずの番|鼻が|匹/);
      // Nobody calls themselves by their name (「フミさん」 said フミ).
      if (l.s !== YOU) expect(text, `${san(l.s)}「${text}」`).not.toContain(san(l.s));
      if (l.tic !== undefined && l.tic >= 0) expect(TICS[l.s][l.tic]).toBeTruthy();
      expect(l.s).toBeLessThan(N);
    }
  });

  it('gives a liar away by a habit more often than an honest person', () => {
    const rate = (lie: boolean) => {
      const said = all.flatMap((g) => g.log).filter((l) => l.s !== YOU && l.lie === lie);
      return said.filter((l) => l.tic === 2).length / said.length;
    };
    expect(rate(true)).toBeGreaterThan(rate(false) * 2);
  });
});

const best = (p: number[], ok: (x: number) => boolean) => p.reduce((m, v, x) => (ok(x) && (m < 0 || v > p[m]) ? x : m), -1);
/** A table where 1番 has said 2番 is human, and 2番 has just turned out to be a tanuki. */
const caught = (seed: number, place = 'ryokan') => {
  const g = newGame({ seed, want: 'human', place, minds: PLACES[place].minds ?? MINDS });
  g.roles = ['plain', 'tanuki', 'tanuki', 'nose', 'watch', 'plain', 'plain'];
  claimNose(g, 1, [{ x: 2, t: false }]);
  bathe(g, 2, { 0: 2, 3: 2, 4: 2, 5: 2, 6: 1, 1: 6 });
  g.day = 2;
  return g;
};

describe('予約は5名様です: a contradiction', () => {
  it('is offered first, in words, to whoever suspects the person who was wrong', () => {
    for (const place of ['ryokan', 'eki']) for (let seed = 1; seed < 20; seed++) {
      const g = caught(seed, place);
      const [first] = reasons(g, YOU, 1, 1, { as: 'crowd' });
      expect('kind' in first && first.kind).toBe('miss');
      const { san } = PLACES[place];
      expect(reasonText(g, first, 1, YOU)).toBe(`${san(1)}が人だと言った${san(2)}は、${place === 'eki' ? '雪だるま' : 'たぬき'}だった`);
    }
  });

  it('moves the people who had not seen it, and the table answers', () => {
    let struck = 0;
    for (let seed = 1; seed < 40; seed++) {
      const g = caught(seed);
      const sleepy = [3, 5, 6].filter((i) => !g.got[i].has('miss:1') && face(g, i)[1] < 0.8);
      const before = new Map(sleepy.map((i) => [i, face(g, i)[1]]));
      const lines = youSuspect(g, 1, 'miss:1');
      expect(lines.map((l) => l.act)).toEqual(['expose', 'stir', 'caught']);
      for (const i of sleepy) { struck += 1; expect(face(g, i)[1]).toBeGreaterThan(Math.max(0.75, before.get(i)!)); }
      expect(murmurs(g, lines[1]).length).toBeGreaterThan(0);
      // Said once, it is known to everybody; the table is not startled twice in a day.
      expect([1, 2, 3, 4, 5, 6].every((i) => g.got[i].has('miss:1'))).toBe(true);
      expect(youSuspect(g, 1, 'miss:1').map((l) => l.act)).not.toContain('stir');
    }
    expect(struck).toBeGreaterThan(10);
  });

  it('never points at a person when nobody has lied', () => {
    for (const seed of seeds) {
      const g = autoplay({ seed, want: 'human' });
      for (const k of g.knots.values()) if (['left', 'miss', 'clash', 'rival'].includes(k.kind)) expect(g.roles[k.x], k.id).toBe('tanuki');
      for (const k of g.knots.values()) if (k.kind === 'clear') expect(g.roles[k.x], k.id).not.toBe('tanuki');
    }
  });
});

describe('予約は5名様です: the talk', () => {
  const games = (heard?: Record<string, number[]>) => seeds.slice(0, 60).map((seed) => autoplay({ seed, want: 'human', ...(heard ? { heard } : {}) }));

  it('gives a spoken reason for every vote that is not for the person last named', () => {
    let turned = 0;
    for (const g of games()) for (const e of g.ev) {
      if (e.k !== 'vote' || e.s === YOU) continue;
      const mine = g.log.filter((l) => l.s === e.s && l.day === e.day);
      const said = mine.findLast((l) => ['suspect', 'agree', 'still', 'expose', 'doubt'].includes(l.act));
      if (!said || said.x === e.x) continue;
      turned += 1;
      const why = mine.find((l) => l.act === 'turn');
      expect(why?.r ?? null, `${g.seed}: ${e.s} day ${e.day}`).not.toBeNull();
      expect(say(g, why!)).toContain(PLACES.ryokan.san(e.x!));
    }
    expect(turned).toBeGreaterThan(5);
  });

  it('is never silent after you name yourself, even in the evening', () => {
    for (const seed of seeds) {
      const g = newGame({ seed, want: 'human' });
      firstNight(g, g.roles[YOU] === 'nose' ? 1 : null);
      clue(g);
      for (const i of order(g)) { speak(g, i); rest(g); }
      const lines = seed % 2 ? youClaim(g, [{ x: 1 + (seed % 6), t: seed % 3 === 0 }]) : youWatch(g);
      expect(lines.length).toBeGreaterThan(1);
      expect(lines[1].s).not.toBe(YOU);
      for (const l of lines) expect(say(g, l)).not.toMatch(/undefined|\{/);
    }
  });

  it('does not say the same thing twice, nor start the next game the way the last one started', () => {
    let last: string[] = [];
    let heard: Record<string, number[]> = {};
    let same = 0;
    let twice = 0;
    let all = 0;
    for (const seed of seeds.slice(0, 40)) {
      const g: Game = autoplay({ seed, want: 'human', heard });
      const said = g.log.filter((l) => l.s !== YOU && !l.r).map((l) => `${l.s}${l.act}${say(g, l).replace(/[^\s、。「]*?さん/g, '')}`);
      twice += said.length - new Set(said).size;
      all += said.length;
      same += said.slice(0, 4).filter((t) => last.includes(t)).length;
      last = said.slice(0, 4);
      heard = heardOf(g);
    }
    expect(twice / all).toBeLessThan(0.04);
    expect(same).toBeLessThan(4);
  });

  it('tells afterwards why each person thought so, and by how much', () => {
    const minds = games().flatMap((g) => g.log.filter((l) => l.s !== YOU && g.roles[l.s] !== 'tanuki').map((l) => thought(g, l)));
    const bare = minds.filter((t) => t.split('。').length < 3);
    expect(bare.length / minds.length).toBeLessThan(0.05);
    expect(minds.filter((t) => /これがなければ、\d+%だった/.test(t)).length / minds.length).toBeGreaterThan(0.3);
  });

  it('lets a reason to trust be heard too', () => {
    const g = caught(3);
    const r = reasons(g, YOU, 6, -1, { as: 'crowd' });
    expect(youTrust(g, 6, r[0]?.id ?? null)[0].act).toBe('trust');
  });
});

describe('今日の宴会', () => {
  it('is one table a day for everybody, and changes at midnight in Japan', () => {
    expect(ymdNow(Date.parse('2026-12-24T14:59:59Z'))).toBe('2026-12-24');
    expect(ymdNow(Date.parse('2026-12-24T15:00:00Z'))).toBe('2026-12-25');
    expect(todayOf(FIRST)).toEqual({ on: '2026-12-24', md: '12/24', place: 'eki', seed: DAYS[0] });
    expect(todayOf('2026-12-25').place).toBe('ryokan');
    expect(todayOf('2027-03-05')).toEqual(todayOf('2027-03-05'));
    expect(DAYS.length % 2).toBe(0);
    expect(DAYS.length).toBeGreaterThanOrEqual(60);
    expect(new Set(DAYS).size).toBe(DAYS.length);
  });

  it('can be won by thinking on the days to come (all of them: node scripts/yoyaku-days.mjs --check=60)', () => {
    let won = 0;
    for (let k = 0; k < 8; k++) for (let n = 0; n < 6; n++) {
      const place = k % 2 ? 'ryokan' : 'eki';
      const g = newGame({ seed: DAYS[k], want: 'human', place, minds: PLACES[place].minds ?? MINDS });
      firstNight(g, g.roles[YOU] === 'nose' ? 1 + n : null);
      won += playThrough(g) ? 1 : 0;
    }
    expect(won / 48).toBeGreaterThan(0.5);
  });

  it('sends a result that names nobody', () => {
    const text = resultOf({ md: '12/24', place: '雪の駅', people: true, days: '3回目まで', votes: [false, true, true], peak: 31, streak: 4 });
    expect(text.split('\n')).toHaveLength(4);
    expect(text).toContain('×○○');
    for (const { NAMES } of Object.values(PLACES)) for (const name of NAMES) expect(text).not.toContain(name);
    expect(streakOf(['2026-12-24', '2026-12-26', '2026-12-27'], '2026-12-27')).toBe(3);
  });
});

/** Somebody who thinks with what is on the screen, says the best reason once a day and votes for that person. */
function playThrough(g: Game): boolean {
  while (!g.over && g.day < 9) {
    clue(g);
    const list = order(g);
    list.forEach((i, n) => {
      if (n === 3 && g.alive[YOU]) {
        const x = best(belief(g, YOU), (y) => y !== YOU && g.alive[y]);
        youSuspect(g, x, reasons(g, YOU, x, 1, { as: 'crowd' })[0]?.id ?? null);
      }
      speak(g, i);
      rest(g);
    });
    const r = vote(g, g.alive[YOU] ? best(belief(g, YOU), (y) => y !== YOU && g.alive[y]) : null);
    if (r.top.length === 1) bathe(g, r.top[0], r.votes);
    if (g.over) break;
    const role = g.alive[YOU] ? g.roles[YOU] : '';
    night(g, role === 'nose' ? sniffTarget(g, YOU) : role === 'watch' ? watchTarget(g, YOU) : null);
  }
  return g.over === 'people';
}

describe('予約は5名様です: the places', () => {
  it('have the same words to fill in, so no line can be missing in one of them', () => {
    const shape = (o: unknown): unknown => (o && typeof o === 'object' && !Array.isArray(o) ? Object.fromEntries(Object.entries(o).toSorted(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => [k, shape(v)])) : Array.isArray(o) ? 'list' : typeof o);
    const { ryokan, eki } = PLACES;
    for (const part of ['ui', 'mind', 'why'] as const) expect(shape(eki[part]), part).toEqual(shape(ryokan[part]));
    for (let i = 1; i < N; i++) expect(shape(eki.VOICE[i]), eki.NAMES[i]).toEqual(shape(ryokan.VOICE[i]));
  });
});
