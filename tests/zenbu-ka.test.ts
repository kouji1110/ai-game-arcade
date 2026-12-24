import { existsSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CARDS } from '../public/play/zenbu-ka/words.js';
import { AT } from '../public/play/zenbu-ka/voice.js';
import { ids } from '../public/play/zenbu-ka/art.js';
import * as L from '../public/play/zenbu-ka/logic.js';
import { PLAYERS, play } from '../scripts/karuta-sim.mjs';

const all = CARDS.map((c: { id: string }) => c.id);
const dice = (seed: number) => () => {
  seed = (Math.imul(seed ^ (seed >>> 15), 2246822519) + 0x6d2b79f5) | 0;
  return ((seed ^ (seed >>> 13)) >>> 0) / 4294967296;
};
const wins = (who: string, me: keyof typeof PLAYERS) => {
  const rnd = dice(7);
  return Array.from({ length: 150 }, () => play(who, PLAYERS[me], rnd)).filter((d) => d > 0).length / 150;
};

describe('ぜんぶ「か」のかるた', () => {
  it('32枚とも「か」で始まり、2文字めでは1枚も決まらず、どれも歌のとちゅうで1枚に決まる', () => {
    expect(all).toHaveLength(32);
    for (const id of all) {
      expect(L.letters(id)[0]).toBe('か');
      expect(L.decides(id, all)).toBeGreaterThan(2);
      const head = L.letters(id).slice(0, L.decides(id, all)).join('');
      expect(all.filter((o: string) => L.letters(o).join('').startsWith(head)), head).toEqual([id]);
    }
  });

  it('どの歌にも、絵と、字と同じ数の時刻をもつ声がある', () => {
    expect([...ids].sort()).toEqual([...all].sort());
    expect(readdirSync('public/play/zenbu-ka/voice').sort()).toEqual(all.map((id: string) => `${id}.mp3`).sort());
    for (const id of all) {
      const at = (AT as Record<string, number[]>)[id];
      expect(at, id).toHaveLength(L.letters(id).length + 1);
      expect(at.every((t, i) => !i || t > at[i - 1]), id).toBe(true);
    }
    expect(existsSync('public/play/zenbu-ka/karuta.pdf')).toBe(true);
  });

  it('似た歌が出てしまえば、早く決まる。さいごの1首は「か」だけで決まる', () => {
    expect(L.decides('kame-iru', all)).toBe(5);
    expect(L.decides('kame-iru', all.filter((id: string) => id !== 'kame-inai'))).toBe(4);
    expect(L.decides('kaidan-kiku', all)).toBe(6);
    expect(L.decides('kame-iru', ['kame-iru'])).toBe(1);
  });

  it('お手つきは1枚わたす。場のカードの数は合う', () => {
    const m = L.newMatch('daiku', dice(3));
    const right = L.reading(m);
    expect(L.touch(m, 'mine', right, 3).ok).toBe(true);
    L.nextReading(m);
    const wrong = m.left.find((id: string) => id !== L.reading(m))!;
    expect(L.touch(m, 'mine', wrong, 3)).toEqual({ ok: false, gave: right });
    expect([m.mine.length, m.theirs.length, m.left.length]).toEqual([0, 1, 15]);
  });

  it('カメの部長は、歌のつづきを知らずにすわる場所を決める', () => {
    const rnd = dice(11);
    let hit = 0;
    for (let i = 0; i < 2000; i++) {
      const m = L.newMatch('bucho', rnd);
      if (L.takeSeat(m, rnd) === L.reading(m)) hit++;
    }
    expect(hit / 2000).toBeLessThan(0.07);
  });

  it('でたらめでは勝てない。出た歌を覚えている人は、部長にも勝ちこせる', () => {
    for (const who of L.ORDER) expect(wins(who, 'でたらめ'), who).toBeLessThan(0.1);
    expect(wins('mio', 'ゆっくり')).toBeGreaterThan(0.8);
    expect(wins('bucho', 'ふつう・覚える')).toBeGreaterThan(0.6);
    expect(wins('bucho', 'ふつう・覚えない')).toBeLessThan(wins('bucho', 'ふつう・覚える') - 0.1);
  });
});
