import { describe, expect, it } from 'vitest';
import { readAll, readAs } from '../src/lib/kado';

const ids = (text: string, who: Parameters<typeof readAs>[1]) => readAs(text, who).hits.map((h) => h.id);

describe('readAs', () => {
  it('marks a curt "。" for a friend but not for a boss', () => {
    expect(ids('了解。', 'friend')).toEqual(['short-maru']);
    expect(readAs('了解。', 'friend').hits[0].text).toBe('了解。');
    // 目上には「。」は自然。かわりに「了解」の軽さを見る
    expect(ids('了解。', 'boss')).toEqual(['ryokai']);
  });

  it('changes with the reader', () => {
    const t = '前にも言ったけど、早く出してください。';
    const all = readAll(t);
    expect(all.busy.overall).toBe(3);
    expect(all.friend.hits.map((h) => h.id)).toContain('maenimo');
    expect(ids('がんばって！', 'down')).toEqual(['ganbatte']);
    expect(ids('がんばって！', 'friend')).toEqual([]);
  });

  it('only flags なんで when it asks a question', () => {
    expect(ids('なんで来なかったの？', 'friend')).toEqual(['nande']);
    expect(ids('なんでもいいよ', 'friend')).toEqual([]);
  });

  it('flags は？ only as a word of its own', () => {
    expect(ids('は？', 'friend')).toEqual(['ha']);
    const h = readAs('ちょっと。 は？', 'friend').hits.find((x) => x.id === 'ha')!;
    expect(h.text).toBe('は？');
    expect(ids('これは？', 'friend')).toEqual([]);
  });

  it('keeps the stronger of overlapping marks and returns them in order', () => {
    const r = readAs('別にいいけど。なんで言わないの？', 'down');
    expect(r.hits.map((h) => h.id)).toEqual(['iikedo', 'nande']);
    for (let i = 1; i < r.hits.length; i++) expect(r.hits[i].start).toBeGreaterThanOrEqual(r.hits[i - 1].end);
  });

  it('looks at the whole message for busy readers', () => {
    const long = 'あ'.repeat(320) + '？？？';
    const r = readAs(long, 'busy');
    expect(r.whole.map((w) => w.id)).toEqual(['long', 'questions']);
    expect(r.overall).toBe(3);
    expect(readAs('うん', 'down').whole.map((w) => w.id)).toEqual(['tooshort']);
  });

  it('gives a soft label to kind messages and a neutral one to empty text', () => {
    expect(readAs('ありがとう、助かりました！', 'boss').overall).toBe(0);
    expect(readAs('', 'friend').overall).toBe(1);
    expect(readAs('明日の10時に駅で。', 'friend').label).toBe('ふつうに読めます');
  });
});
