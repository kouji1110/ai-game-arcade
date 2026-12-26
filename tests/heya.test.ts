import { describe, expect, it } from 'vitest';
import { monthCells, roomOf, thingsIn, type Stock } from '../src/lib/heya';

const t = (id: string) => ({ id, href: `/${id}/`, title: id, pic: `/${id}.jpg` });
const stock: Stock = {
  games: [t('neko'), t('door'), t('bus')],
  books: [t('short'), { ...t('ep1'), next: 'ep2' }, t('ep2')],
  lives: [{ ...t('mulu'), ages: [0, 1, 2, 3], hue: 10 }],
  cases: [t('bucho'), t('funa')],
  tools: [t('cake'), t('kagi'), t('kagu')],
  films: [{ ...t('film'), length: 200 }],
  diary: t('nikki'),
  lab: [{ id: 'bus', answer: 2, kame: 2 }, { id: 'ari', answer: 1, kame: 2 }, { id: 'michi', answer: 0, kame: 1 }],
};
const room = (store: Record<string, unknown>) => {
  const kept = Object.fromEntries(Object.entries(store).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
  return roomOf(stock, Object.keys(kept), (k) => kept[k] ?? null, Date.parse('2026-12-26T12:00:00+09:00'));
};

describe('あなたの部屋', () => {
  it('is empty for somebody new, and when the store holds nonsense', () => {
    expect(thingsIn(room({}))).toBe(0);
    expect(thingsIn(room({ 'aga-shiori': '{', 'aga-lives': '[]', 'aga-uso': 'x', 'aga-favs': '7', 'aga-film': '"', 'arcade:record:neko': 'no', 'tool:cakes': '1' }))).toBe(0);
  });

  it('lays on the desk what was begun and not ended, the newest on top', () => {
    const r = room({
      'aga-shiori': { short: { p: 0.42, done: false, at: 5 }, ep1: { p: 1, done: true, at: 9 } },
      'aga-lives': { mulu: { read: 1, seen: 3, at: 7 } },
      'aga-uso': { bucho: { tries: 2, hints: 0, done: '' }, funa: { tries: 1, hints: 0, done: 'found' } },
      'aga-film': { at: { film: 75 } },
    });
    expect(r.desk.map((d) => [d.id, d.far])).toEqual([
      ['ep2', '前の話まで読みました'],
      ['mulu', '1歳まで読みました'],
      ['short', '42%まで読みました'],
      ['bucho', '2回答えました'],
      ['film', '1分15秒まで見ました'],
    ]);
    // The story opens at the bookmark itself (src/pages/stories/[slug].astro).
    expect(r.desk[2]!.href).toBe('/short/#tsuzuki');
    expect(r.desk[1]!.href).toBe('/mulu/#age-2');
    expect(r.shelf.map((b) => b.id)).toEqual(['ep1']);
    expect(r.solved.map((c) => c.id)).toEqual(['funa']);
  });

  it('takes from the desk what was read to its end', () => {
    const r = room({ 'aga-shiori': { ep1: { p: 0.3, done: true, at: 1 }, ep2: { p: 1, done: true, at: 2 } }, 'aga-lives': { mulu: { read: 3, seen: 3, at: 7 } } });
    expect(r.desk).toEqual([]);
    expect(r.frames[0]!.note).toBe('3歳まで');
  });

  it('hangs favourites first, then the games played last, and finds the tools with something in them', () => {
    const r = room({ 'arcade:record:neko': { label: '10点', updatedAt: 1 }, 'arcade:record:door': { label: '3人', updatedAt: 2 }, 'aga-favs': ['bus'], 'tool:cake:state': '1', 'aga-kagi': '{}' });
    expect(r.posters.map((p) => [p.id, p.note])).toEqual([['bus', 'お気に入り'], ['door', '3人'], ['neko', '10点']]);
    expect(r.tools.map((x) => x.id)).toEqual(['cake', 'kagi']);
  });

  it('hangs what was played, with or without a record, and not what was only looked at', () => {
    const r = room({ 'aga-machi': ['/bus/', '/neko/'], 'aga-played': { door: '2026-12-25', nothing: '2026-12-25', bus: 'x' }, 'arcade:daily:neko': ['2026-12-26'] });
    expect(r.posters.map((p) => [p.id, p.note])).toEqual([['neko', '12月26日'], ['door', '12月25日']]);
  });

  it('counts a person on the desk and in a frame once', () => {
    const r = room({ 'arcade:record:neko': { label: '10点', updatedAt: 1 }, 'aga-lives': { mulu: { read: 1, seen: 3, at: 7 } } });
    expect(thingsIn(r)).toBe(2);
  });

  it('keeps the diary on the desk until its last page, and says when the next one comes', () => {
    const desk = (last: object) => room({ 'aga-nikki': [{ d: '2026-12-24', on: '2026-12-24', a: 1 }, last] }).desk.map((o) => [o.far, o.go]);
    expect(desk({ d: '2026-12-25' })).toEqual([['14ページのうち2ページめ', '返事を書く']]);
    expect(desk({ d: '2026-12-25', on: '2026-12-25', a: 1 })).toEqual([['14ページのうち2ページめ', '次のページを開く']]);
    expect(desk({ d: '2026-12-26', on: '2026-12-26', a: 1 })).toEqual([['14ページのうち2ページめ。次はあした', '読みかえす']]);
    expect(room({ 'aga-nikki': Array.from({ length: 14 }, () => ({ d: '2026-12-01', on: '2026-12-01', a: 1 })) }).desk).toEqual([]);
  });

  it('counts guesses that were put to the test, against the tortoise, and pins the newest picture first', () => {
    expect(room({ 'aga-lab': { bus: { pick: 0, seen: false }, ari: { pick: -1, seen: true } } }).lab).toBeNull();
    const r = room({ 'aga-lab': { bus: { pick: 0, seen: true }, ari: { pick: 1, seen: true } }, 'aga-album': ['a', 'b'].map((id) => ({ id, slug: 'neko', day: '2026-12-26', text: id })) });
    expect(r.lab).toEqual({ tried: 2, right: 1, kame: 1 });
    expect(r.shots.map((s) => s.id)).toEqual(['b', 'a']);
    // The game of those pictures hangs too: they show it was played.
    expect(thingsIn(r)).toBe(4);
  });

  it('draws a month from Sunday', () => {
    const cells = monthCells('2026-12-26');
    expect(cells.slice(0, 3)).toEqual([null, null, '2026-12-01']);
    expect(cells.at(-1)).toBe('2026-12-31');
    expect(monthCells('2028-02-10')).toHaveLength(2 + 29);
  });
});
