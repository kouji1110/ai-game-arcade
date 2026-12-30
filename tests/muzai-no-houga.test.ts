import { describe, expect, it } from 'vitest';
import { CASES, SAMPLE } from '../public/play/muzai-no-houga/cases.js';
import { KEY, REMARKS, TURN, excuseIn, fromHash, heard, looked, message, toCode } from '../public/play/muzai-no-houga/hanareta-code.js';
import { askerOf, dealLap, defendantOf, pickCase, points, ranking, verdict } from '../public/play/muzai-no-houga/logic.js';
import { SCENE_IDS, scene } from '../public/play/muzai-no-houga/scenes.js';

describe('無罪のほうが、はずかしい', () => {
  it('has a picture for every case, and a shadow that does not tell which one it was', () => {
    const all = [...CASES, SAMPLE];
    expect(all.map((c) => c.id).toSorted()).toEqual([...SCENE_IDS].toSorted());
    for (const c of all) {
      expect(c.proof).toHaveLength(3);
      const shadow = scene(c.id, 'shadow', 1);
      // one ink only: no face, label or object of either story shows
      expect(new Set(shadow.match(/(?:fill|stroke)="#[0-9a-f]+"/g)?.map((s: string) => s.split('"')[1])), c.id).toEqual(new Set(['#14100e']));
      expect(shadow, c.id).not.toContain('<text');
      expect(scene(c.id, 'guilty', 1)).not.toBe(scene(c.id, 'innocent', 1));
    }
  });

  it('has somebody innocent and somebody guilty in every lap, in any place', () => {
    const first = Array.from({ length: 300 }, () => {
      const lap = dealLap(3);
      expect(new Set(lap).size).toBe(2);
      return lap[0];
    });
    expect(new Set(first).size).toBe(2);
  });

  it('plays every case once before any comes back', () => {
    const ids = CASES.map((c) => c.id);
    let used: string[] = [];
    for (let i = 0; i < ids.length; i++) {
      const { id, reset } = pickCase(ids, used, () => 0.99);
      expect(reset).toBe(false);
      expect(used).not.toContain(id);
      used = [...used, id];
    }
    expect(pickCase(ids, used).reset).toBe(true);
  });

  it('never lets the defendant ask the question', () => {
    for (const n of [3, 5, 8]) for (let r = 0; r < n; r++) {
      const askers = [0, 1, 2].map((s) => askerOf(r, s, n));
      expect(askers).not.toContain(defendantOf(r, n));
      expect(new Set(askers).size).toBe(Math.min(3, n - 1));
    }
  });

  it('counts votes and points', () => {
    expect(verdict({ 1: 'yuzai', 2: 'muzai' }).result).toBe('muzai');
    const votes = { 0: 'yuzai', 2: 'muzai', 3: 'yuzai' } as const;
    expect(verdict(votes)).toEqual({ yuzai: 2, muzai: 1, result: 'yuzai' });
    expect(points(votes, 1, true, 4)).toEqual([1, 1, 0, 1]);
    expect(points(votes, 1, false, 4)).toEqual([0, 1, 1, 0]);
    expect(ranking(['あ', 'い', 'う'], [2, 5, 2]).map((r) => [r.name, r.place])).toEqual([['い', 1], ['あ', 2], ['う', 2]]);
  });

  it('carries a trial to somebody far away and its verdict back, in numbers only', () => {
    for (const no of CASES.keys()) for (const did of [true, false]) for (const vote of [null, 'yuzai', 'muzai'] as const) for (const salt of [0, 77, 1295]) {
      const code = toCode({ no, did, vote, salt });
      expect(code).toMatch(/^[0-9a-z]{6}$/);
      expect(fromHash(KEY + code, CASES.length)).toEqual({ no, did, vote, salt, eyes: null, say: 0 });
      if (!vote) continue;
      // 裁判官がどの証拠であやしんだかは、うしろの2文字
      for (let n = 0; n < 8; n++) {
        const eyes = [1, 2, 4].map((b) => (n & b) > 0);
        const long = toCode({ no, did, vote, salt, eyes });
        expect(long).toMatch(new RegExp(`^${code}[0-9a-z]{2}$`));
        expect(fromHash(KEY + long, CASES.length)).toEqual({ no, did, vote, salt, eyes, say: 0 });
        const say = (n % REMARKS[`${vote}-${did}` as keyof typeof REMARKS].length) + 1;
        const said = toCode({ no, did, vote, salt, eyes, say });
        expect(said.startsWith(long)).toBe(true); // ひとことのない判決も、前のまま開く
        expect(fromHash(KEY + said, CASES.length)).toEqual({ no, did, vote, salt, eyes, say });
        expect(looked(eyes, vote)).toBeTruthy();
      }
    }
    // 判決のないリンクに顔だけは付かない
    expect(fromHash(`${KEY}${toCode({ no: 0, did: true, salt: 77 })}00`, CASES.length)).toBeNull();
    expect(fromHash(KEY + TURN, CASES.length)).toEqual({ turn: true });
    for (const bad of ['', '#', KEY, `${KEY}zzzzzz`, `${KEY}${toCode({ no: 0, did: true, vote: 'muzai', salt: 77, eyes: [true, false, true] })}zz`, `${KEY}02i1gy`, '#tomo=1234']) expect(fromHash(bad, CASES.length), bad).toBeNull();
    expect(heard('yuzai', true, 'おじぎをすること。').tail).toMatch(/^刑: おじぎをすること。/);
  });

  it('takes the excuse, and nothing else, out of a message that was pasted whole', () => {
    const said = 'スプーンは、マイクでした。\n歌番組の司会です。';
    const all = `${message('冷蔵庫のプリンを食べた罪', said)}\nhttps://ai.degucha.com/games/muzai-no-houga/${KEY}02i1gy`;
    expect(excuseIn(all)).toBe('スプーンは、マイクでした。 歌番組の司会です。');
    expect(excuseIn('スプーンは、マイクでした。')).toBe('スプーンは、マイクでした。');
    expect(excuseIn(message('冷蔵庫のプリンを食べた罪', ''))).toBe('');
    for (const none of ['', 'https://example.com/a?b=1']) expect(excuseIn(none)).toBe('');
    expect(excuseIn('あ'.repeat(900))).toHaveLength(200);
  });

  it('keeps the numbers of the cases in links already sent: new ones go at the end', () => {
    expect(CASES.map((c) => c.id).join(' ')).toBe('purin inu taiju shoji kao saboten tokei yuki souji kasa denwa kami koori curtain mochi zabuton daikon nabe kutsushita isu');
  });
});
