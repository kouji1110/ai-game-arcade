import { describe, expect, it } from 'vitest';
import { CLOSING, closingOn, GRACE, LESSON, OPENING, SEASON, TOPICS, createCall, lastWord } from '../public/play/nagadenwa/logic.js';
import { NOTES, TALES, memoryOf, outcome, taleFor } from '../public/play/nagadenwa/tales.js';

type Kind = 'u' | 'h' | 'a';
const DT = 1 / 30;
const dice = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
type Call = any;
/** Plays a call to its end; the hand answers once in every pause, `after` seconds into it, or not at all. */
function talk(seed: number, after: number, say: (c: Call) => Kind | null, first = false) {
  const c = createCall({ rnd: dice(seed), first }) as Call;
  c.begin();
  let since = 0;
  let line = -1;
  for (let i = 0; i < 30 * 900 && !c.ended; i++) {
    if (c.phase !== 'window' || c.index !== line) [since, line] = [0, c.index];
    else if ((since += DT) > after) {
      const kind = say(c);
      if (kind) c.reply(kind);
      since = -99;
    }
    c.step(DT);
  }
  return c;
}
const right = (c: Call) => c.line().kind as Kind;

const call = createCall as unknown as (o: object) => Call;
describe('相づち長電話', () => {
  it('has a reply for every line that stops, and none for a line that runs on', () => {
    for (const raw of [...OPENING, ...TOPICS.flat(), ...(SEASON as any[]).flatMap((x) => x.lines), ...(TALES as any[]).flatMap((t) => ['u', 'h', 'a'].flatMap((k) => [...t[k].go, ...t[k].next]))] as string[]) {
      const [text, kind] = raw.split('|');
      expect(Boolean(kind), raw).toBe(!text!.endsWith('、'));
      if (kind) expect('uha', raw).toContain(kind);
    }
    for (const line of LESSON as any[]) expect(Boolean(line.kind)).toBe(!line.text.endsWith('、'));
    for (const day of [611, 1231, 102]) expect(closingOn(day)).toMatch(/おやすみなさい。$/);
    expect(closingOn(104)).toBe(CLOSING);
  });

  it('is heard to the end by anybody who gives the right word, also three seconds late', () => {
    for (const late of [0.3, 0.8, 1.5, 2.2, 3]) for (const seed of [1, 2, 3, 4]) expect(talk(seed, late, right).ended, `${late}s`).toBe('happy');
  });

  it('pays for listening to the gap: the quicker, the more', () => {
    const [quick, slow, slower] = [0.3, 1.5, 3].map((late) => talk(5, late, right).score);
    expect(quick).toBeGreaterThan(slow! * 1.4);
    expect(slow).toBeGreaterThan(slower! * 1.4);
  });

  it('is not over in the first minute, whatever the hand does, and is over soon after when it does not listen', () => {
    const hands: ((c: Call) => Kind | null)[] = [() => null, () => 'u', () => 'h', (c) => (['u', 'h', 'a'] as const)[c.index % 3]!];
    for (const hand of hands)
      for (const seed of [1, 2, 3]) {
        const c = talk(seed, 0.6, hand);
        expect(c.ended).toBe('angry');
        expect(c.talk).toBeGreaterThan(GRACE);
        expect(c.talk).toBeLessThan(150);
      }
  });

  it('says at that moment what was wrong: too early, too late or the wrong word, and which one was due', () => {
    const c = createCall({ rnd: dice(3) }) as Call;
    c.begin();
    for (let i = 0; i < 20; i++) c.step(DT);
    c.reply('u');
    expect(c.miss).toMatchObject({ type: 'early', due: null });
    const upto = c.shown;
    for (let i = 0; i < 20; i++) c.step(DT);
    expect(c.shown).toBe(upto); // she stops at that place
    const until = (type: string, hand?: Kind) => {
      for (let i = 0; i < 30 * 30 && !(c.miss?.type === type && c.phase === 'after'); i++) {
        if (c.phase === 'window' && hand) c.reply(hand);
        c.step(DT);
      }
      return c.miss;
    };
    expect(until('late')).toMatchObject({ type: 'late', due: 'u', said: null });
    expect(until('word', 'u')).toMatchObject({ type: 'word', due: 'h', said: 'u' });
  });

  it('asks once before it takes silence for an answer, and never lets the asking pile up', () => {
    const c = createCall({ rnd: dice(3) }) as Call;
    c.begin();
    let most = 0;
    for (let i = 0; i < 30 * 60; i++) {
      c.step(DT);
      most = Math.max(most, c.transcript.filter((r: any) => r.who === 'aside').length);
    }
    expect(most).toBe(1);
    expect(c.asks).toBeGreaterThan(1);
    expect(c.asks - c.replies).toBeLessThanOrEqual(1);
  });

  it('ends with one sentence that is true of this call', () => {
    expect(lastWord(talk(2, 0.3, right))).toBe('ぜんぶ、ちょうどいい間で返した。');
    const mute = talk(2, 1, () => null);
    expect(lastWord(mute)).toBe(`返事を待っているのに、${mute.misses.length}回 だまっていた。`);
    const same = talk(2, 0.5, () => 'u');
    const [, kind, times] = lastWord(same).match(/^(.+)に「うん」と返したのが、(\d+)回。$/)!;
    expect(same.misses.filter((m: any) => m.due === (kind === '困った話' ? 'a' : 'h'))).toHaveLength(Number(times));
    expect(lastWord(talk(2, 3.4, right))).toMatch(/^返事がおそくて、\d+回 聞きなおされた。$/);
  });

  it('teaches a first caller without points or anger, and then goes on', () => {
    const c = talk(4, 1, (q) => (q.lesson() ? (q.line().no ? right(q) : 'u') : right(q)), true);
    expect(c.ended).toBe('happy');
    expect(c.onStage).toBe(3);
    expect(c.misses).toHaveLength(0);
  });

  it('has one story in a call that goes the way of the reply, whichever it is, also of none', () => {
    for (const tale of TALES as any[])
      for (const kind of ['u', 'h', 'a', null] as const) {
        const c = call({ rnd: dice(6), tale }) as Call;
        c.begin();
        for (let i = 0; i < 30 * 400 && !c.ended; i++) {
          if (c.phase === 'window' && c.time > 0.3) {
            const due = c.line().kind;
            if (due !== '*') c.reply(due);
            else if (kind) c.reply(kind);
          }
          c.step(DT);
        }
        expect(c.ended).toBe('happy');
        expect(c.chose).toBe(kind ?? 'u');
        expect(c.misses).toHaveLength(0);
        expect(c.script.map((l: any) => l.text)).toContain(tale[c.chose].go[0].split('|')[0]);
      }
  });

  it('begins with what came of the last reply, and has told all of it after as many calls as there are endings', () => {
    let memory = memoryOf(null) as any;
    const met: string[] = [];
    for (let n = 0; n <= NOTES; n++) {
      const tale = taleFor(memory) as any;
      if (memory.wait) {
        const c = call({ tale, before: outcome(memory.wait).next, on: (name: string) => name === 'heard' && memory.heard.push(memory.wait) }) as Call;
        c.begin();
        for (let i = 0; i < 30 * 60 && c.line().topic === 0; i++) {
          if (c.phase === 'window') c.reply(c.line().kind);
          c.step(DT);
        }
        met.push(memory.wait);
        expect(memory.heard).toContain(memory.wait);
      }
      const kind = ['u', 'h', 'a'].find((k) => !met.includes(`${tale.id}:${k}`));
      expect(tale.id).not.toBe(memory.last);
      memory = { ...memory, last: tale.id, wait: `${tale.id}:${kind}` };
    }
    expect(new Set(memory.heard).size).toBe(NOTES);
  });

  it('does not tell again what was told in the last call, and has something of the season only then', () => {
    const one = call({ rnd: dice(8) }) as Call;
    const two = call({ rnd: dice(9), recent: one.topics }) as Call;
    expect(two.topics.filter((t: number) => one.topics.includes(t))).toEqual([]);
    const said = (day: number, recent: number[] = []) => (call({ rnd: dice(8), day, recent }) as Call).script.some((l: any) => (SEASON as any[]).some((x) => x.lines.some((raw: string) => raw.startsWith(l.text))));
    expect([1228, 103, 611].map((day) => said(day))).toEqual([true, true, false]);
    expect(said(1228, [100, 101])).toBe(false);
  });

  it('reads back only a memory it knows', () => {
    expect(memoryOf({ wait: 'x:u', heard: ['daikon:h', 'daikon:h', 3], topics: ['a', 2], last: 'x' })).toEqual({ wait: null, heard: ['daikon:h'], topics: [2], last: null });
  });
});
