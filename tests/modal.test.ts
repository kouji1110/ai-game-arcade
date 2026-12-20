import { describe, expect, it } from 'vitest';
import { shutOutside, type InertNode } from '../src/lib/modal';

interface Node extends InertNode {
  name: string;
  inert: boolean;
  children: Node[];
  parentElement: Node | null;
}

function el(name: string, children: Node[] = [], inert = false): Node {
  const node: Node = { name, children, parentElement: null, inert };
  for (const child of children) child.parentElement = node;
  return node;
}

describe('shutOutside', () => {
  const build = () => {
    const layer = el('layer');
    const cover = el('cover');
    const player = el('player', [cover, layer]);
    const actions = el('actions');
    const main = el('main', [player, actions]);
    const header = el('header');
    const already = el('already', [], true);
    const body = el('body', [header, main, already]);
    return { body, header, main, player, cover, layer, actions, already };
  };

  it('makes every branch outside the kept element inert and puts it back', () => {
    const t = build();
    const undo = shutOutside(t.layer);
    expect([t.cover.inert, t.actions.inert, t.header.inert]).toEqual([true, true, true]);
    expect([t.layer.inert, t.player.inert, t.main.inert, t.body.inert]).toEqual([false, false, false, false]);
    undo();
    expect([t.cover.inert, t.actions.inert, t.header.inert]).toEqual([false, false, false]);
    expect(t.already.inert).toBe(true);
  });

  it('stops climbing at the given ancestor', () => {
    const t = build();
    const undo = shutOutside(t.layer, t.player);
    expect(t.cover.inert).toBe(true);
    expect(t.actions.inert).toBe(false);
    undo();
    expect(t.cover.inert).toBe(false);
  });
});
