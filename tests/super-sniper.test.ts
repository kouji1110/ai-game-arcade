import { describe, expect, it } from 'vitest';
import { hidden, judge, mask, tray } from '../public/play/super-sniper/logic.js';
import { SCENES } from '../public/play/super-sniper/scenes.js';

type Word = { id: string; word: string };

describe('スーパーにスナイパー', () => {
  it('every word shows an open letter, and what it names stands in the picture', () => {
    for (const s of SCENES)
      for (const w of s.words as Word[]) {
        expect(mask(w.word, s.open), w.word).not.toBe('○'.repeat([...w.word].length));
        expect(s.svg, w.word).toContain(`data-id="${w.id}"`);
      }
  });
  it('whatever can be pressed says something, and nothing pressed names an answer', () => {
    for (const s of SCENES) {
      const others: Record<string, string> = s.others;
      for (const id of new Set([...s.svg.matchAll(/data-id="([^"]+)"/g)].map((m) => m[1]!))) {
        const w = s.words.find((v) => v.id === id);
        expect(w?.hint ?? others[id], `${s.id}/${id}`).toBeTruthy();
        if (w) expect(w.hint).not.toContain(w.word);
      }
    }
  });
  it('the letters are spent exactly, whichever card of one shape is filled first', () => {
    for (const s of SCENES) {
      const left = tray(s);
      const found: string[] = [];
      for (const w of [...s.words].reverse() as Word[]) {
        for (const c of hidden(w.word, s.open)) left.splice(left.indexOf(c), 1);
        const r = judge(s, found, w.word);
        expect(r.kind, w.word).toBe('ok');
        found.push(r.id!);
      }
      expect(left.sort()).toEqual(hidden(s.last.word, s.open).sort());
      expect(judge(s, found, s.last.word)).toEqual({ kind: 'ok', id: s.last.id });
    }
  });
  it('a word written twice is told so: the letters stay until everything is found', () => {
    for (const s of SCENES) {
      const w = (s.words as Word[]).find((a) => (s.words as Word[]).filter((b) => b.word === a.word).length === 1)!;
      expect(judge(s, [w.id], w.word).kind).toBe('again');
    }
  });
  it('the last word said too early is only answered; a word with an answer of its own can really be written', () => {
    for (const s of SCENES) {
      expect(judge(s, [], s.last.word)).toEqual({ kind: 'early', say: s.last.early });
      const shapes = new Set([...s.words, s.last].map((w) => mask(w.word, s.open)));
      for (const t of Object.keys(s.said)) {
        expect(judge(s, [], t).kind).toBe('said');
        expect(shapes.has(mask(t, s.open)), t).toBe(true);
        const left = tray(s);
        for (const c of hidden(t, s.open)) {
          expect(left, t).toContain(c);
          left.splice(left.indexOf(c), 1);
        }
      }
    }
  });
});
