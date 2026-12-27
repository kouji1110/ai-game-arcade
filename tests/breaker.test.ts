import { describe, expect, it } from 'vitest';
import { ownOf, wattsOf, DEVICES, ROOM_AMP, SCENES, deviceOf, plan, planText, roomLoad, sooner, stopOne, total, trip, type House, type Job } from '../src/lib/breaker';

const home: House = { amp: 30, rangeAlone: false };
const job = (id: string): Job => ({ id, min: deviceOf(id).min! });

describe('いま押したらブレーカーは落ちる？', () => {
  it('adds up what is running and says which breaker goes', () => {
    expect(total(['reizoko', 'kettle'])).toBe(16);
    expect(trip(['reizoko', 'kettle'], home)).toBeNull();
    expect(trip(['reizoko', 'eakon', 'kotatsu', 'range'], home)).toEqual({ where: 'ie', load: 30.6, limit: 30 });
    // The house has room, the kitchen has not.
    expect(trip(['range', 'kettle'], { ...home, amp: 60 })).toEqual({ where: 'daidokoro', load: 27, limit: ROOM_AMP });
    expect(trip(['range', 'kettle'], { amp: 60, rangeAlone: true })).toBeNull();
    expect(roomLoad(['eakon', 'kotatsu'], 'ima', home)).toBe(5);
  });

  it('reckons with the labels at home where somebody has copied them', () => {
    expect(['1200', '１２００Ｗ', '1,200 w', '', '0', '9000', 'abc'].map(wattsOf)).toEqual([1200, 1200, 1200, null, null, null, null]);
    expect(ownOf('{"kettle":900,"range":"x","tv":1,"nobody":500}')).toEqual({ kettle: 900 });
    expect(ownOf('[broken')).toEqual({});
    expect(ownOf(null)).toEqual({});
    const small = { ...home, amp: 60, own: { kettle: 4.5 } };
    expect(total(['reizoko', 'kettle'], small)).toBe(8.5);
    expect(trip(['range', 'kettle'], small)).toBeNull();
    expect(plan([job('range'), job('kettle')], [], small)!.length).toBe(5);
    expect(plan([job('range'), job('kettle')], [], { ...home, amp: 60 })!.length).toBe(10);
  });

  it('names what is enough to switch off, never the refrigerator', () => {
    const on = ['reizoko', 'eakon', 'kotatsu', 'tv', 'range'];
    expect(trip(on, home)).not.toBeNull();
    const names = stopOne(on, home).map((d) => d.id);
    expect(names[0]).toBe('kotatsu');
    expect(names).not.toContain('reizoko');
  });

  it('begins every scene with the lights on, and with something that would put them out', () => {
    for (const s of SCENES) {
      const h = { amp: s.amp, rangeAlone: false };
      expect(trip(s.on, h), s.name).toBeNull();
      const off = DEVICES.filter((d) => !s.on.includes(d.id));
      expect(off.some((d) => trip([...s.on, d.id], h)) && off.some((d) => !trip([...s.on, d.id], h)), s.name).toBe(true);
    }
  });

  it('finds an order in which nothing goes dark, and shorter than one by one when it can', () => {
    const jobs = ['suihan', 'range', 'kettle', 'toaster', 'dryer'].map(job);
    const stay = ['reizoko', 'eakon', 'tv'];
    const h = { amp: 40, rangeAlone: true };
    const p = plan(jobs, stay, h)!;
    expect(p.off).toEqual([]);
    expect(p.length).toBeLessThan(p.slow);
    expect(p.steps.flatMap((s) => s.begin).toSorted()).toEqual(jobs.map((j) => j.id).toSorted());
    for (let t = 0; t < p.length; t++) {
      const running = p.steps.flatMap((s) => s.begin.filter((id) => s.at <= t && t < s.at + deviceOf(id).min!));
      expect(trip([...stay, ...running], h), `minute ${t}`).toBeNull();
    }
    for (const s of p.steps.slice(1)) expect(s.after.length).toBeGreaterThan(0);
    expect(planText(p, h)).toContain('が止まったら');
  });

  it('asks for the least to be switched off when a small house has no room for even one thing', () => {
    const p = plan([job('range')], ['reizoko', 'kotatsu', 'moufu'], { amp: 20, rangeAlone: false })!;
    expect(p.off).toEqual(['kotatsu']);
    expect(plan([], ['reizoko'], home)).toBeNull();
  });

  it('says which one thing to switch off when that saves time', () => {
    const jobs = ['suihan', 'dryer'].map(job);
    const stay = ['reizoko', 'eakon', 'kotatsu', 'tv'];
    const p = plan(jobs, stay, home)!;
    expect(p.length).toBe(60);
    expect(sooner(jobs, stay, home, p)).toBeNull();
    const less = ['reizoko', 'eakon'];
    const q = plan(jobs, less, home)!;
    expect(sooner(jobs, less, home, q)).toEqual({ off: 'eakon', length: 50 });
  });

  it('manages every job there is', () => {
    const jobs = DEVICES.filter((d) => d.min).map((d) => job(d.id));
    const p = plan(jobs, ['reizoko'], { amp: 60, rangeAlone: false })!;
    expect(p.steps.flatMap((s) => s.begin)).toHaveLength(jobs.length);
  });
});
