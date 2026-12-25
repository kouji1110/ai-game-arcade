import { describe, expect, it } from 'vitest';
import { makeFlock, seedFor } from '../src/lib/nenga';
import { decodeCard, encodeCard, type Sent } from '../src/lib/nenga-code';

const card: Sent = { shape: 'tate', color: 'yoru', odd: 'kame', greeting: '謹賀新年', turn: 51234, to: 'おばあちゃん', message: '今年もよろしくお願いします', from: 'ミカ' };
/** People hold links like this one: what it opens must never change. */
const OLD = 'AQAAAAAZNxLjgYrjgbDjgYLjgaHjgoPjgpMn5LuK5bm044KC44KI44KN44GX44GP44GK6aGY44GE44GX44G-44GZBuODn-OCqw';

describe('羊2027匹の年賀状のリンク', () => {
  it('brings back what was written', () => {
    expect(decodeCard(encodeCard(card))).toEqual(card);
    expect(decodeCard(encodeCard({ ...card, to: '', message: '', from: '' }))?.to).toBe('');
  });

  it('opens a link sent on 2026-12-25 as it was, the odd one in its place', () => {
    const old = decodeCard(OLD)!;
    expect(old).toMatchObject({ shape: 'tate', color: 'kusa', odd: 'mafura', to: 'おばあちゃん', from: 'ミカ', turn: 6455 });
    expect(makeFlock(old.shape, seedFor(old.to, old.turn)).odd).toBe(1517);
  });

  it('says no to a link that is cut short or made up', () => {
    const code = encodeCard(card);
    for (const bad of ['', 'x', code.slice(0, -4), `${code}AAAA`, 'AQkAAAAAAAAAAA', '<script>']) expect(decodeCard(bad)).toBeNull();
  });
});
