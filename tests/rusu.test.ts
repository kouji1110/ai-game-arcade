import { describe, expect, it } from 'vitest';
import pledgeBook from '../src/data/promises.json';
import { pledgeKeys, type Pledge } from '../src/lib/promises';
import { addTold, diaryRow, noteRow, paperRow, parseIds, parseTold, type Reply, phoneRow, promiseRow, promiseWords, type Settled } from '../src/lib/rusu';

const asks = [{ a: '役場の玄関に、かざる', b: '見つかった橋に、もどす' }, { a: 'あ', b: 'い' }, undefined];
const decided = [{ pick: 'b' as const, byBucho: false }, { pick: 'a' as const, byBucho: true }];

describe('おかえりなさい: what happened to the visitor’s own things', () => {
  it('the diary waits, or a page has come', () => {
    expect(diaryRow('new', 2)?.line).toBe('3日目のページが来ています');
    expect(diaryRow('open', 2)?.more).toBe('2日目のページ');
    for (const s of ['none', 'later', 'done'] as const) expect(diaryRow(s, 2)).toBeUndefined();
  });
  it('the paper: only a vote that has been decided, the newest one, and once', () => {
    expect(paperRow({ 1: 'a' }, decided, 1, asks, [])).toBeUndefined();
    expect(paperRow({ 1: 'a' }, decided, 2, asks, [])).toMatchObject({ line: '「見つかった橋にもどす」に決まりました', more: 'あなたが選んだのは、もう片方でした', told: 'paper:1' });
    expect(paperRow({ 1: 'a', 2: 'a' }, decided, 3, asks, ['paper:1'])).toMatchObject({ more: '同じ票数で、カメの部長が決定。あなたが選んだほうです', told: 'paper:2' });
    expect(paperRow({ 1: 'a', 2: 'a' }, decided, 3, asks, ['paper:2'])).toBeUndefined();
    expect(paperRow({}, decided, 3, asks, [])).toBeUndefined();
  });
  it('a promise that was settled, against the visitor’s own guess', () => {
    const settled: Record<string, Settled> = { '1-1': { result: '守った', text: 'x' }, '2-1': { result: '破った', text: 'y' }, '3-1': { result: 'ずれた', text: 'z' } };
    expect(promiseRow({ '1-1': 'keep' }, settled, [])?.more).toBe('守れました。予想は当たり');
    expect(promiseRow({ '1-1': 'break' }, settled, [])?.more).toContain('はずれ');
    expect(promiseRow({ '2-1': 'break' }, settled, [])?.more).toContain('当たり');
    expect(promiseRow({ '3-1': 'break' }, settled, [])?.more).toContain('引き分け');
    expect(promiseRow({ '1-1': 'keep' }, settled, ['promise:1-1'])).toBeUndefined();
    expect(promiseRow({ '9-1': 'keep' }, settled, [])).toBeUndefined();
  });
  it('the promises lose the number of the turn, which says nothing any more', () => {
    expect(promiseWords('第257回までに、「冬至の影」の')).toBe('「冬至の影」の');
    const book = pledgeBook as Pledge[];
    expect(pledgeKeys(book)).toHaveLength(book.length);
    for (const p of book) expect(promiseWords(p.text).length).toBeGreaterThan(5);
  });
  it('a note that was answered: the newest first, each one once', () => {
    const replies: Record<string, Reply> = { 2: { status: 'fixed', body: 'あ' }, 5: { status: 'declined', body: 'い' }, 6: { status: 'partly', body: 'う' } };
    expect(noteRow([2, 5, 9], replies, [])).toMatchObject({ id: 5, line: 'あなたの伝言に、返事があります', more: 'い', told: 'note:5' });
    expect(noteRow([2, 5, 9], replies, ['note:5'])).toMatchObject({ id: 2, line: 'あなたの伝言で、直しました' });
    expect(noteRow([9], replies, [])).toBeUndefined();
    expect(parseIds('[3,"x",-1,4]')).toEqual([3, 4]);
    for (const raw of [null, '{', '{}']) expect(parseIds(raw)).toBeUndefined();
  });
  it('the telephone: only for somebody who has begun', () => {
    expect(phoneRow('1', 3, '題')).toMatchObject({ line: '第2回が出ています', more: '「題」。いまは第3回まで' });
    for (const heard of [null, '0', '3', 'x']) expect(phoneRow(heard, 3, '題')).toBeUndefined();
  });
  it('remembers what was told, and survives rubbish', () => {
    const row = paperRow({ 1: 'b' }, decided, 2, asks, [])!;
    expect(parseTold(addTold('["paper:9"]', [row, diaryRow('new', 1)!]))).toEqual(['paper:9', 'paper:1']);
    for (const raw of [null, '{', '{}', '3']) expect(parseTold(raw)).toEqual([]);
  });
});
