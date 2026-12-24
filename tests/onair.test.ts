import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FARTHEST, RUNNERS, onAirText, parseOnAir } from '../src/lib/onair';

const minutes = parseOnAir(readFileSync('src/content/stories/maiku-haittemasu.md', 'utf8').replace(/^---\n[\s\S]*?\n---\n/, ''));
const lines = minutes.flatMap((m) => m.lines.map((l) => ({ ...l, at: m.at })));

describe('a story out of a loudspeaker', () => {
  it('takes voices, sounds and the town apart, and refuses a line nobody says', () => {
    expect(parseOnAir('## 5:00\n\n係: 切った？\n\n音: ぷつ。\n\n肉屋 400: 手を止めた。')).toEqual([
      { at: '5:00', lines: [{ kind: 'voice', who: 'kakari', far: false, text: '切った？' }, { kind: 'sound', text: 'ぷつ。', lamp: 'off' }, { kind: 'town', who: '肉屋', metres: 400, text: '手を止めた。' }] },
    ]);
    expect(() => parseOnAir('係: 切った？')).toThrow();
    expect(() => parseOnAir('## 5:00\n\n切った？')).toThrow();
    expect(onAirText('## 5:00\n\n肉屋 400: 手を止めた。').trim()).toBe('手を止めた。');
  });
  it('マイク、入ってます: everybody on the road is known, only ever comes nearer, and all of them arrive', () => {
    const last = new Map<string, number>();
    for (const l of lines) {
      if (l.kind !== 'town' || l.metres === undefined) continue;
      expect(RUNNERS.map((r) => r.who), l.text).toContain(l.who);
      expect(l.metres, `${l.at} ${l.who}`).toBeLessThanOrEqual(last.get(l.who) ?? FARTHEST);
      last.set(l.who, l.metres);
    }
    expect(RUNNERS.filter((r) => last.get(r.who) !== 0)).toEqual([]);
    expect(RUNNERS.reduce((n, r) => n + r.n, 0)).toBe(21); // the twenty of the corridor, and the one they wait for
  });
});
