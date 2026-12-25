import { describe, expect, it } from 'vitest';
import { STEP } from '../public/play/sonna-koto/nagasu.js';
import pledgeBook from '../src/data/promises.json';
import { pledgeKeys, type Pledge } from '../src/lib/promises';
import { cardRow, islandRow, kumaRow, addTold, diaryRow, noteRow, paperRow, parseIds, parseTold, type Reply, phoneRow, promiseRow, promiseWords, UWASA_STEP, uwasaRow, type Settled } from '../src/lib/rusu';

const asks = [{ a: '役場の玄関に、かざる', b: '見つかった橋に、もどす' }, { a: 'あ', b: 'い' }, undefined];
const decided = [{ pick: 'b' as const, byBucho: false }, { pick: 'a' as const, byBucho: true }];

describe('おかえりなさい: what happened to the visitor’s own things', () => {
  it('the diary waits, or a page has come', () => {
    expect(diaryRow('new', 2)?.line).toBe('3日目のページが来ています');
    expect(diaryRow('open', 2)?.more).toBe('2日目のページ');
    for (const s of ['none', 'later', 'done'] as const) expect(diaryRow(s, 2)).toBeUndefined();
    const since = { last: '2027-01-06', today: '2027-01-07', told: [] as string[] };
    expect(diaryRow('done', 14, since)?.line).toContain('ベンチ');
    expect(diaryRow('done', 14, { ...since, today: '2027-01-06' })).toBeUndefined();
    expect(diaryRow('done', 14, { ...since, told: ['diary:bench'] })).toBeUndefined();
  });
  it('the bear: what was laid yesterday is in its dream, told once a morning', () => {
    const mine = { '2027-01-02': 'mikan', '2027-01-10': 'taiko' } as const;
    expect(kumaRow(mine, '2027-01-03', [])).toMatchObject({ line: '「みかん」が、くまの夢に出ました', more: '夢を読む', told: 'kuma:2027-01-03' });
    expect(kumaRow(mine, '2027-01-11', [])?.line).toBe('くまが起きました');
    expect(kumaRow(mine, '2027-01-03', ['kuma:2027-01-03'])).toBeUndefined();
    for (const day of ['2027-01-02', '2027-01-04', '2027-01-12']) expect(kumaRow(mine, day, [])).toBeUndefined();
  });
  it('the paper: only a vote that has been decided, the newest one, and once', () => {
    expect(paperRow({ 1: 'a' }, decided, 1, asks, [])).toBeUndefined();
    expect(paperRow({ 1: 'a' }, decided, 2, asks, [])).toMatchObject({ line: '「見つかった橋にもどす」に決まりました', more: 'あなたが選んだのはもう片方でした', told: 'paper:1' });
    expect(paperRow({ 1: 'a', 2: 'a' }, decided, 3, asks, ['paper:1'])).toMatchObject({ more: '同じ票数でカメの部長が決定。あなたが選んだほうです', told: 'paper:2' });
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
    expect(noteRow([2, 5, 9], replies, [])).toMatchObject({ id: 5, line: 'あなたの伝言に返事があります', more: 'い', told: 'note:5' });
    expect(noteRow([2, 5, 9], replies, ['note:5'])).toMatchObject({ id: 2, line: 'あなたの伝言で直しました' });
    expect(noteRow([9], replies, [])).toBeUndefined();
    expect(parseIds('[3,"x",-1,4]')).toEqual([3, 4]);
    for (const raw of [null, '{', '{}']) expect(parseIds(raw)).toBeUndefined();
  });
  it('the telephone: only for somebody who has begun', () => {
    expect(phoneRow('1', 3, '題')).toMatchObject({ line: '第2回が出ています', more: '「題」。いまは第3回まで' });
    for (const heard of [null, '0', '3', 'x']) expect(phoneRow(heard, 3, '題')).toBeUndefined();
  });
  it('a word sent round the town: once it is home, until it has been listened to', () => {
    expect(UWASA_STEP).toBe(STEP);
    const run = { at: 1000, route: ['soba', 'kutsu', 'sakana'], from: { what: '自転車のかぎ' }, heard: false };
    const home = 1000 + 3 * STEP;
    expect(uwasaRow(JSON.stringify(run), home - 1, [])).toBeUndefined();
    expect(uwasaRow(JSON.stringify(run), home, [])).toMatchObject({ about: 'uwasa', line: 'あなたの一言が町をまわって帰ってきました', more: '「自転車のかぎ」が、3人あとにどうなったか', told: 'uwasa:1000' });
    expect(uwasaRow(JSON.stringify(run), home, ['uwasa:1000'])).toBeUndefined();
    expect(uwasaRow(JSON.stringify({ ...run, heard: true }), home, [])).toBeUndefined();
    for (const raw of [null, '', '{', '[]', '3', '{"at":"x","route":[1]}']) expect(uwasaRow(raw, home, [])).toBeUndefined();
  });
  it('a card on its way: how far it is, once a day, and that it has arrived', () => {
    const at = (t: string) => Date.parse(`${t}+09:00`);
    const sent = { to: 'おばあちゃん', name: 'ぽんた', depart: at('2026-12-24T18:00:00'), due: at('2027-01-01T00:00:00'), pace: 50, code: 'BEAg' };
    const row = (now: string, told: string[] = [], list: object[] = [sent]) => cardRow(JSON.stringify(list), at(now), told);
    expect(row('2026-12-24T18:30:00')).toBeUndefined();
    const next = row('2026-12-25T18:00:00')!;
    expect(next).toMatchObject({ about: 'card', line: 'おばあちゃんへのはがきは、いま 72.0km', more: 'あと7日で着きます。ぽんたはまだ歩いています', code: 'BEAg' });
    expect(row('2026-12-25T23:00:00', [next.told!])).toBeUndefined();
    expect(row('2026-12-26T00:10:00', [next.told!])).toBeDefined();
    expect(row('2027-01-01T08:00:00')).toMatchObject({ line: 'おばあちゃんへのはがきが着きました', more: 'ぽんたが522km歩きました' });
    expect(row('2027-01-09T08:00:00')).toBeUndefined();
    expect(row('2026-12-25T18:00:00', [], [{ ...sent, to: '', name: '' }])).toMatchObject({ line: 'はがきは、いま 72.0km' });
    // Sent to arrive at once: nothing to tell.
    expect(row('2026-12-25T18:00:00', [], [{ ...sent, due: sent.depart }])).toBeUndefined();
    for (const raw of [null, '{', '{}', '[1]', '[null]']) expect(cardRow(raw, at('2026-12-25T18:00:00'), [])).toBeUndefined();
  });
  it('the island: how long it has waited, once a day', () => {
    const now = Date.parse('2026-12-25T08:00:00+09:00');
    const row = islandRow({ gens: 24, name: 'まめぞう' }, now, [])!;
    expect(row).toMatchObject({ line: 'あなたの島で2,400年たちました', more: '「まめぞう」の子孫はどうなったでしょう' });
    expect(islandRow({ gens: 24, name: 'まめぞう' }, now + 3600_000, [row.told!])).toBeUndefined();
    expect(islandRow({ gens: 48, name: 'まめぞう' }, now + 86400_000, [row.told!])).toBeDefined();
    expect(islandRow(undefined, now, [])).toBeUndefined();
  });
  it('remembers what was told, and survives rubbish', () => {
    const row = paperRow({ 1: 'b' }, decided, 2, asks, [])!;
    expect(parseTold(addTold('["paper:9"]', [row, diaryRow('new', 1)!]))).toEqual(['paper:9', 'paper:1']);
    for (const raw of [null, '{', '{}', '3']) expect(parseTold(raw)).toEqual([]);
  });
});

describe('the box on the home page', () => {
  it('asks the page for nothing but itself: it was gone for a day because the header it looked for had been rebuilt', async () => {
    const { readFileSync } = await import('node:fs');
    const script = readFileSync('src/scripts/home-you.ts', 'utf8');
    const box = readFileSync('src/components/HomeYou.astro', 'utf8');
    const asked = [...script.matchAll(/document\.querySelector(?:<[^>]+>)?\('([^']+)'\)/g)].map((m) => m[1]!);
    expect(asked).toEqual(['[data-you]']);
    expect(box).toContain('data-you ');
    expect(readFileSync('src/pages/index.astro', 'utf8')).toContain('<HomeYou ');
  });
});
