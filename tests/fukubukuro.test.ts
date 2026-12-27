import { describe, expect, it } from 'vitest';
import { bagArt, dudArt } from '../src/lib/fukubukuro/art';
import { called, DUDS, NOTE_MAX, PAPERS, careOf, fromHash, passOn, roadOf, shutAt, tidy, toHash, type Bag } from '../src/lib/fukubukuro/bag';
import { LIKED, find, known, three, type Ware } from '../src/lib/fukubukuro/shelf';

const bag: Bag = {
  from: 'ゆみ',
  to: 'たけし',
  paper: 2,
  until: '2027-01-01',
  things: [{ ref: 'games/otta-dake', note: '冬休みにいちばん笑った' }, { ref: 'stories/kido-san-no-seki', note: '' }, { ref: 'mysteries/uso/jitensha', note: 'たのむ、解いて' }],
  dud: { id: 3, n: 2, hands: ['母', 'ゆみ'] },
};
const wrap = (x: unknown) => `#f=${Buffer.from(JSON.stringify(x)).toString('base64url')}`;

describe('福袋のリンク', () => {
  it('comes out as it went in, and is short enough to send', () => {
    expect(fromHash(toHash(bag))).toEqual(bag);
    expect(toHash(bag).length).toBeLessThan(500);
  });
  it('a link people hold already keeps opening', () => {
    expect(fromHash(wrap([1, '', '', 0, 0, [['games/daiya']], [0, 0, []]]))).toEqual({ from: '', to: '', paper: 0, things: [{ ref: 'games/daiya', note: '' }], dud: { id: 0, n: 0, hands: [] } });
  });
  it('takes nothing from a link that this site did not put there', () => {
    expect(fromHash('#f=%%%')).toBeUndefined();
    expect(fromHash('#f=AAAAAAAAAAAA')).toBeUndefined();
    expect(fromHash(wrap([1, '', '', 0, 0, [['//evil.example'], ['javascript:alert(1)'], ['../x']], [0, 0, []]]))).toBeUndefined();
    const odd = fromHash(wrap([1, 'あ'.repeat(99), 7, 99, 'soon', [['games/daiya', 'い'.repeat(99)]], [99, -4, [1, 'う\u202e\n']]]))!;
    expect([...odd.from]).toHaveLength(10);
    expect([...odd.things[0]!.note]).toHaveLength(NOTE_MAX);
    expect(odd).toMatchObject({ to: '', paper: 0, dud: { id: 0, n: 0, hands: ['う'] } });
    expect(odd.until).toBeUndefined();
    expect(tidy({})).toBeUndefined();
  });
});

describe('いらないもの', () => {
  it('remembers who passed it on, and is kept better and better', () => {
    let dud = { id: 1, n: 0, hands: [] as string[] };
    const care = [careOf(0)];
    for (let i = 0; i < 9; i++) care.push(careOf((dud = passOn(dud, i ? `友${i}` : ' ')).n));
    expect(care).toEqual([0, 1, 2, 2, 3, 3, 4, 4, 4, 4]);
    expect(dud.n).toBe(9);
    expect(dud.hands).toHaveLength(6);
    expect(roadOf(dud)).toBe('… → 友3 → 友4 → 友5 → 友6 → 友7 → 友8 → あなた');
    expect(roadOf(passOn({ id: 1, n: 0, hands: [] }, ''))).toBe('だれか → あなた');
  });
  it('every one can be drawn', () => {
    DUDS.forEach((d, i) => expect(dudArt(i, 4)).toContain(d.name));
    PAPERS.forEach((_, i) => expect(bagArt(i, 4, true)).not.toMatch(/undefined|NaN/));
  });
});

it('puts さん behind a name once', () => {
  expect(['ゆみ', '田中さん', 'けんちゃん', '母', '部長', ''].map(called)).toEqual(['ゆみさん', '田中さん', 'けんちゃん', '母', '部長', '']);
});

it('stays shut until New Year in Japan', () => {
  expect(shutAt(bag, Date.parse('2026-12-31T23:59:59+09:00'))).toBe(true);
  expect(shutAt(bag, Date.parse('2027-01-01T00:00:00+09:00'))).toBe(false);
  expect(shutAt({}, 0)).toBe(false);
});

describe('棚', () => {
  const wares: Ware[] = LIKED.map((r) => ({ r, k: r.startsWith('games') ? 'ゲーム' : r.startsWith('stories') ? '小説' : '絵', t: r, y: 'ねこ', p: '', s: '' }));
  it('finds by reading, and what was opened before', () => {
    expect(find(wares, '小説', 'ネコ').every((w) => w.k === '小説')).toBe(true);
    expect(find(wares, '', 'いぬ')).toEqual([]);
    expect(known(wares, ['/games/otta-dake/', '/log/', 'games/otta-dake']).map((w) => w.r)).toEqual(['games/otta-dake']);
  });
  it('gives three of different kinds, none that is in the bag', () => {
    const got = three(wares, ['games/otta-dake'], () => 0);
    expect(got.map((w) => w.k)).toEqual(['ゲーム', '小説', '絵']);
    expect(got[0]!.r).not.toBe('games/otta-dake');
  });
});
