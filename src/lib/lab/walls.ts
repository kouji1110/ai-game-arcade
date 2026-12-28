/**
 * The wall each experiment stands on (its own page, and its turn on /lab/). All the questions on the same
 * yellow could not be told apart, and yellow is for what is pressed. The colour is the thing asked about: asphalt,
 * soba, cardboard, a mandarin. Neighbours in EXPERIMENTS never look alike (tests/lab.test.ts).
 */
export const WALLS: Readonly<Record<string, string>> = {
  nengajo: '#ec6a52',
  gyakuten: '#0b6e75',
  omikuji: '#c83c14',
  'nobiru-mochi': '#4a6b1f',
  himo: '#8fbf5a',
  erebeta: '#23518f',
  amidakuji: '#6fc7a0',
  gacha: '#c23b28',
  janken: '#2a2c78',
  daikon: '#dfe9c4',
  yukidama: '#3a74ab',
  harigane: '#d9a05b',
  'kazoe-aruki': '#5b3fa8',
  'make-make': '#17603f',
  kiru: '#8a1f3d',
  tanjobi: '#f4b3c0',
  michi: '#45505c',
  'monty-hall': '#7a2e8a',
  life: '#0f3d3e',
  bus: '#a8d0e6',
  senkyo: '#a63a1f',
  tomodachi: '#3558b8',
  hako: '#6b4a2f',
  ari: '#b9d08b',
  detarame: '#3a3350',
  koukan: '#b3243c',
  seki: '#0c5a86',
  saikoro: '#5a2a6e',
  mikan: '#f0913a',
  kasa: '#3c5a78',
  soba: '#d9c7a0',
  osaki: '#2f6b57',
  kensa: '#bfe3dc',
  watasu: '#8a4b1f',
  kiroku: '#a02c5a',
  hakushu: '#1f2f5c',
  ichimoji: '#7d5a16',
  shikaru: '#d3e0ea',
};

const INK = '#0f1014';
const light = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
export const contrast = (a: string, b: string) => {
  const [x, y] = [light(a), light(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
export const wallOf = (slug: string) => WALLS[slug] ?? '#45505c';
/** Black or white, whichever reads better on it. */
export const onWall = (wall: string) => (contrast(wall, INK) > contrast(wall, '#ffffff') ? INK : '#ffffff');
export const wallStyle = (slug: string) => `--wall:${wallOf(slug)};--on-wall:${onWall(wallOf(slug))}`;
