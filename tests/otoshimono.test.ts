import { describe, expect, it } from 'vitest';
import { LOST, handOver, kindOfRef, lostRow, lyingToday, parsePocket, type House, type Pocket } from '../src/lib/otoshimono';
import { LOST_DRAWN, drawLost } from '../src/lib/otoshimono-draw';
import { PLACES, placeOf } from '../src/lib/machi';

const at = (t: string) => Date.parse(`${t}+09:00`);
const empty: Pocket = { tried: [], done: {} };
const houseOf = (ref: string): House => {
  const p = PLACES.find((q) => q.ref === ref)!;
  return { ref, spot: p.spot, district: p.district.name, kind: kindOfRef(ref, p.kind) };
};

/** 落とし物: one thing a day before the houses at the end of every page. */
describe('落とし物', () => {
  it('belong to a house that stands in the town, one each, and are drawn from both sides', () => {
    expect(new Set(LOST.map((l) => l.owner)).size).toBe(LOST.length);
    expect(LOST_DRAWN).toEqual(LOST.map((l) => l.id));
    for (const l of LOST) {
      expect(placeOf(l.owner), l.owner).toBeDefined();
      for (const ref of Object.keys(l.near ?? {})) expect(placeOf(ref), ref).toBeDefined();
      expect(drawLost(l.id, 0)).not.toBe(drawLost(l.id, 1));
      // The name of the house on the thing itself would leave nothing to find out.
      expect(`${l.name}${l.front}${l.back}`).not.toContain(placeOf(l.owner)!.spot);
    }
  });
  it('one a day, another every day, and never one already handed over', () => {
    const now = at('2026-12-24T19:00:00');
    expect(lyingToday(empty, now)?.id).toBe('kutsushita');
    expect(lyingToday(empty, at('2026-12-25T00:00:00'))?.id).toBe('teruteru');
    expect(lyingToday({ ...empty, have: 'keito' }, now)).toBeUndefined();
    expect(lyingToday({ tried: [], done: { keito: '2026-12-24' } }, now)).toBeUndefined();
    expect(lyingToday({ tried: [], done: { teruteru: '2026-12-24' } }, at('2026-12-25T09:00:00'))?.id).toBe('poi');
    let pocket = empty;
    for (let d = 0; d < LOST.length; d++) {
      const ms = now + d * 86_400_000;
      const item = lyingToday(pocket, ms)!;
      pocket = handOver({ ...pocket, have: item.id }, { ref: item.owner }, houseOf(item.owner), ms)!.pocket;
    }
    expect(Object.keys(pocket.done)).toHaveLength(LOST.length);
    expect(lyingToday(pocket, now + 40 * 86_400_000)).toBeUndefined();
  });
  it('a wrong house knows more each time, but asking twice at one door teaches nothing', () => {
    const owner = houseOf('art:hodoite-amu');
    let pocket: Pocket = { ...empty, have: 'keito' };
    const ask = (ref: string) => {
      const a = handOver(pocket, { ref }, owner, at('2026-12-24T19:00:00'))!;
      expect(a.right).toBe(false);
      pocket = a.pocket;
      return a.words;
    };
    expect(ask('game:otsuri')).toContain(owner.district);
    expect(ask('game:otsuri')).not.toContain(owner.spot);
    expect(ask('game:sekigae')).toContain('見るものがある家');
    expect(ask('game:daiya')).toContain(owner.spot);
    expect(pocket.said).toContain(owner.spot);
    expect(parsePocket(JSON.stringify(pocket))).toEqual(pocket);
    const near = handOver({ ...empty, have: 'geta' }, { ref: 'game:sekken-suberi' }, houseOf('game:gesokuban'), 0)!;
    expect(near.words).toBe(LOST.find((l) => l.id === 'geta')!.near!['game:sekken-suberi']);
  });
  it('thanks come the next morning, once; a thing in the pocket is told until it is home', () => {
    const kept = JSON.stringify({ done: { nasu: '2026-12-24' } });
    expect(lostRow(kept, at('2026-12-24T23:59:00'), [])).toBeUndefined();
    const row = lostRow(kept, at('2026-12-25T00:01:00'), [])!;
    expect(row).toMatchObject({ about: 'lost', told: 'lost:nasu', ref: 'story:tantou-fujiwara' });
    expect(lostRow(kept, at('2026-12-26T09:00:00'), [row.told!])).toBeUndefined();
    expect(lostRow(JSON.stringify({ have: 'keito' }), 0, [])).toMatchObject({ item: 'keito', line: '毛糸の玉の持ち主を、さがしています' });
  });
  it('where the first house one thinks of is the wrong one, that house says why', () => {
    const first = { teruteru: 'game:kousui-kakuritsu', poi: 'game:poi-ichimai', mokuhen: 'game:mae-neko-yoko-sakana', hyoshigi: 'game:yomawari' };
    for (const [id, ref] of Object.entries(first)) {
      const item = LOST.find((l) => l.id === id)!;
      expect(item.owner).not.toBe(ref);
      expect(item.near?.[ref], id).toBeDefined();
    }
  });
  it('survives rubbish', () => {
    for (const raw of [null, '', '{', '[]', '3', 'null', '{"have":"x","tried":3,"done":{"y":1}}']) expect(parsePocket(raw)).toEqual(empty);
  });
});
