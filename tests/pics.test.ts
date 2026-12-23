import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { pic, picAt } from '../src/lib/pic';
import { picFile, widthsOf } from '../scripts/lib/pic-kinds.mjs';
import list from '../src/data/pics.json';

const LIST = list as Record<string, { v: string; w: number[] }>;

describe('small copies of the pictures', () => {
  it('has a fresh copy of every picture in every width (after adding or changing one: node scripts/pics.mjs)', () => {
    const files = readdirSync('public', { recursive: true, encoding: 'utf8' }).filter((f) => !f.startsWith('_img') && !f.startsWith('og/') && widthsOf(f));
    expect(Object.keys(LIST).sort()).toEqual(files.sort());
    for (const f of files) {
      expect(createHash('sha1').update(readFileSync(`public/${f}`)).digest('hex').slice(0, 8), f).toBe(LIST[f].v);
      for (const w of LIST[f].w) expect(existsSync(`public/${picFile(f, w)}`), `${f} ${w}`).toBe(true);
    }
  });

  it('offers a phone two dots to a pixel, and leaves unknown pictures alone', () => {
    const name = Object.keys(LIST).find((f) => LIST[f].w.length === 4)!;
    const at = pic(`/${name}`, 113, 230);
    expect(at.src).toMatch(/^\/_img\/\d+\/.+\.avif\?v=[0-9a-f]{8}$/);
    expect(at.srcset!.split(', ')).toHaveLength(4);
    expect(at.sizes).toBe('(max-width: 720px) 19.1vw, 196px');
    expect(pic('/og.png', 100)).toEqual({ src: '/og.png' });
    expect(picAt(`/${name}`, 200)).toContain(`/_img/${LIST[name].w.find((w) => w >= 200)}/`);
  });
});
