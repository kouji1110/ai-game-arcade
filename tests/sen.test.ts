import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FURUHON } from '../src/lib/furuhon';
import { MOST_LINES, both, lendHash, lendText, lentRow, markOf, pack, parseCopies, parseHash, putCopy, returnText, sentencesIn, settle, unpack } from '../src/lib/sen';

const cut = (t: string) => sentencesIn(t).map(([a, b]) => t.slice(a, b));

describe('線を引いて、貸す', () => {
  it('cuts a paragraph into sentences, with the bracket that closes one', () => {
    expect(cut('　一つ。「二つ。三つ！」と言った。四つ')).toEqual(['一つ。', '「二つ。', '三つ！」', 'と言った。', '四つ']);
    expect(cut('……。')).toEqual([]);
  });

  it('sends lines as numbers and reads back only what it could have sent', () => {
    const a = [{ n: 40, h: 'zz', note: 2 }, { n: 3, h: '0a', note: 0 }];
    const b = [{ n: 3, h: '0a', note: 5 }];
    expect(unpack(pack(a)).map((l) => l.n)).toEqual([3, 40]);
    expect(parseHash(lendHash(a))).toEqual({ first: unpack(pack(a)) });
    // Given back: the lender's lines stand first.
    expect(parseHash(lendHash(b, a))).toEqual({ first: unpack(pack(a)), second: b });
    for (const bad of ['#sen=', '#sen=abc', '#sen=<b>', '#sen=030a9', '#x']) expect(parseHash(bad), bad).toBeUndefined();
    expect(unpack(pack(Array.from({ length: 90 }, (_, n) => ({ n, h: '00', note: 0 }))))).toHaveLength(MOST_LINES);
  });

  it('finds a sentence that has moved, and drops the line of one that was rewritten', () => {
    const marks = ['新しい。', 'あ。', 'い。'].map(markOf);
    expect(settle([{ n: 0, h: markOf('あ。'), note: 1 }, { n: 2, h: markOf('う。'), note: 0 }], marks)).toEqual([{ n: 1, h: markOf('あ。'), note: 1 }]);
    expect(both([{ n: 1, h: '', note: 0 }], [{ n: 1, h: '', note: 3 }, { n: 2, h: '', note: 0 }])).toEqual([1]);
  });

  it('keeps nothing of a book without lines, and survives what is not its own', () => {
    expect(putCopy({ a: { mine: '030a0' } }, 'a', { mine: '' })).toEqual({});
    expect(parseCopies('[1]')).toEqual({});
    expect(parseCopies('{"a":{"mine":3},"b":{"mine":"030a0","friend":"030a0","back":true}}')).toEqual({ b: { mine: '030a0', friend: '030a0', back: true } });
  });

  it('reminds of a book that was borrowed until it is read, and never of one that came back', () => {
    expect(lentRow('{"a":{"mine":"","friend":"030a0"}}', [])?.story).toBe('a');
    expect(lentRow('{"a":{"mine":"","friend":"030a0","fin":true},"b":{"mine":"030a0","friend":"030a0","back":true}}', [])).toBeUndefined();
  });

  it('never tells where a line stands in what is sent', () => {
    for (const t of [lendText('題', 3), returnText('題', 2, 1), returnText('題', 2, 0)]) expect(t).not.toMatch(/段落|行め|ページ/);
  });
});

describe('古本', () => {
  it.each(FURUHON)('$id: every line of the owner before still stands in the story, in its order', ({ id, lines, who, answer }) => {
    const text = readFileSync(`src/content/stories/${id}.md`, 'utf8').split('\n---\n').slice(1).join('\n');
    const words = text.split('\n').flatMap(cut);
    const at = lines.map(([l]) => words.findIndex((w) => w.includes(l)));
    expect(at.every((n) => n >= 0), String(at)).toBe(true);
    expect(at).toEqual(at.toSorted((a, b) => a - b));
    expect(new Set(at).size).toBe(at.length);
    expect(who[answer]).toBeTruthy();
  });
});
