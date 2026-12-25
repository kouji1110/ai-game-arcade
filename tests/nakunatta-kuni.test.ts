import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';

/** 「なくなった国の切手帳」: what happened to a country decides what can happen next. */
const world: Record<string, any> = {};
vm.runInContext(readFileSync(join(import.meta.dirname, '../public/art/nakunatta-kuni/history.js'), 'utf8'), vm.createContext(world));
const make = vm.runInContext('KUNI.make', world as vm.Context);
const lands: any[] = Array.from({ length: 1500 }, (_, i) => make(i * 6 + 1));
const at = (k: any, title: RegExp) => k.stamps.findIndex((s: any) => title.test(s.title));

describe('なくなった国の切手帳', () => {
  it('gives the same country for the same number, twelve stamps in the order of the years', () => {
    expect(make(42)).toEqual(make(42));
    for (const k of lands) {
      expect(k.stamps).toHaveLength(12);
      k.stamps.forEach((s: any, i: number) => {
        if (i) expect(s.year).toBeGreaterThanOrEqual(k.stamps[i - 1].year);
        expect(s.note.length).toBeLessThanOrEqual(60);
        expect(s.title.length).toBeLessThanOrEqual(8);
        expect(s.note).not.toMatch(/undefined|NaN/);
        expect(Number.isInteger(s.value) && s.value > 0).toBe(true);
      });
      expect(k.neighbour).not.toBe(k.name);
    }
  });

  it('lets nothing happen before its cause', () => {
    for (const k of lands) {
      const order = (a: RegExp, b: RegExp) => { if (at(k, b) >= 0) { expect(at(k, a), `${k.number} ${b}`).toBeGreaterThanOrEqual(0); expect(at(k, a)).toBeLessThan(at(k, b)); } };
      order(/を建てる$/, /^完成$/);
      order(/^完成$/, /^直す工事$/);
      order(/^直す工事$/, /^横になる$/);
      order(/^値上げ$/, /^また値上げ$/);
      order(/^また値上げ$/, /^0を消す$/);
      order(/^王をやめる$/, /^選挙$/);
      order(/^お別れ$/, /^(小さな王|つぎの人)$/);
      order(/^さかさま$/, /^もう1度$/);
      for (const s of k.stamps) if (s.upside && at(k, /^値上げ$/) >= 0 && at(k, /^値上げ$/) < s.no - 1 && at(k, /^0を消す$/) < 0) expect(s.value).toBeGreaterThanOrEqual(100);
      const wrong = at(k, /^刷りまちがい$/);
      if (wrong >= 0) for (const s of k.stamps.slice(wrong, 11)) if (!s.over.length) expect(s.name.startsWith(k.now), `${k.number} ${s.title}`).toBe(true);
    }
  });

  it('ends countries in many ways, always with a postmark', () => {
    expect(new Set(lands.map((k) => k.end)).size).toBe(13);
    // 国がなくなっても、だれも引っこさない終わり方。原因は、かならず前に起きている
    const cause: Record<string, RegExp> = { chijimu: /^国の旗$/, yukidoke: /^大雪$/, onaji: /^国の時間$/ };
    for (const k of lands) if (cause[k.end]) expect(at(k, cause[k.end]), `${k.number} ${k.end}`).toBeGreaterThanOrEqual(0);
    expect(lands.filter((k) => k.end in cause || k.end === 'wasure').length / lands.length).toBeGreaterThan(0.35);
    for (const k of lands) expect(k.stamps[11].mark).toBeTruthy();
  });
});

describe('暮らしのできごと', () => {
  it('begins a flag, a song, a school and the fireworks before they go on, and keeps neighbours apart', () => {
    const pairs: [RegExp, RegExp][] = [[/^国の旗$/, /^新しい旗$/], [/^国の歌$/, /^歌いおわる$/], [/^学校$/, /^卒業$/], [/^\d+年のお祝い$/, /^つぎのお祝い$/]];
    for (const k of lands) for (const [a, b] of pairs) if (at(k, b) >= 0) expect(at(k, a) >= 0 && at(k, a) < at(k, b), `${k.number} ${b}`).toBe(true);
    // 2つの国を続けて見たとき、まん中の9枚のうち同じ話は、平均で3枚より少ない
    const titles = (k: any) => new Set(k.stamps.slice(2, 11).map((s: any) => s.title.replace(/\d+年/, '')));
    const same = lands.slice(1).map((k, i) => [...titles(k)].filter((t) => titles(lands[i]).has(t)).length);
    expect(same.reduce((x, y) => x + y, 0) / same.length).toBeLessThan(3);
  });
});
