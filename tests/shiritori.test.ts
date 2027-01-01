import { describe, expect, it } from 'vitest';
import { IDEAS, badPaper, driversWord, fill, pack, packBack, plain, plainTail, unpack, unpackBack } from '../public/play/shiritori/kami.js';
import { REAR } from '../public/play/shiritori/rear.js';
import { STAGES } from '../public/play/shiritori/stages.js';
import { TAILS, WILD, WORDS, headOf, tailOf } from '../public/play/shiritori/words.js';
import { begin, beginBack, canSay, carry, luck, luckBack, nextWord, canStick, fewest, friendsTurn, kidsTurn, say, solve, solveBack, stick, tailBy, wordOf, wrong } from '../public/play/shiritori/logic.js';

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
    // the second fell to two out of three who pressed anything (第667回)
    expect(luck(front[1])).toBeLessThan(0.4);
    for (const s of front.slice(4)) expect(luck(s), s.where).toBeLessThan(0.2);
    for (const s of front.filter((x) => x.age > 9)) expect(luck(s), s.where).toBeLessThan(0.07);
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
  it('a way home may have one rule of its own, and that rule decides', () => {
    const words = ['ラーメン', 'ラジコン', 'リモコン', 'チャーハン'];
    const base = { open: 'さくら', words, tails: ['まつり', 'もち'] } as any;
    // kept awake: running out of papers is the bad end, being home the good one
    const awake = { ...base, awake: 2 };
    let st: any = say(awake, say(awake, begin(awake), 'ラーメン'), 'リモコン');
    expect([st.done, st.why]).toEqual(['lose', 'asleep']);
    const none = { ...base, awake: 2, tails: ['のたね'] };
    expect(say(none, begin(none), 'ラーメン')).toMatchObject({ done: 'lose', why: 'word' });
    const one = { ...base, awake: 1 };
    expect(say(one, begin(one), 'ラーメン').done).toBe('win');
    const within = { ...base, within: 1 };
    expect(say(within, begin(within), 'ラーメン')).toMatchObject({ done: 'lose', why: 'home' });
    // two in the back take turns
    const two = { ...base, friend: ['ごっこ'] };
    st = say(two, begin(two), 'ラーメン');
    expect(friendsTurn(st)).toBe(true);
    expect(st.papers).toEqual(['もち']);
    expect(say(two, st, 'リモコン').done).toBe('win');
    // the clever one takes the paper that leaves the fewest words
    const smart = { ...base, words: [...words, 'りんごパン'], smart: true };
    expect(say(smart, begin(smart), 'ラーメン').tail).toBe('もち');
    // and each of the four really plays otherwise than it would without its rule
    for (const k of ['awake', 'friend', 'smart', 'within']) {
      const s = front.find((x) => x[k]);
      expect(luck({ ...s, [k]: undefined }), k).not.toBe(luck(s));
    }
  });
  it('what was saved while there were 12 or 16 ways home stays with the same way home', () => {
    const where = (n: number, i: number) => STAGES[carry(Array.from({ length: n }, (_, k) => k === i), STAGES.length).indexOf(true)] as any;
    const age12 = [4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 16, 18];
    age12.forEach((age, i) => expect(where(12, i).age).toBe(age));
    const place16 = ['動物園の帰り', 'いちご狩りの帰り', '歯医者の帰り', '海の帰り', 'おばあちゃんの家', '運動会の帰り', 'スケートの帰り', 'キャンプの帰り', '塾の帰り', '卒業式の帰り', 'プールの帰り', '部活の帰り', '入試の帰り', 'おばあちゃんの家', '大学を見た帰り', '駅まで'];
    place16.forEach((place, i) => expect(where(16, i).where).toBe(place));
    expect(carry(undefined, 3)).toEqual([false, false, false]);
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

  it('うしろの席で: every one can be won, hardly by pressing anything, and a word to be said or not is among the words', () => {
    for (const s of REAR as any[]) {
      expect(new Set(s.words).size, s.where).toBe(s.words.length);
      for (const w of [s.open, ...s.words]) expect(wordOf[w], w).toBeTruthy();
      expect(s.words).not.toContain(s.open);
      for (const t of [...s.tails, ...(s.kid ?? [])]) expect(tailBy[t], t).toBeTruthy();
      for (const k of ['make', 'never']) if (s[k]) expect(s.words).toContain(s[k]);
      let st: any = beginBack(s);
      for (const t of solveBack(s)!) st = stick(s, st, t);
      expect(st.done, s.where).toBe('win');
    }
    // the word to be said is never one paper away: a tester was through with the first try of it in one move
    for (const s of (REAR as any[]).filter((x) => x.make)) expect(fewest(s), s.where).toBeGreaterThan(2);
    for (const s of (REAR as any[]).slice(5)) expect(luckBack(s), s.where).toBeLessThan(0.1);
  });
  it('うしろの席で: the rules of single days decide', () => {
    const base = { open: 'ライオン', words: ['コーン', 'コイン', 'りんごパン', 'ラーメン'], tails: ['ごっこ', 'のうら', 'ばっかり'], goal: 3 } as any;
    const go = (more: object, ...tails: string[]) => { const s = { ...base, ...more }; return tails.reduce((st: any, t) => stick(s, st, t), beginBack(s)) as any; };
    expect(go({ never: 'コーン' }, 'ごっこ').done).toBe('never');
    expect(go({ make: 'コーン' }, 'ごっこ').done).toBe('win');
    expect(go({ make: 'ラーメン', goal: 1 }, 'ごっこ').done).toBe('home');
    expect(go({ yawn: true }, 'ごっこ').done).toBeNull();
    expect(go({ yawn: true, words: ['コックさん'] }, 'ごっこ').done).toBe('yawn');
    // the small one takes the leftmost paper that fits, in turn
    const st = go({ kid: ['のたね', 'ばっかり', 'もち'], words: ['コーン', 'りんごパン'] }, 'ごっこ');
    expect(kidsTurn(st)).toBe(true);
    expect(canStick(st)).toEqual(['のたね']);
    expect(kidsTurn(beginBack({ ...base, kid: ['ごっこ'], kidFirst: true }))).toBe(true);
  });
});

describe('しりとりが、おわらない: 紙を書く', () => {
  it('says why a paper cannot be used, and takes the others', () => {
    expect(badPaper('のクツシタ')).toBeNull();
    expect(badPaper('  ')).toContain('まだ');
    expect(badPaper('靴下')).toContain('ひらがな');
    expect(badPaper('のほん')).toContain('まけちゃう');
    expect(badPaper('のほんー')).toContain('まけちゃう');
    expect(badPaper('だいすき', ['だいすき'])).toContain('おなじ');
    expect(badPaper('あいうえおかきくけこ')).toContain('9文字');
  });
  it('the driver has a word for every letter a paper may end in', () => {
    for (let c = 0x3042; c <= 0x3094; c++) {
      const s = `の${String.fromCharCode(c)}`;
      if (/[んゐゑ]$/.test(s)) continue;
      expect(driversWord(plainTail(s), []), s).toBeTruthy();
    }
    expect(driversWord('る', ['ルーレットばん'])).toBeUndefined();
    for (const p of IDEAS) expect(badPaper(p), p).toBeNull();
  });
  it('a link brings the same five papers back, and nothing else', () => {
    const papers = ['のくつした', 'をたべる', 'ぱーてぃー', 'ばくはつ', 'ごっこ'];
    expect(unpack(pack(papers))).toEqual(papers);
    expect(unpack(pack(papers.slice(1)))).toBeNull();
    expect(unpack(pack(['のほん', ...papers.slice(1)]))).toBeNull();
    expect(unpack('#tomodachi-no-kami=9999-9999-9999-9999-9999')).toBeNull();
    expect(fill(['のくつした', '', ' ', '', ''], () => 0).every((p: string, i: number, all: string[]) => badPaper(p, all.slice(0, i)) === null)).toBe(true);
  });
  it('the answers come back as a link, and only when they really follow each other', () => {
    const papers = ['のくつした', 'をたべる', 'ぱーてぃー', 'ばくはつ', 'ごっこ'];
    const words = ['りんごぱん', 'たんばりん', 'るーれっとばん'];
    expect(unpackBack(packBack(papers, words))).toEqual({ papers, words });
    expect(unpackBack(packBack(papers, ['りんごぱん', 'きりん']))).toBeNull();
    expect(unpackBack(packBack(papers, ['りんごぱん', 'たぬき']))).toBeNull();
    expect(unpackBack(packBack(papers, []))).toBeNull();
    expect(unpackBack(pack(papers))).toBeNull();
  });
  it('a friend may answer a paper ending in が with か or が', () => {
    expect(wrong('かばん', 'か', [], plain)).toBeNull();
    expect(wrong('ががーりん', 'か', [], plain)).toBeNull();
    expect(wrong('ががーりん', 'か', [])).toContain('か');
  });
});
