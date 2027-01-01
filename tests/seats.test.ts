import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LOOKS, photoOf, places } from '../src/lib/seats-photo';
import { START, guestName, journeyOf, journeyPlan, journeyText, parseSeats, placeOf, planOf, seatsText } from '../src/lib/seats';

const drafts = parseSeats(readFileSync('src/content/stories/kido-san-no-seki.md', 'utf8').replace(/^---\n[\s\S]*?\n---\n/, ''));
const groom = new Set(Object.entries(START).filter(([t]) => t.startsWith('新郎')).flatMap(([, who]) => who.filter(Boolean)));

describe('木戸さんの席', () => {
  it('has nine drafts and the day itself, each with a plan, and somebody moves on each', () => {
    expect(drafts).toHaveLength(13);
    for (const d of drafts) {
      expect(planOf(d), d.no).not.toMatch(/NaN|undefined/);
      expect(d.moves.length, d.no).toBeGreaterThan(0);
      for (const m of d.moves) expect(m.from, `${d.no} ${m.who}`).not.toBe(m.to);
    }
  });
  it('counts the guests as the planner does', () => {
    const start = Object.values(START).flat().filter(Boolean);
    expect([groom.size, start.length - groom.size]).toEqual([15, 16]);
  });
  it('has everybody but the one behind the camera at the door in the end', () => {
    const last = drafts.at(-1)!;
    expect(last.seats.size).toBe(34);
    expect(last.seats.get('木戸')).toBe('高砂1');
    expect(last.moves).toHaveLength(33);
    // As many as the planner says, and no card lies on another.
    expect(last.said.some((x) => x.text.includes('33人'))).toBe(true);
    for (const d of drafts) {
      const at = [...d.seats.values()].map(placeOf);
      at.forEach((a, i) => at.slice(i + 1).forEach((b) => expect(Math.abs(a.x - b.x) >= 54 || Math.abs(a.y - b.y) >= 25, d.no).toBe(true)));
    }
  });
  it('has the same 33 in the photograph, each with a face that can be seen, and not the one who took it', () => {
    const last = drafts.at(-1)!;
    const at = places(last);
    expect(at.map((p) => p.who).sort()).toEqual([...last.seats.keys()].filter((w) => w !== '木戸').sort());
    expect(Object.keys(LOOKS)).toHaveLength(33);
    const svg = photoOf(last);
    expect(svg).not.toMatch(/NaN|undefined/);
    expect(svg.match(/data-who/g)).toHaveLength(33);
    for (const p of at) expect(p.x > 20 && p.x < 700, p.who).toBe(true);
    at.forEach((a, i) => at.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.y - b.y), `${a.who} ${b.who}`).toBeGreaterThan(36)));
  });
  it('can tell for everybody in the photograph which chair they came from, and for him who took it', () => {
    const last = drafts.at(-1)!;
    const before = drafts.at(-2)!;
    const names = [...last.seats.keys()].map((w) => guestName(last, w));
    expect(new Set(names).size).toBe(34);
    for (const who of last.seats.keys()) {
      const stops = journeyOf(drafts, who);
      expect(stops.at(-1), who).toBe(before.seats.get(who));
      expect(journeyPlan(stops, who), who).not.toMatch(/NaN|undefined/);
    }
    // He goes to five tables, the front one last; the groom begins there and ends beside the door.
    expect(journeyText(journeyOf(drafts, '木戸')).split(' → ')).toHaveLength(5);
    expect(journeyText(journeyOf(drafts, '木戸'))).toMatch(/新郎の席$/);
    expect(journeyText(journeyOf(drafts, '遠山'))).toMatch(/^新郎の席 .* 出口のわき$/);
    expect(journeyText(journeyOf(drafts, '沢'))).toBe('ずっと新郎上司の席');
  });
  it('lets him want one place only, and say why with his last words', () => {
    const said = drafts.flatMap((d) => d.said).filter((x) => x.who === '木戸').map((x) => x.text);
    expect(said.filter((x) => x.startsWith('ここがいいです。'))).toHaveLength(2);
    expect(said.at(-1)).toContain('いすの高さ');
  });
  it('leaves the words without their marks', () => {
    expect(seatsText('## 第1稿　4月12日　40分\n\n木戸: どこでもいいです。\n\n直し: 木戸 → 高砂').trim()).toBe('第1稿　4月12日　40分\n\nどこでもいいです。');
    expect(() => parseSeats('動きます。')).toThrow();
  });
});
