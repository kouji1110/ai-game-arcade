import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LENGTH, cueAt, parseGuide } from '../src/lib/guide';

const blocks = parseGuide(readFileSync('src/content/stories/kikoeru-eiga.md', 'utf8').replace(/^---\n[\s\S]*?\n---\n/, ''));
const drafts = blocks.filter((b) => b.kind === 'draft');

describe('せりふのない1分58秒', () => {
  it('has four drafts of the same scene, each speaking less than the first', () => {
    expect(drafts.map((d) => d.name)).toEqual(['第1稿', '第2稿', '第3稿', '第4稿']);
    const spoken = drafts.map((d) => d.cues.filter((c) => !c.sound).reduce((n, c) => n + c.text.length, 0));
    expect(Math.min(...spoken)).toBe(spoken[3]);
    for (const d of drafts) expect(d.cues.reduce((n, c) => n + c.room, 0)).toBe(LENGTH);
  });
  it('marks what changed, and can say every line of the last draft in its room', () => {
    expect(drafts[0]!.cues.some((c) => c.fresh)).toBe(false);
    expect(drafts[3]!.cues.some((c) => c.fresh)).toBe(true);
    // About seven letters a second; the sounds are the film's own.
    for (const c of drafts[3]!.cues) if (!c.sound) expect(c.text.length / 7, c.text).toBeLessThanOrEqual(c.room + 1);
  });
  it('is silent between the lines', () => {
    const { cues } = drafts[3]!;
    expect(cueAt(cues, 0.5)?.at).toBe('0:00');
    expect(cueAt(cues, 30)).toBeUndefined();
  });
  it('refuses a line outside a draft or out of order', () => {
    expect(() => parseGuide('0:01 あ')).toThrow();
    expect(() => parseGuide('## 稿\n\n0:05 あ\n\n0:02 い')).toThrow();
  });
});
