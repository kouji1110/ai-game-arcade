import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { changeOf, chakushinText, parseChakushin, skyAt } from '../src/lib/chakushin';

const calls = parseChakushin(readFileSync('src/content/stories/haha-chigau-hito.md', 'utf8').replace(/^---\n[\s\S]*?\n---\n/, ''));

describe('母（ちがう人）', () => {
  it('calls in order, and only the last call has no end', () => {
    const at = calls.map((c) => { const [y, m, d] = c.day.match(/\d+/g)!.map(Number); const [h, min] = c.time.split(':').map(Number); return Date.UTC(y!, m! - 1, d, h, min); });
    expect(at).toEqual(at.toSorted((a, b) => a - b));
    expect(calls.map((c) => c.open).indexOf(true)).toBe(calls.length - 1);
    for (const c of calls) expect(c.what, c.day).toMatch(/^(\d+分|こちらから( \d+分)?|不在着信|通話中)$/);
  });
  it('shows the name the owner last wrote', () => {
    expect(() => parseChakushin('## 母　2020年1月1日　1:00　1分\n名前: 父\n## 母　2020年1月2日　1:00　1分')).toThrow('父');
  });
  it('knows what is rubbed out of a name', () => {
    expect(changeOf('母', '母（病院）')).toEqual({ stays: '母', goes: '', comes: '（病院）' });
    expect(changeOf('母（急ぎでない）', '母（出なくていい）')).toEqual({ stays: '母', goes: '（急ぎでない）', comes: '（出なくていい）' });
    expect(changeOf('母（病院）', '母')).toEqual({ stays: '母', goes: '（病院）', comes: '' });
    expect(changeOf('母（ちがう人）', '堀内さん')).toEqual({ stays: '', goes: '母（ちがう人）', comes: '堀内さん' });
  });
  it('has the sky of the hour, and words without marks', () => {
    expect(['02:38', '12:41', '19:06', '21:14'].map(skyAt)).toEqual(['deep', 'day', 'dusk', 'night']);
    expect(chakushinText('## 母　x\n名前: 父')).toBe('母　x\n父');
  });
});
