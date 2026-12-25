import { describe, expect, it } from 'vitest';
import { STAGES } from '../public/play/shiritori/stages.js';
import { TAILS, WILD, WORDS, headOf, tailOf } from '../public/play/shiritori/words.js';
import { begin, beginBack, canSay, luck, luckBack, nextWord, canStick, say, solve, solveBack, stick, tailBy, wordOf, wrong } from '../public/play/shiritori/logic.js';

const front = STAGES.filter((s: any) => !s.back) as any[];
const back = STAGES.find((s: any) => s.back) as any;

describe('しりとりが、おわらない', () => {
  it('every word ends in ん and every paper in a letter that can be answered', () => {
    for (const w of WORDS) expect(tailOf(w.s), w.s).toBe('ん');
    const heads = new Set(WORDS.map((w: any) => headOf(w.s)));
    for (const t of [...TAILS.map((x: any) => x.s), ...WILD.flat()]) expect(heads.has(tailOf(t)), `${t} → ${tailOf(t)}`).toBe(true);
  });
  it('every way home uses known words, none twice, and can be won', () => {
    for (const s of STAGES as any[]) {
      expect(new Set(s.words).size).toBe(s.words.length);
      for (const w of s.words) expect(wordOf[w], w).toBeTruthy();
      for (const t of [...s.tails, ...(s.late ?? []).map((l: any) => l.s)]) expect(tailBy[t], t).toBeTruthy();
    }
    for (const s of front) {
      let st: any = begin(s);
      for (const w of solve(s)!) st = say(s, st, w);
      expect(st.done, s.where).toBe('win');
    }
    let st: any = beginBack(back);
    for (const t of solveBack(back)!) st = stick(back, st, t);
    expect(st.done).toBe('win');
  });
  it('the first one cannot be lost; later ones hardly ever fall to somebody who presses anything', () => {
    expect(luck(front[0])).toBe(1);
    for (const s of front.slice(4)) expect(luck(s), s.where).toBeLessThan(0.2);
    for (const s of front.slice(6)) expect(luck(s), s.where).toBeLessThan(0.07);
    expect(luckBack(back)).toBeLessThan(0.06);
  });
  it('the leftmost paper that fits is used, once; a late one comes in on the left', () => {
    const s = { open: 'さくら', words: ['ラーメン', 'リモコン', 'チャーハン'], tails: ['ごっこ', 'まつり', 'もち'], late: [{ s: 'のくち', after: 1 }] } as any;
    const st: any = say(s, begin(s), 'ラーメン');
    expect(st.tail).toBe('まつり');
    expect(st.letter).toBe('り');
    expect(st.papers).toEqual(['のくち', 'ごっこ', 'もち']);
    expect(canSay(s, st)).toEqual(['リモコン']);
  });
  it('in the last one she answers with the first word that fits', () => {
    const st: any = beginBack(back);
    for (const t of canStick(st)) { const w = nextWord(back, st, t); if (w) expect(headOf(w)).toBe(tailOf(t)); }
  });
  it('a typed word is checked for its first and last letter only', () => {
    expect(wrong('リボン', 'り', [])).toBeNull();
    expect(wrong('りんご', 'り', [])).toContain('ん');
    expect(wrong('ごはん', 'り', [])).toContain('り');
    expect(wrong('リボン', 'り', ['りぼん'])).toContain('さっき');
    expect(wrong('たたたん', 'た', [])).toContain('ある');
    expect(wrong('林檎飴', 'り', [])).toContain('ひらがな');
    expect(wrong('<b>ん', 'り', [])).toContain('ひらがな');
  });
});
