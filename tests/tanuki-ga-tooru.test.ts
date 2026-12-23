import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ART, SAY } from '../public/play/tanuki-ga-tooru/animals.js';
import { ANIMALS, GROUPS, after, build, cut, dailyIndex, hiragana, pass, seeks, solve, tag, touched, why } from '../public/play/tanuki-ga-tooru/logic.js';
import { ADDED_IN_FRONT, CHAPTERS, DAILY, DAILY_SIZE } from '../public/play/tanuki-ga-tooru/stages.js';

describe('動物が通ると', () => {
  it('does what the name says', () => {
    const table: [string, string, string][] = [
      ['たぬき', 'わたし', 'わし'], ['かに', 'かかと', 'ににと'], ['うさぎ', 'うし', 'さぎし'], ['かえる', 'くるみ', 'みるく'],
      ['きつつき', 'つき', 'きつ'], ['しまうま', 'うし', 'まま'], ['にわとり', 'にわとり', 'とり'], ['ありくい', 'ありくい', 'くい'], ['ぞう', 'ばな', 'ばなな'],
      ['まむし', 'たまご', 'たご'], ['みみず', 'はなみ', 'はなみず'], ['あひる', 'あね', 'ひるね'], ['おおかみ', 'びょういん', 'びよういん'], ['おおかみ', 'らっこ', 'らつこ'],
      ['てん', 'たいや', 'だいや'], ['てん', 'はいく', 'ばいく'], ['てんとうむし', 'ぱぱ', 'はは'], ['てんとうむし', 'ばっぐ', 'はっく'],
      ['たがめ', 'うた', 'うめ'], ['まがも', 'くま', 'くも'], ['うみがめ', 'うみねこ', 'めねこ'], ['くわがた', 'くわえる', 'たえる'], ['さわがに', 'さわら', 'にら'], ['こがら', 'こくご', 'らくご'],
    ];
    for (const [animal, from, to] of table) expect(after(animal, from), animal).toBe(to);
  });

  it('says under every name how to read it', () => {
    // A player could not see why しか turns し into か (the owner, 2026-12-23): the name is cut in two and read.
    expect(tag('しか')).toBe('し→か');
    expect(tag('うさぎ')).toBe('う→さぎ');
    expect(tag('たぬき')).toBe('たを ぬく');
    // 「増」 under ぞう read as 「ぞうが増？」, and two things to do in one line were not seen (review, 2026-12-24).
    expect(tag('ぞう')).toBe('さいごが\n2つに');
    expect(tag('しまうま')).toBe('し→ま\nう→ま');
    for (const a of ANIMALS) {
      for (const line of tag(a).split('\n')) expect([...line].length, a).toBeLessThanOrEqual(6);
      expect(tag(a), a).not.toMatch(/\p{sc=Han}/u);
      expect(why(a), a).toMatch(/。$/);
      for (const c of seeks(a)) expect(a, `${a} ${c}`).toContain(c);
    }
    expect(why('しか')).toBe('「し」が「か」に。');
  });

  it('reads the names with が in them as whole sentences', () => {
    // The owner's idea (2026-12-23): たがめ explains itself, so these six open the game.
    for (const a of GROUPS[2]) {
      const [from, to] = cut(a) as string[];
      expect(`${from}が${to}`).toBe(a);
      expect(tag(a)).toBe(`${from}→${to}`);
    }
    expect(CHAPTERS[0].stages.map((s) => s[2]).sort()).toEqual([...GROUPS[2]].sort());
    expect(CHAPTERS[0].stages).toHaveLength(ADDED_IN_FRONT);
    // Two letters go together: うみ, not う or み.
    expect(pass('うみがめ', 'うし')).toBeNull();
    expect(touched('うみがめ', 'うみねこ')).toEqual([0, 1]);
    expect(pass('くわがた', 'くわ')).toEqual([['た', 0, true]]);
  });

  it('explains a name without が in the first question that offers one, with an animal that is there and not the answer', () => {
    const game = readFileSync('public/play/tanuki-ga-tooru/game.js', 'utf8');
    const lessons = Object.fromEntries([...game.match(/const LESSONS = \{([^]*?)\};/)![1]!.matchAll(/(\d+): '([^']+)'/g)].map((m) => [Number(m[1]), m[2]!]));
    const all = CHAPTERS.flatMap((c) => c.stages.map((s) => build(s as never, c.size, c.only as never)));
    const short = (a: string) => !a.includes('が') && cut(a) !== null;
    const first = all.findIndex((g) => g.hand.some(short));
    // 「はぶいた」 was not understood by a ten-year-old (2026-12-24).
    expect(lessons[first]).toMatch(/「が」がなくても、同じ/);
    const shown = lessons[first]!.match(/「([^」]{2,})」は/)![1]!;
    expect(all[first]!.hand).toContain(shown);
    expect(all[first]!.answer).not.toContain(shown);
    for (const line of Object.values(lessons)) expect([...line].length, line).toBeLessThanOrEqual(36);
  });

  it('passes by when there is nothing to do, or nothing would be left', () => {
    expect(pass('たぬき', 'わし')).toBeNull();
    expect(pass('たぬき', 'たた')).toBeNull();
    expect(pass('かえる', 'しんぶんし')).toBeNull();
    expect(pass('とかげ', 'ととととと')).toBeNull();
    for (const word of ['うし', 'なす', 'ごま', 'ぱんだ', 'らーめん', 'あたま']) expect(pass('てん', word), word).toBeNull();
    expect(pass('おおかみ', 'つる')).toBeNull();
    expect(pass('てんとうむし', 'つる')).toBeNull();
    expect(pass('まむし', 'まま')).toBeNull();
  });

  it('marks the letters it looks at', () => {
    expect(touched('たぬき', 'わたし')).toEqual([1]);
    expect(touched('にわとり', 'わに')).toEqual([]);
    expect(touched('かえる', 'くるみ')).toEqual([0, 1, 2]);
    expect(touched('てん', 'かかと')).toEqual([0]);
    expect(touched('てんとうむし', 'ばっぐ')).toEqual([0, 2]);
  });

  it('has a picture and a line for every animal', () => {
    expect(Object.keys(ART).sort()).toEqual([...ANIMALS].sort());
    expect(Object.keys(SAY).sort()).toEqual([...ANIMALS].sort());
    expect(Object.values(ART).join('')).not.toMatch(/undefined|NaN/);
  });
});

type Stage = [string, string, string, string];
describe('問題', () => {
  type Only = string[] | undefined;
  const all: (readonly [Stage, number, Only])[] = [
    ...CHAPTERS.flatMap((c) => c.stages.map((s) => [s as Stage, c.size, c.only as Only] as const)),
    ...DAILY.map((s) => [s as Stage, DAILY_SIZE, undefined] as const),
  ];

  // あとから来た動物を使えば短くなる問題。候補には出ないので、遊ぶ人には関係ない。
  const SHORTER: Record<string, string> = {
    'くるしみ くるみ': 'しまうま まむし', 'くるしみ みるく': 'かえる しまうま まむし', 'あしくび あくび': 'しまうま まむし',
    'こたつ つらら': 'かえる たこ こがら', 'あたま あくだま': 'たこ こがら らくだ', 'せーたー せーらー': 'たこ こがら',
    'つらね つらら': 'ねこ こがら', 'ひこうき ひらき': 'しまうま まむし こがら', 'おかね おから': 'ねこ こがら',
  };

  it('are each solved by their answer, and by nothing shorter among all the animals', () => {
    for (const [s, size, only] of all) {
      const g = build(s, size, only);
      expect(g.answer.reduce((w: string, a: string) => after(a, w) ?? '', g.word), s[0]).toBe(g.goal);
      expect(solve(g.word, g.goal, g.hand, g.steps)?.length, s[0]).toBe(g.steps);
      const best = solve(g.word, g.goal, ANIMALS, g.steps);
      const known = SHORTER[`${s[0]} ${s[1]}`];
      if (known) expect(best?.join(' '), s[0]).toBe(known);
      else expect(best?.length, s[0]).toBe(g.steps);
      expect(g.hand, s[0]).toHaveLength(size);
      expect(build(s, size, only)).toEqual(g);
    }
  });

  it('do not offer an animal that came after the ones in the answer', () => {
    const came = (a: string) => GROUPS.findIndex((g) => g.includes(a));
    for (const [s, size, only] of all) {
      const g = build(s, size, only);
      expect(Math.max(...g.hand.map(came)), s[0]).toBe(Math.max(...g.answer.map(came)));
      if (only) expect(g.hand.every((a) => only.includes(a)), s[0]).toBe(true);
    }
    // 出した日のまま: 今日の1問の1日目の候補。
    expect(build(DAILY[0] as Stage, DAILY_SIZE).hand).toEqual(['しまうま', 'かに', 'さい', 'ぞう', 'うさぎ', 'いか', 'うし']);
  });

  it('use every new animal at least twice', () => {
    const answers = all.map(([s]) => s[2].split(' '));
    for (const a of [...GROUPS[1], ...GROUPS[2]]) expect(answers.filter((x) => x.includes(a)).length, a).toBeGreaterThan(1);
  });

  it('keep the first 66 days in their place', () => {
    expect(DAILY[1][0]).toBe('しおから');
    expect(DAILY[65][0]).toBe('おかね');
    expect(DAILY.length).toBeGreaterThan(66);
  });

  it('end with a line whose hard words can be read', () => {
    for (const [s] of all) {
      const rest = s[3].replace(/\{([^{}|]+)\|([ぁ-ゖー]+)\}/g, (_, base: string) => {
        expect(base, s[3]).toMatch(/^\p{sc=Han}+$/u);
        return '';
      });
      expect(rest, s[3]).not.toMatch(/[{}|]/);
    }
    const line = (word: string) => all.find(([s]) => s[0] === word)![0][3];
    expect(line('さくら')).toBe('花見が、{海鮮丼|かいせんどん}になりました。');
    expect(line('さわら')).toContain('{八百屋|やおや}');
  });

  it('are all different', () => {
    expect(new Set(all.map(([s]) => `${s[0]}${s[1]}`)).size).toBe(all.length);
  });

  it('give one a day, in turn', () => {
    expect(dailyIndex('2026-12-23', 66)).toBe(0);
    expect(dailyIndex('2026-12-24', 66)).toBe(1);
    expect(dailyIndex('2027-02-27', 66)).toBe(0);
  });

  it('takes a name in kana only', () => {
    expect(hiragana(' サトウ ハルカ')).toBe('さとうはるか');
    for (const bad of ['佐藤', '', 'abc', 'あいうえおかきくけ']) expect(hiragana(bad), bad).toBe('');
  });
});
