import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { climbed, litFloor, parseFloors } from '../src/lib/stairs';
import { storyLength } from '../src/lib/stories';

const dir = 'src/content/stories/';

describe('a story on a staircase', () => {
  it('takes floors and lines apart, and turns both round for the climb', () => {
    const floors = parseFloors('## 2階\n\nあ\n\nい\n\n## 踊り場\n\nう\n\n## 1階\n\nえ\n');
    expect(floors).toEqual([
      { name: '2階', number: 2, lines: ['あ', 'い'] },
      { name: '踊り場', lines: ['う'] },
      { name: '1階', number: 1, lines: ['え'] },
    ]);
    expect(climbed(floors).flatMap((f) => f.lines)).toEqual(['え', 'う', 'い', 'あ']);
    expect(() => parseFloors('あ\n\n## 1階')).toThrow();
  });

  it('lights the floor the reader is on, and the nearest one at either end', () => {
    const boxes = [{ top: 100, bottom: 300 }, { top: 300, bottom: 500 }];
    expect([0, 100, 299, 300, 900].map((y) => litFloor(boxes, y))).toEqual([0, 0, 0, 1, 1]);
    expect(litFloor([], 10)).toBe(-1);
  });

  it('is counted as read twice', () => {
    const body = `## 1階\n\n${'あ'.repeat(1500)}`;
    expect(storyLength({ body, data: { stairs: {} } }).minutes).toBeGreaterThan(storyLength({ body, data: {} }).minutes);
    expect(storyLength({ body, data: { stairs: {} } }).amount).toContain('2回');
  });

  it('十二階から、十二階まで has every floor once, and no word that only one of the two people could say', () => {
    const file = readdirSync(dir).find((f) => f === 'juunikai-kara.md')!;
    const floors = parseFloors(readFileSync(dir + file, 'utf8').replace(/^---\n[\s\S]*?\n---\n/, ''));
    expect(floors.map((f) => f.number ?? 0)).toEqual([12, 11, 10, 9, 8, 7, 6, 0, 5, 4, 3, 2, 1]);
    const text = floors.flatMap((f) => f.lines).join('');
    expect(text).not.toMatch(/おりる|おりた|のぼる|のぼった|出ていく|引っ越してきた/);
    // Whoever goes down hears the other below before they meet and above afterwards; whoever climbs, the other way round.
    const line = (n: number) => floors.find((f) => f.number === n)!.lines.join('');
    expect(line(6)).toMatch(/^下のほうで、足音/);
    expect(line(5)).toMatch(/^上のほうで、足音/);
  });
});
