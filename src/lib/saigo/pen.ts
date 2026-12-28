/** The few strokes the sixty pictures of さいごの1分 are drawn with (numbers-*.ts). Everything inside 400 × 400. */
export const INK = '#15161a';
export const PAPER = '#fffdf6';

export const rect = (x: number, y: number, w: number, h: number, f: string, rx = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"${rx ? ` rx="${rx}"` : ''}/>`;
export const circ = (x: number, y: number, r: number, f: string) => `<circle cx="${+x.toFixed(1)}" cy="${+y.toFixed(1)}" r="${r}" fill="${f}"/>`;
export const oval = (x: number, y: number, rx: number, ry: number, f: string) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}"/>`;
export const path = (d: string, f: string) => `<path d="${d}" fill="${f}"/>`;
export const line = (d: string, s: string, w: number, more = '') => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${more}/>`;
export const turn = (deg: number, x: number, y: number, s: string) => `<g transform="rotate(${deg} ${x} ${y})">${s}</g>`;
export const move = (x: number, y: number, s: string, scale = 1) => `<g transform="translate(${x} ${y})${scale === 1 ? '' : ` scale(${scale})`}">${s}</g>`;
/** The number itself, its middle on x and its foot on y. */
export const num = (x: number, y: number, size: number, f: string, say: string | number, more = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${f}"${more}>${say}</text>`;
export const times = <T>(n: number, draw: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => draw(i));

const SEGS: Record<string, string> = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
/** A figure of a digital clock, `w` wide and twice as high. */
export function seg(x: number, y: number, w: number, digit: string, f: string): string {
  const g = w * 0.1;
  const at: Record<string, string> = {
    a: `M${g} 0H${w - g}`, b: `M${w} ${g}V${w - g}`, c: `M${w} ${w + g}V${w * 2 - g}`, d: `M${g} ${w * 2}H${w - g}`,
    e: `M0 ${w + g}V${w * 2 - g}`, f: `M0 ${g}V${w - g}`, g: `M${g} ${w}H${w - g}`,
  };
  return move(x, y, `<path d="${[...SEGS[digit]!].map((s) => at[s]).join('')}" fill="none" stroke="${f}" stroke-width="${w * 0.2}" stroke-linecap="round"/>`);
}
