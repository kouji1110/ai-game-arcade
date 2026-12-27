/** The colour a picture has at its right edge, found by the build: 「次はこれ」 goes on in it beside the picture. */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

export interface Wall {
  wall: string;
  ink: '#111216' | '#ffffff';
}
const PLAIN: Wall = { wall: '#1b1d23', ink: '#ffffff' };

const linear = (v: number) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
export const luminance = ([r, g, b]: readonly number[]): number => 0.2126 * linear(r!) + 0.7152 * linear(g!) + 0.0722 * linear(b!);

/** The ink that reads best on a colour, and the colour itself moved a little when neither ink reaches 4.6 to 1. */
export function wallFrom(rgb: readonly number[]): Wall {
  let c = [...rgb];
  const l = luminance(c);
  const dark = (l + 0.05) / (luminance([17, 18, 22]) + 0.05) >= 1.05 / (l + 0.05);
  const contrast = () => (dark ? (luminance(c) + 0.05) / (luminance([17, 18, 22]) + 0.05) : 1.05 / (luminance(c) + 0.05));
  for (let i = 0; i < 20 && contrast() < 4.6; i++) c = c.map((v) => (dark ? v + (255 - v) * 0.06 : v * 0.94));
  return { wall: `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`, ink: dark ? '#111216' : '#ffffff' };
}

const middle = (list: number[]) => list.toSorted((a, b) => a - b)[Math.floor(list.length / 2)]!;
const found = new Map<string, Promise<Wall>>();

/** `path` as the page writes it (`/play/x/poster.jpg`). Each picture is looked at once in a build. */
export function wallOf(path: string, root = 'public'): Promise<Wall> {
  const file = join(root, path);
  let wall = found.get(file);
  if (!wall) {
    wall = existsSync(file)
      ? sharp(file)
          .removeAlpha()
          .toColourspace('srgb')
          .resize(40, 40, { fit: 'fill' })
          .raw()
          .toBuffer()
          .then((px) => wallFrom([0, 1, 2].map((ch) => middle(Array.from({ length: 40 }, (_, y) => px[(y * 40 + 39) * 3 + ch]!)))))
      : Promise.resolve(PLAIN);
    found.set(file, wall);
  }
  return wall;
}
