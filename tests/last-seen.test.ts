import { describe, expect, it } from 'vitest';
import { addLast, parseLast } from '../src/lib/last-seen';

const work = (n: number) => ({ href: `/games/g${n}/`, title: `題${n}`, pic: `/_img/160/g${n}.avif`, up: true });

describe('さっきの', () => {
  it('puts the newest first, each work once, six at most', () => {
    let raw: string | null = null;
    for (const n of [1, 2, 3, 1, 4, 5, 6, 7]) raw = addLast(raw, work(n));
    expect(parseLast(raw).map((x) => x.title)).toEqual(['題7', '題6', '題5', '題4', '題1', '題3']);
  });
  it('keeps nothing that could lead away from the site', () => {
    const bad = [{ href: 'https://example.com/', title: 'x' }, { href: '//example.com', title: 'x' }, { href: 'javascript:alert(1)', title: 'x' }, { href: '/ok/', title: '' }, null, 3];
    expect(parseLast(JSON.stringify([...bad, { href: '/ok/', title: 'よい', pic: 'data:image/png;base64,x' }]))).toEqual([{ href: '/ok/', title: 'よい' }]);
    for (const raw of [null, '{', '{}', '3']) expect(parseLast(raw)).toEqual([]);
  });
});
