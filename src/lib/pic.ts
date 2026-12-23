/**
 * The attributes of an `<img>` that sends as little as possible: `<img {...pic('/covers/x.jpg', 113, 190)} alt="…">`.
 * `phone` and `wide` say how wide the picture stands on a 390px phone and on a computer, in CSS pixels. A phone with
 * three dots to a pixel gets two: nobody sees the third, and it would double the bytes. The copies are made by
 * scripts/pics.mjs; a picture that is not on its list is sent as it is.
 */
import list from '../data/pics.json';

interface PicAttrs {
  src: string;
  srcset?: string;
  sizes?: string;
}
const LIST = list as Record<string, { v: string; w: number[] }>;
const PHONE = 390;

export function pic(path: string, phone: number, wide = phone, at = 720): PicAttrs {
  const name = path.replace(/^\//, '');
  const found = LIST[name];
  if (!found) return { src: path };
  const url = (w: number) => `/_img/${w}/${name}.avif?v=${found.v}`;
  return {
    src: url(found.w.find((w) => w >= phone * 2) ?? found.w.at(-1)!),
    ...(found.w.length > 1 && {
      srcset: found.w.map((w) => `${url(w)} ${w}w`).join(', '),
      sizes: `(max-width: ${at}px) ${((phone / PHONE) * 66).toFixed(1)}vw, ${Math.round(wide * 0.85)}px`,
    }),
  };
}
/** One address, for pictures that scripts put in: the copy nearest to `width` pixels. */
export const picAt = (path: string, width: number): string => {
  const name = path.replace(/^\//, '');
  const found = LIST[name];
  return found ? `/_img/${found.w.find((w) => w >= width) ?? found.w.at(-1)}/${name}.avif?v=${found.v}` : path;
};
