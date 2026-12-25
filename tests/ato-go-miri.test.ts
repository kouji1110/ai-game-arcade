import { describe, expect, it } from 'vitest';
import { cut, judge, lineAt, open, rootY, shown, sway, SNEEZE } from '../public/play/ato-go-miri/logic.js';
import { FRIENDS, SAID, STAGES } from '../public/play/ato-go-miri/stages.js';

type Stage = (typeof STAGES)[number];
const lined = STAGES.filter((s) => s.line);
/** A hand that follows a height, two millimetres unsteady. */
function stroke(g: ReturnType<typeof open>, y: (x: number) => number, shake = 1.6) {
  let a = { x: -72, y: y(-72) };
  for (let x = -70; x <= 72; x += 2) {
    const b = { x, y: y(x) + shake * Math.sin(x * 0.21) };
    cut(g, a, b);
    a = b;
  }
}
const wetten = (g: ReturnType<typeof open>, wet = 1) => ((g.wet = wet), g);
/** Cuts a good deal below the line, looks at it dry, and takes off what is still too long: more where the hair is longer when wet. */
function careful(stage: Stage) {
  const g = wetten(open(stage), stage.s ? 1 : 0);
  const line = (x: number) => lineAt(stage, x)!;
  if (!stage.s) return stroke(g, line), judge(g);
  stroke(g, (x) => line(x) + 24);
  for (let k = 1; k <= stage.dries!; k++) {
    // Seen dry: how far each place still hangs below the line, and how far it is from wet to dry.
    const see = g.locks.map((l) => ({ x: l.x, over: rootY(l.x) + shown(l, 0) - line(l.x), wet: rootY(l.x) + l.len }));
    const near = (x: number) => see.reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a));
    stroke(g, (x) => (near(x).over > 1.5 ? near(x).wet - near(x).over : 200), 1.2);
  }
  return judge(g);
}
describe('あと5ミリだけ切る', () => {
  it('can be cut to the line by somebody who looks at it dry first', () => {
    for (const s of lined) expect(careful(s).grade, `${s.id} ${careful(s).off}`).toBeGreaterThanOrEqual(2);
  });
  it('comes out too short when wet hair is cut along the line', () => {
    for (const s of lined.filter((q) => q.s && q.id !== 'musume')) {
      const g = wetten(open(s));
      stroke(g, (x) => lineAt(s, x)!);
      expect(judge(g).grade, `${s.id} ${judge(g).off}`).toBeLessThan(2);
      expect(judge(g).mean).toBeLessThan(0);
    }
  });
  it('lets each of the five customers be pleased only by somebody who looks at it dry', () => {
    for (const s of FRIENDS as unknown as Stage[]) {
      const once = wetten(open(s));
      stroke(once, (x) => lineAt(s, x)!);
      expect(judge(once).grade, `${s.id} ${judge(once).off}`).toBeLessThan(2);
      expect(careful(s).grade, `${s.id} ${careful(s).off}`).toBeGreaterThanOrEqual(2);
    }
  });
  it('never gives hair back', () => {
    const g = wetten(open(STAGES[1]!));
    stroke(g, () => 60);
    const before = g.locks.map((l) => l.len);
    stroke(g, () => 75);
    expect(g.locks.map((l) => l.len)).toEqual(before);
  });
  it('says what is really there', () => {
    const shape = (f: (g: ReturnType<typeof open>) => void) => {
      const g = open(STAGES[0]!);
      f(g);
      return judge(g).shape;
    };
    expect(shape(() => {})).toBe('long');
    expect(shape((g) => stroke(g, () => 52))).toBe('good');
    expect(shape((g) => stroke(g, () => 30))).toBe('bald');
    expect(shape((g) => stroke(g, () => 44))).toBe('short');
    expect(shape((g) => stroke(g, (x) => 52 + x * 0.2))).toBe('slant');
    expect(shape((g) => stroke(g, (x) => (Math.abs(x - 10) < 8 ? 34 : 52)))).toBe('window');
    expect(shape((g) => stroke(g, (x) => (Math.abs(x - 10) < 5 ? 200 : 52)))).toBe('left');
    expect(shape((g) => stroke(g, (x) => 52 + 9 * Math.sin(x * 0.5)))).toBe('saw');
    for (const k of ['long', 'good', 'bald', 'short', 'slant', 'window', 'left', 'saw', 'more']) expect(SAID).toHaveProperty(k);
  });
  it('warns before every sneeze', () => {
    const s = STAGES.find((q) => q.twist === 'sneeze')!;
    expect(SNEEZE.go - SNEEZE.sign).toBeGreaterThan(0.9);
    expect(sway(s, SNEEZE.sign + 0.1).sign).toBe(true);
    expect(sway(s, (SNEEZE.go + SNEEZE.end) / 2).y).toBeGreaterThan(20);
  });
});
