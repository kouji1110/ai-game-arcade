import { describe, expect, it } from 'vitest';
import { CLOSING, GRACE, LESSON, OPENING, TOPICS, createCall, lastWord } from '../public/play/nagadenwa/logic.js';

type Kind = 'u' | 'h' | 'a';
const DT = 1 / 30;
const dice = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
type Call = ReturnType<typeof createCall> & Record<string, any>;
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

describe('相づち長電話', () => {
  it('has a reply for every line that stops, and none for a line that runs on', () => {
    for (const raw of [...OPENING, ...TOPICS.flat()] as string[]) {
      const [text, kind] = raw.split('|');
      expect(Boolean(kind), raw).toBe(!text!.endsWith('、'));
      if (kind) expect('uha', raw).toContain(kind);
    }
    for (const line of LESSON as any[]) expect(Boolean(line.kind)).toBe(!line.text.endsWith('、'));
    expect(CLOSING).toMatch(/おやすみなさい。$/);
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
});
