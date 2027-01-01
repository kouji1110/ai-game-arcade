import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DEAD_FROM, STOPS, countOf, liftAt, liftWords, parseBoard, parseRead } from '../src/lib/board';
import { boardHtml } from '../src/lib/board-html';
import { dayStart, nextLine } from '../src/lib/techo';

const days = parseBoard();
const at = (when: string) => Date.parse(`2027-${when}+09:00`);
const dayOf = (ms: number) => new Date(ms + 9 * 3_600_000).toISOString().slice(0, 10);

describe('本日、止まった回数', () => {
  it('has every day from 1 February to 1 March, with real weekdays and the lines in order', () => {
    expect(days).toHaveLength(29);
    days.forEach((d, i) => {
      expect(dayStart(d.key)).toBe(dayStart('2027-02-01') + i * 86_400_000);
      expect('日月火水木金土'[new Date(`${d.key}T00:00:00Z`).getUTCDay()], d.key).toBe(d.week);
      expect(d.lines.map((l) => l.at), d.key).toEqual(d.lines.map((l) => l.at).toSorted((a, b) => a - b));
    });
  });
  it('counts at nine every evening as often as the lift really stood still', () => {
    for (const d of days.slice(0, -1)) {
      const evening = d.lines.filter((l) => l.pen === 'black' && countOf(l.words));
      expect(evening.map((l) => l.time), d.key).toEqual(['21:00']);
      expect(countOf(evening[0]!.words)!.n, d.key).toBe(STOPS.filter((s) => dayOf(s.from) === d.key).length);
    }
  });
  it('lets the lift stand still to the second as 土屋 has measured it', () => {
    const said = days.flatMap((d) => d.lines).filter((l) => l.pen === 'blue').map((l) => l.words).join('\n');
    for (const s of STOPS) {
      const sec = (s.to - s.from) / 1000;
      const [h, m, r] = [Math.floor(sec / 3600), Math.floor(sec / 60) % 60, sec % 60];
      expect(said).toContain(`${h ? `${h}時間` : ''}${m}分${r}秒`);
      expect(liftAt(s.from + 1000)).toEqual({ at: s.at, state: 'stuck' });
      expect(liftAt(s.to).state).not.toBe('stuck');
    }
    expect(liftWords(liftAt(at('02-28T14:00:00')))).toBe('4階と5階の間');
    expect(liftAt(DEAD_FROM).state).toBe('dead');
  });
  it('moves one floor at a time, between the first and the eighth', () => {
    for (let t = at('02-17T23:00:00'); t < at('02-17T23:30:00'); t += 500) {
      const [a, b] = [liftAt(t).at, liftAt(t + 500).at];
      expect(Math.abs(a - b)).toBeLessThanOrEqual(1);
      expect(a).toBeGreaterThanOrEqual(1);
      expect(a).toBeLessThanOrEqual(8);
    }
  });
  it('shows no line before its minute, and keeps what is to come out of the text that is searched', () => {
    const noon = boardHtml(days, at('02-03T18:40:00'));
    expect(noon).toContain('知らない人と');
    expect(noon).not.toContain('604の妻');
    expect(boardHtml(days, at('01-31T12:00:00'))).toBe('');
    expect(nextLine(days, at('01-31T12:00:00'))).toBe(at('02-01T21:00:00'));
    const body = readFileSync('src/content/stories/honjitsu-tomatta.md', 'utf8');
    for (const l of days.flatMap((d) => d.lines)) expect(body).not.toContain(l.words);
    expect([parseRead('2027-02-03'), parseRead('<b>'), parseRead(null)]).toEqual(['2027-02-03', '', '']);
    expect(() => parseBoard('きのう')).toThrow();
    expect(() => parseBoard('2/1 月\n？')).toThrow();
  });
});
