import { describe, expect, it } from 'vitest';
import * as L from '../public/play/fukuwarai/logic.js';
import * as M from '../public/play/fukuwarai/me.js';

type Part = 'el' | 'er' | 'no' | 'mo' | 'bl' | 'br';
type Put = Record<Part, { x: number; y: number }>;
const parts = L.PARTS as Part[];
const words = L.WORDS as unknown as Record<string, [number, number]>;
const faces = L.FACES as unknown as Record<string, { a: number; b: number; at: Record<Part, [number, number]> }>;
const sample = (face: string) => Object.fromEntries(parts.map((p) => [p, { x: faces[face]!.at[p][0], y: faces[face]!.at[p][1] }])) as Put;

/** Somebody who tells the way until each part is where it belongs; `naive` forgets that others sit elsewhere. */
function tell(round: number, seed: number, naive = false) {
  const g = L.begin(round, seed);
  for (let guard = 0; !g.over && guard < 6; guard++) {
    const i = g.i;
    const { who } = g;
    const goal = faces[g.face]!.at[parts[i]!];
    for (const ax of [0, 1] as const) {
      const here = () => (ax ? g.y : g.x);
      const s = Math.sign(goal[ax] - here());
      if (Math.abs(goal[ax] - here()) < 6) continue;
      const word = Object.keys(words).find((w) => {
        const v = L.toPaper(words[w]!, naive ? 0 : who.turn);
        return v[ax] === s && v[1 - ax] === 0;
      })!;
      L.say(g, word);
      for (let k = 0; k < 400 && s * (goal[ax] - here()) > who.speed * who.late; k++) L.tick(g, 1 / 60);
    }
    L.say(g, 'soko');
    for (let k = 0; k < 90 && g.i === i; k++) L.tick(g, 1 / 60);
  }
  expect(g.over).toBe(true);
  return L.look(g.face, g.put as Put) as { score: number; says: string[] };
}

describe('そこじゃない福笑い', () => {
  it('moves the hand by the right and the left of the person who holds the paper', () => {
    expect(L.toPaper([1, 0], 0)).toEqual([1, 0]);
    expect(L.toPaper([1, 0], 2)).toEqual([-1, 0]);
    // Somebody on the left side of the sheet looks to the right: their right hand is towards us
    expect(L.toPaper([1, 0], 1)).toEqual([0, 1]);
  });
  it.each([0, 1, 2, 4, 5, 6])('can be done well in round %i by who thinks of where they sit', (round) => {
    for (let seed = 1; seed < 12; seed++) expect(tell(round, seed).score).toBeGreaterThan(60);
  });
  it('goes wrong across the table for who does not', () => {
    for (const round of [1, 4]) for (let seed = 1; seed < 8; seed++) expect(tell(round, seed, true).score).toBeLessThan(20);
  });
  it('hears the old man late, and nobody else', () => {
    const g = L.begin(2, 1);
    const y = g.y;
    L.say(g, 'up');
    for (let k = 0; k < 50; k++) L.tick(g, 1 / 60);
    expect(g.y).toBe(y);
    for (let k = 0; k < 10; k++) L.tick(g, 1 / 60);
    expect(g.y).toBeLessThan(y);
  });
  it('gives every face like its sample 100 points and only the shy line', () => {
    for (const face of Object.keys(faces)) expect(L.look(face, sample(face))).toEqual({ score: 100, says: ['futsuu'] });
  });
  it('can bring out every one of the lines', () => {
    const luck = L.dice(5);
    const heard = new Set<string>(['futsuu']);
    const between = (a: number, b: number) => a + luck() * (b - a);
    for (let n = 0; n < 6000; n++) {
      const [top, low, wide] = [between(-150, 60), between(-20, 150), between(30, 130)];
      const put = Object.fromEntries(parts.map((p) => [p, { x: between(-wide, wide), y: between(Math.min(top, low), Math.max(top, low)) }])) as Put;
      for (const s of L.look('otafuku', put).says) heard.add(s);
    }
    expect([...heard].toSorted()).toEqual(L.SAYINGS.map((s: { id: string }) => s.id).toSorted());
  });
  it('names the part that went farthest, only when it is more than a finger off', () => {
    const put = sample('otafuku');
    put.no.x += 10;
    expect(L.worst('otafuku', put)).toBeNull();
    put.no.x += 38;
    expect(L.worst('otafuku', put)!.text).toBe('鼻が右へ 指3本ぶん');
    put.no.y -= 58;
    expect(L.worst('otafuku', put)!.text).toBe('鼻が右上へ 指5本ぶん');
  });
  it('says something else for another score, and tells of a paper that is hidden', () => {
    const put = sample('otafuku');
    expect(new Set([87, 61, 45, 10].map((pts) => L.plainLine(put, pts))).size).toBe(4);
    put.no = { ...put.er };
    expect(L.plainLine(put, 70)).toBe('右の目は鼻の下で かくれんぼ。');
  });
});

/** Somebody blindfolded who goes where the voices say, at a walking pace; `naive` takes every right for their own. */
function listen(round: number, seed: number, { naive = false, speed = 45 } = {}) {
  const g = M.beginMe(round, seed);
  let dir = [0, 0];
  let slow = 1;
  for (let k = 0; !g.over && k < 60 * 400; k++) {
    M.tickMe(g, 1 / 60);
    M.drag(g, (dir[0]! * speed * slow) / 60, (dir[1]! * speed * slow) / 60);
    for (const e of g.events.splice(0) as { type: string; id: string; word: string; text: string }[]) {
      if (e.type !== 'call') continue;
      if (e.word === 'haha') {
        dir = [0, 0];
        continue;
      }
      slow = e.text.startsWith('ちょい') ? 0.4 : 1;
      if (e.word === 'soko') {
        dir = [0, 0];
        M.drop(g);
      } else dir = L.toPaper(words[e.word]!, naive ? 0 : (L.PEOPLE as Record<string, { turn: number }>)[e.id]!.turn);
    }
  }
  return g.over ? (L.score(g.face, g.put as Put) as number) : 0;
}
describe('そこじゃない福笑い: あなたが目かくし', () => {
  it.each([0, 1, 2, 3, 4, 5])('gets a good face in round %i for who thinks of where the voice sits', (round) => {
    for (let seed = 1; seed < 8; seed++) expect(listen(round, seed, { speed: round === 2 ? 14 : 45 })).toBeGreaterThan(70);
  });
  it('never gets there when every right is taken for one\'s own', () => {
    for (const round of [1, 4]) for (let seed = 1; seed < 6; seed++) expect(listen(round, seed, { naive: true })).toBeLessThan(40);
  });
  it('needs patience with the old man, who sees where the hand was', () => {
    let late = 0;
    for (let seed = 1; seed < 8; seed++) if (listen(2, seed, { speed: 60 }) < 70) late++;
    expect(late).toBeGreaterThan(3);
  });
  it('says nothing in the family game, where the voices are real', () => {
    const g = M.beginMe(0, 1, true);
    for (let k = 0; k < 600; k++) M.tickMe(g, 1 / 60);
    expect(g.events).toEqual([]);
    for (const _ of L.PARTS) M.drop(g);
    expect(g.over).toBe(true);
  });
});
