import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LONG, RETRACT, SHOWN, STAGES, STICKER, preview } from '../public/play/kidoku-tsukezu/stages.js';

/** What a hurried reader looks for: the word of each answer. null: no word in the talk stands for it. */
const WORDS: (RegExp | null)[][] = [
  [/10時/, /17時/, /来なくて/],
  [/302/, /A/, /B/],
  [/焼き鳥/, /お好み焼き|粉もの/, /カレー/],
  [/寿司/, /唐揚げ/, /ピザ/],
  [/14時/, /15時/, /18時/],
];
const seen = (i: number) => STAGES[i]!.msgs.map((m) => preview(m[1] as string));
/** Which answer is named in a line; the last one when there are several. */
const named = (i: number, text: string) => {
  let best = -1;
  let at = -1;
  WORDS[i]!.forEach((w, k) => {
    for (const m of w ? text.matchAll(new RegExp(w, 'g')) : []) if (m.index >= at) [at, best] = [m.index, k];
  });
  return best;
};

describe('既読をつけずに', () => {
  it('has six stories with one answer of three, and marks what decided it', () => {
    expect(STAGES).toHaveLength(6);
    for (const st of STAGES) {
      expect(st.choices).toHaveLength(3);
      expect(st.choices[st.answer]).toBeTruthy();
      expect(st.msgs.some((m) => m.includes(true as never)), st.title).toBe(true);
      expect(st.msgs.length).toBeGreaterThan(SHOWN);
      for (const m of st.msgs) expect(m[1], st.title).toBeTruthy();
    }
    expect(new Set(STAGES.map((st) => st.answer)).size).toBe(3); // not always the same place
  });

  it('is not solved by the last line, nor by the word that comes last or most often, from the second story on', () => {
    for (let i = 1; i < 5; i++) {
      const st = STAGES[i]!;
      const lines = seen(i);
      const last = named(i, lines.at(-1)!);
      expect(last, `${st.title}: last line`).not.toBe(st.answer);
      const names = lines.map((t) => named(i, t)).filter((k) => k >= 0);
      expect(names.at(-1), `${st.title}: last word`).not.toBe(st.answer);
      const count = [0, 1, 2].map((k) => lines.join('\n').match(new RegExp(WORDS[i]![k]!, 'g'))?.length ?? 0);
      expect(count[st.answer], `${st.title}: most often (${count})`).toBeLessThan(Math.max(...count));
      // Nor does the answer stand in what is left on the screen when the question comes
      expect(WORDS[i]![st.answer]!.test(lines.slice(-SHOWN).join('\n')), st.title).toBe(false);
    }
  });

  it('can be solved from what is shown: the lines that decide it are not cut off where it matters', () => {
    const has = (i: number, ...parts: string[]) => parts.forEach((p) => expect(seen(i).join('\n'), STAGES[i]!.title).toContain(p));
    has(0, '朝の10時もひとり足りない', 'ハルさん、朝お願いできる？');
    has(1, '302教室が工…', 'AとBがある', 'Aは、だれでも使える自習用');
    has(2, '駅前の焼き鳥は？', 'あそこ土曜は休み', 'カレー屋、先月で閉めた', '土曜休みは去年まで', '予約した');
    has(3, '寿司屋に着いた。となりの唐揚げ屋', '寿司屋、今日は休み', 'となりに並ぶ');
    has(4, '10時から14時に変更', '会議が1時間うしろ', '飲みは18時');
    has(5, 'ケーキは、もう頼んである');
    // …and what is cut off is the very word
    expect(seen(1)[0]).not.toContain('図書館');
    expect(seen(4).join('')).not.toContain('15時');
    expect(seen(5)[0]).toBe('話があります。落ち着いて読んでね。じつは…');
  });

  it('uses every trick of a real group: corrections, a withdrawal, the wrong person, a cut-off word', () => {
    const all = STAGES.slice(1, 5).flatMap((st) => st.msgs as unknown[][]);
    expect(all.some((m) => m[1] === RETRACT)).toBe(true);
    expect(all.filter((m) => m[1] === STICKER).length).toBeGreaterThan(8);
    expect(all.some((m) => Array.from(m[1] as string).length > LONG)).toBe(true);
    // 森 is in both groups, and sends one line to the wrong one
    expect(new Set((STAGES[4]!.msgs as unknown[][]).filter((m) => m[0] === '森').map((m) => m[2])).size).toBe(2);
  });

  it('keeps the letter of the mother', () => {
    expect(STAGES[5]!.msgs[0]![1]).toContain('六十歳で大学に受かりました');
    expect(STAGES[5]!.final).toBe(true);
  });

  it('does not let a finger that hurries the notifications press an answer', () => {
    const page = readFileSync(new URL('../public/play/kidoku-tsukezu/index.html', import.meta.url), 'utf8');
    expect(page).toMatch(/offer\(chs\)/);
    expect(page).toMatch(/answered \|\| !ready/);
  });
});
