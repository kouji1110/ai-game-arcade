import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { WORDS_MOST, dayStart, nextLine, parseMine, parseTecho, techoLetters, techoOver, techoRow, writtenBy } from '../src/lib/techo';
import { techoHtml } from '../src/lib/techo-html';

const days = parseTecho();
const at = (key: string, time: string) => Date.parse(`${key}T${time}:00+09:00`);

describe('とくになし、2冊め', () => {
  it('has a block for every day from 21 December to 31 January, with real weekdays, his line and hers', () => {
    expect(days).toHaveLength(42);
    days.forEach((d, i) => {
      expect(dayStart(d.key)).toBe(dayStart('2026-12-21') + i * 86_400_000);
      expect('日月火水木金土'[new Date(`${d.key}T00:00:00Z`).getUTCDay()], d.key).toBe(d.week);
      for (const who of ['he', 'she']) expect(d.lines.filter((l) => l.hand === who && l.upper), d.key).toHaveLength(1);
      expect(d.lines.map((l) => l.at), d.key).toEqual(d.lines.map((l) => l.at).toSorted((a, b) => a - b));
      for (const l of d.lines) expect(l.upper ?? 0, d.key).toBeLessThan(180);
    });
    expect(days.at(-1)!.key).toBe('2027-01-31');
  });
  it('shows no line before its minute', () => {
    const count = (now: number) => writtenBy(days, now).at(-1)!.lines.length;
    expect(count(at('2027-01-19', '05:00'))).toBe(0);
    expect(count(at('2027-01-19', '12:00'))).toBe(1);
    expect(count(at('2027-01-19', '20:10'))).toBe(2);
    expect(nextLine(days, at('2027-01-19', '12:00'))).toBe(at('2027-01-19', '20:10'));
    expect(nextLine(days, at('2027-02-01', '00:00'))).toBeUndefined();
    const noon = techoHtml(days, at('2027-01-19', '12:00'));
    expect(noon).toContain('まだ はかっていません');
    expect(noon).not.toContain('りくに 聞いた');
    expect(noon).toContain('is-blank');
    expect([techoOver(at('2027-01-31', '23:59')), techoOver(at('2027-02-01', '00:00'))]).toEqual([false, true]);
  });
  it('puts the reader beside them, as text only, and the clinic asks who that is', () => {
    const mine = { '2026-12-28': '<b>おもち</b>' };
    const html = techoHtml(days, at('2027-01-13', '12:00'), mine);
    expect(html).toContain('&#60;b&#62;おもち');
    expect(html).toContain('黒い字の方はどなた');
    expect(techoHtml(days, at('2027-01-13', '12:00'))).not.toContain('黒い字');
    expect(parseMine(JSON.stringify({ read: '2026-12-28', mine: { x: 'a', '2026-12-28': 'あ'.repeat(40) } })).mine).toEqual({ '2026-12-28': 'あ'.repeat(WORDS_MOST) });
    expect(parseMine('{')).toEqual({ read: '', mine: {} });
  });
  it('tells somebody who has read in it what was written since', () => {
    const raw = JSON.stringify({ read: '2026-12-28' });
    expect(techoRow(raw, at('2026-12-28', '20:00'))).toBeUndefined();
    expect(techoRow(null, at('2026-12-30', '20:00'))).toBeUndefined();
    expect(techoRow(raw, at('2026-12-30', '08:00'))).toEqual({ line: 'けさの夫は149/89', more: 'まだ見ていない日が2日ぶん', day: '2026-12-30' });
    expect(techoRow(raw, at('2026-12-30', '01:00'))?.line).toBe('12月29日の夫は147/88');
  });
  it('keeps what is still to come out of the text that is searched, and refuses a line it does not know', () => {
    const body = readFileSync('src/content/stories/tokuni-nashi-2.md', 'utf8').split('---')[2]!;
    const early = days.slice(0, 2).flatMap((d) => d.lines.map((l) => l.words)).join('\n');
    for (const line of body.trim().split(/\n+/)) expect(early).toContain(line);
    expect(techoLetters('riku')).toContain('ラ');
    expect(() => parseTecho('12/21 月\n？')).toThrow();
    expect(() => parseTecho('きのう')).toThrow();
  });
});
