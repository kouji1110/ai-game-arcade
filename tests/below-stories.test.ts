import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { flyerText, parseFlyers } from '../src/lib/flyer';
import { interpText, parseInterp } from '../src/lib/interp';

const bodyOf = (id: string) => readFileSync(`src/content/stories/${id}.md`, 'utf8').replace(/^---\n[\s\S]*?\n---\n/, '');

describe('※個人の感想です', () => {
  const flyers = parseFlyers(bodyOf('kojin-no-kansou'));
  it('sets every claim with its note, and refuses one without the other', () => {
    expect(parseFlyers('## 第1号　春　まくら\n\n！ 「最高です！！」\n\n※ 個人の感想です。')).toEqual([
      { issue: '第1号', fair: '春　まくら', claims: [{ n: 1, text: '「最高です！！」', note: '個人の感想です。', loud: 2, voice: true }] },
    ]);
    for (const bad of ['！ 最高', '## 第1号　春　まくら\n\n※ 個人', '## 第1号　春　まくら\n\n！ 最高', '## 第1号　春　まくら\n\n！ 最高\n\n！ 最高']) expect(() => parseFlyers(bad)).toThrow();
    expect(flyerText('## 第1号　春　まくら\n\n！ 最高\n\n※ 個人')).toBe('第1号　春　まくら\n\n最高\n\n個人');
  });
  it('names the right numbers: the same one person at the start, two at the end', () => {
    const range = (issue: number, from: number, to: number) => flyers[issue]!.claims.slice(from - 1, to);
    expect(range(0, 4, 6).every((c) => c.voice && c.note.startsWith('個人の感想です'))).toBe(true);
    expect(range(0, 6, 6)[0]!.note).toContain('4から6は、同じ個人');
    expect(range(6, 5, 6).every((c) => c.voice && c.note.startsWith('個人の感想です'))).toBe(true);
    expect(flyers[6]!.claims.at(-1)!.note).toContain('5と6は、ちがう個人');
  });
});

describe('弱火で末永く', () => {
  const turns = parseInterp(bodyOf('yowabi-de-suenagaku'));
  it('serves what was said, and refuses a translation of nothing', () => {
    expect(parseInterp('## 朝\n\n地: 来た。\n\n町長: ようこそ。\n\n訳: 手を洗え。')).toEqual([
      { kind: 'scene', text: '朝' }, { kind: 'told', text: '来た。' }, { kind: 'said', who: 'chocho', text: 'ようこそ。', served: '手を洗え。' },
    ]);
    for (const bad of ['訳: 手を洗え。', 'だれか: 来た。', '町長: あ。\n\n訳: い。\n\n訳: う。']) expect(() => parseInterp(bad)).toThrow();
    expect(interpText('地: 来た。\n\n訳: 手を洗え。')).toBe('来た。\n\n手を洗え。');
  });
  it('leaves nothing untranslated until the cook is back in the kitchen', () => {
    const last = turns.findLastIndex((t) => t.kind === 'scene');
    const silent = turns.slice(0, last).filter((t) => t.kind === 'said' && !t.served);
    expect(silent.map((t) => t.text)).toEqual(['わかってくださいますか！']);
    expect(turns.slice(last).some((t) => t.kind === 'said' && t.served)).toBe(false);
  });
});
