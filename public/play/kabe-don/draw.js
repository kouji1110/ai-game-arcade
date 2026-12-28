/* 部屋の絵。かべ1枚と、足もとの小さい戸。となりの人は、手しか見えない */
export const C = { wall: '#6f7a3f', wall2: '#606a35', lit: '#808b4c', sand: '#8d9857', wood: '#3d2413', wood2: '#54351e', mat: '#b9a65c', mat2: '#a69450', edge: '#24301f', amber: '#ffb21e', cream: '#fff3d3', glow: '#ffcf6b', ink: '#1a160f', red: '#c8321f', blue: '#2f4a7a' };
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const P = (d, f, more = '') => `<path d="${d}" fill="${f}" ${more}/>`;
const L = (d, s, w, more = '') => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;

/** 横400（たて長）か、たて400（横長）にそろえた場所 */
export function plan(w, h) {
  const wide = w > h;
  const W = wide ? (400 * w) / h : 400;
  const H = wide ? 400 : (400 * h) / w;
  const floor = H - Math.min(wide ? 82 : 112, H * 0.215);
  const hatch = { w: 142, h: wide ? 88 : 96, x: W / 2 - 71 };
  hatch.y = floor - hatch.h;
  const top = wide ? 16 : 56;
  return { W, H, wide, floor, hatch, his: top + (hatch.y - top) * (wide ? 0.42 : 0.5), mine: hatch.y - (wide ? 22 : 34) };
}

export function room(p, night) {
  seed = 7;
  const { W, H, floor, hatch: h } = p;
  let sand = '';
  let dark = '';
  for (let i = 0; i < W * 0.9; i += 1) {
    const [x, y, r] = [rnd() * W, rnd() * floor, 0.6 + rnd() * 1.3];
    const d = `M${x.toFixed(1)} ${y.toFixed(1)}l${(r * 2).toFixed(1)} ${(rnd() * 2 - 1).toFixed(1)}`;
    if (i % 3) sand += d;
    else dark += d;
  }
  // たたみ。手前へ広がる
  const seams = [-0.62, 0.62].map((k) => L(`M${W / 2 + k * W * 0.42} ${floor}L${W / 2 + k * W * 0.72} ${H}`, C.edge, 7)).join('');
  let weave = '';
  for (let y = floor + 7; y < H; y += 6 + (y - floor) * 0.05) weave += `M0 ${y.toFixed(1)}H${W}`;
  const cal = p.wide ? { x: W / 2 - 250, y: 60 } : { x: 34, y: 62 };
  const clk = p.wide ? { x: W / 2 + 232, y: 96 } : { x: W - 68, y: 100 };
  const [hh, mm] = (night?.clock ?? '21:00').split(':').map(Number);
  const hand = (deg, len, w) => L(`M0 0L${(Math.sin((deg * Math.PI) / 180) * len).toFixed(1)} ${(-Math.cos((deg * Math.PI) / 180) * len).toFixed(1)}`, C.ink, w);
  return `
  <rect width="${W}" height="${floor}" fill="${C.wall}"/>
  <ellipse cx="${W / 2}" cy="${floor * 0.5}" rx="${W * 0.46}" ry="${floor * 0.43}" fill="${C.lit}" opacity=".55"/>
  <ellipse cx="${W / 2}" cy="${floor * 0.52}" rx="${W * 0.3}" ry="${floor * 0.3}" fill="${C.sand}" opacity=".4"/>
  ${L(sand, '#a8b26d', 1.2, 'opacity=".55"')}${L(dark, '#454d24', 1.3, 'opacity=".5"')}
  ${L(`M${W * 0.8} ${floor * 0.3}l-9 22 7 16-14 27 5 13`, '#4d5629', 1.6)}
  <rect width="${W}" height="${p.wide ? 13 : 46}" fill="${C.wood}"/><rect y="${p.wide ? 13 : 46}" width="${W}" height="4" fill="#2a180c"/>
  <rect width="15" height="${floor}" fill="${C.wood2}"/><rect x="15" width="3" height="${floor}" fill="#2a180c" opacity=".6"/>
  <rect x="${W - 15}" width="15" height="${floor}" fill="${C.wood2}"/><rect x="${W - 18}" width="3" height="${floor}" fill="#2a180c" opacity=".6"/>
  <g id="cal" transform="translate(${cal.x} ${cal.y})"><g class="swing"><rect x="-1" y="-7" width="64" height="10" rx="1.5" fill="#1f2a4c"/><rect width="62" height="76" fill="#fbf6e6"/><rect y="76" width="62" height="3" fill="#d8cfb2"/>
    <text x="31" y="19" font-size="11" text-anchor="middle" fill="${C.ink}">${night?.day ? '12月' : '1月'}</text><text x="31" y="60" font-size="40" text-anchor="middle" fill="${night?.day ? C.ink : C.red}" font-family="Reggae, sans-serif" id="calDay">${night?.day ?? 1}</text></g></g>
  <g transform="translate(${clk.x} ${clk.y})"><circle r="34" fill="${C.wood}"/><circle r="28" fill="#f4ecd6"/>${[0, 90, 180, 270].map((d) => `<rect x="-1.5" y="-25" width="3" height="6" fill="${C.ink}" transform="rotate(${d})"/>`).join('')}<g id="hands">${hand((hh % 12) * 30 + mm / 2, 14, 4)}${hand(mm * 6, 21, 2.6)}</g><circle r="3" fill="${C.red}"/></g>
  <g id="tv" aria-hidden="true"></g>
  <rect y="${floor - 7}" width="${W}" height="7" fill="${C.wood2}"/>
  <rect y="${floor}" width="${W}" height="${H - floor}" fill="${C.mat}"/>${L(weave, C.mat2, 1.4)}${seams}
  <path id="beam" d="M${h.x} ${floor}H${h.x + h.w}L${h.x + h.w + 70} ${H}H${h.x - 70}Z" fill="#ffe6a0" opacity="0"/>
  <clipPath id="hole"><rect x="${h.x}" y="${h.y}" width="${h.w}" height="${h.h}"/></clipPath>
  <rect x="${h.x - 9}" y="${h.y - 9}" width="${h.w + 18}" height="${h.h + 9}" fill="${C.wood}"/>
  <g clip-path="url(#hole)">
    <rect x="${h.x}" y="${h.y}" width="${h.w}" height="${h.h}" fill="#f0a02c"/>
    <rect x="${h.x}" y="${h.y + h.h - 24}" width="${h.w}" height="24" fill="#d9b75c"/>
    <path d="M${h.x + 6} ${h.y + h.h - 22}q16 -40 60 -38t62 38Z" fill="${C.red}"/>${L(`M${h.x + 26} ${h.y + h.h - 24}q6 -26 20 -33M${h.x + 58} ${h.y + h.h - 24}q3 -30 6 -36M${h.x + 92} ${h.y + h.h - 24}q-3 -26 -13 -34`, '#f3d9a0', 3)}
    <g id="behind"></g>
    <g id="door"><rect x="${h.x}" y="${h.y}" width="${h.w}" height="${h.h}" fill="#e9dcb8"/><rect x="${h.x}" y="${h.y}" width="${h.w}" height="5" fill="#2b2015"/><rect x="${h.x}" y="${h.y}" width="5" height="${h.h}" fill="#2b2015"/>
      ${L([0, 1, 2].map((r) => `M${h.x + 6} ${h.y + h.h - 12 - r * 12}${'q9 -12 18 0'.repeat(8)}`).join(''), '#8fa3ab', 2.4)}<circle cx="${h.x + 20}" cy="${h.y + h.h * 0.45}" r="8" fill="#2b2015"/><circle cx="${h.x + 20}" cy="${h.y + h.h * 0.45}" r="5" fill="#6b5232"/></g>
  </g>
  <clipPath id="below"><rect x="0" y="${h.y}" width="${W}" height="${H - h.y}"/></clipPath>`;
}

export const tvText = (p, v) => {
  if (!v) return '';
  const size = v > 1 ? 62 : 44;
  const at = p.wide ? [[0.3, 0.86], [0.7, 0.84], [0.38, 0.36], [0.63, 0.34]] : [[0.36, 0.36], [0.62, 0.52], [0.3, 0.66], [0.7, 0.8]];
  const top = p.wide ? 20 : 90;
  return at.slice(0, v > 1 ? 4 : 3).map(([x, y], i) => `<g transform="translate(${p.W * x} ${top + (p.hatch.y - top) * y})"><text class="haha h${i}" font-family="Reggae, sans-serif" font-size="${size}" text-anchor="middle" fill="#3f4722" opacity=".62">${i % 2 ? 'アハハ' : 'ワハハ'}</text></g>`).join('');
};

/** 物。原点は、置いた所のまん中の下 */
export const DAIKON = `${P('M-52 -13C-40 -27 26 -27 40 -20C50 -15 50 -4 40 0C22 5 -36 0 -52 -13Z', '#fffaf0', 'stroke="#8d8258" stroke-width="2"')}${P('M-52 -13C-40 -2 20 2 44 -3C36 4 -36 0 -52 -13Z', '#d9d3b8')}${P('M30 -23C42 -23 49 -16 47 -8C45 -1 38 1 32 1C38 -6 38 -16 30 -23Z', '#b9cf7a')}${L('M46 -13C58 -26 66 -26 74 -32M46 -11C60 -14 70 -12 80 -16M46 -9C58 -4 64 -4 74 -1', '#2f6b34', 7)}${L('M-20 -20l9 3M-2 -7l10 1M12 -19l7 2', '#c9c2a4', 1.8)}`;
export const MIKAN = [[-17, 0], [17, 0], [0, -20]].map(([x, y]) => `<ellipse cx="${x}" cy="${y - 13}" rx="16.5" ry="13.5" fill="#f58a1f"/><ellipse cx="${x - 5}" cy="${y - 18}" rx="5" ry="3" fill="#ffb95c"/><path d="M${x - 4} ${y - 25}l4 3 5 -4 -2 6Z" fill="#2f6b34"/>`).join('');
export const CAT = `${P('M-38 0C-46 -30 -30 -50 -4 -48C26 -47 42 -26 38 0Z', '#26211c')}${P('M30 -4C52 -2 54 -22 44 -30C40 -34 34 -30 38 -25C44 -16 38 -12 28 -13Z', '#26211c')}${P('M-24 0C-24 -14 -8 -16 -4 0ZM4 0C4 -10 18 -10 18 0Z', '#f7efdd')}
<g class="head">${P('M-44 -44L-46 -72L-28 -62C-22 -64 -12 -64 -7 -62L10 -72L9 -44C8 -28 -6 -22 -18 -22C-32 -22 -44 -30 -44 -44Z', '#26211c')}${P('M-18 -56C-10 -44 -4 -38 -2 -30C-8 -24 -28 -24 -34 -30C-32 -38 -25 -44 -18 -56Z', '#f7efdd')}${L('M-37 -43q5 5 10 0M-9 -43q5 5 10 0', '#ffcf3d', 3)}${P('M-21 -37h6l-3 4Z', '#d9705e')}${L('M-18 -33v3q-4 4 -7 1M-18 -30q4 4 7 1', '#26211c', 1.7)}</g>`;
export const POT = `<g class="steam">${L('M-16 -62q-8 -9 0 -18t0 -18M14 -62q-8 -9 0 -18t0 -18', '#fff8e6', 5, 'opacity=".75"')}</g>${P('M-46 -30H46C46 -8 30 0 0 0S-46 -8 -46 -30Z', '#4a2a1c')}${P('M-60 -32h16v10h-10ZM60 -32h-16v10h10Z', '#4a2a1c')}${P('M-48 -31C-44 -50 -22 -56 0 -56S44 -50 48 -31Z', '#8c4a2a')}${P('M-9 -55C-9 -66 9 -66 9 -55Z', '#4a2a1c')}${L('M-34 -39q17 -8 34 -8t34 8', '#e8c998', 3)}`;
/** 31日。からのなべに、ねこが入っている。ふたが少し浮いて、目としっぽ。となりの人は気づいていない */
export const LAIR = `${P('M-46 -30H46C46 -8 30 0 0 0S-46 -8 -46 -30Z', '#4a2a1c')}${P('M-60 -32h16v10h-10ZM60 -32h-16v10h10Z', '#4a2a1c')}<path d="M-44 -31L-42 -46H42L44 -31Z" fill="#120d08"/>
<g class="tail">${L('M38 -36C58 -40 62 -58 52 -70', '#26211c', 9)}</g>
<g class="eyes">${[-13, 13].map((x) => `<ellipse cx="${x}" cy="-38" rx="7.5" ry="5.6" fill="#ffcf3d"/><ellipse cx="${x}" cy="-38" rx="1.9" ry="4.8" fill="#120d08"/>`).join('')}</g>
<g class="lid" transform="translate(0 -15) rotate(-5)">${P('M-48 -31C-44 -50 -22 -56 0 -56S44 -50 48 -31Z', '#8c4a2a')}${P('M-9 -55C-9 -66 9 -66 9 -55Z', '#4a2a1c')}${L('M-34 -39q17 -8 34 -8t34 8', '#e8c998', 2.5)}</g>`;
/** ふたをとった、大きいなべ。むこうと、こちらの箸 */
export const OPENPOT = `<g class="steam">${L('M-30 -58q-9 -12 0 -22t0 -22M4 -62q-9 -12 0 -22t0 -22M36 -58q-9 -12 0 -22t0 -22', '#fff8e6', 6, 'opacity=".7"')}</g>${P('M-68 -36H68C68 -8 42 4 0 4S-68 -8 -68 -36Z', '#4a2a1c')}<ellipse cy="-36" rx="68" ry="20" fill="#8c4a2a"/><ellipse cy="-36" rx="59" ry="15" fill="#e2b45a"/>
${[[-34, -38], [-8, -31], [18, -40], [40, -34], [-14, -44]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="12" ry="5.5" fill="#fffaf0"/><ellipse cx="${x}" cy="${y}" rx="7" ry="3" fill="#ead9ab"/>`).join('')}${L('M-22 -36l9 -4M28 -32l10 2M4 -44l8 1', '#2f6b34', 5)}`;

/** となりの人の手。はんてんの袖から。手のひらの下が原点 */
export const ARM = `${P('M-33 -190L-29 -62C-22 -54 22 -54 29 -62L33 -190Z', C.blue)}${L('M-19 -190L-17 -60M0 -190V-57M19 -190L17 -60', '#e8dcc0', 3)}${P('M-31 -68C-22 -58 22 -58 31 -68L30 -52C20 -44 -20 -44 -30 -52Z', '#1b2b4c')}${P('M-17 -50H17C24 -34 25 -20 21 -8C20 1 12 2 11 -5C10 3 1 4 0 -3C-2 4 -11 3 -11 -5C-14 1 -21 0 -21 -8C-31 -14 -32 -28 -27 -36Z', '#e9b48b')}${L('M11 -5V-19M0 -3V-18M-11 -5V-19', '#b9785a', 2)}`;
/** わたしのこぶし。かべをたたく */
export const FIST = `${P('M-24 150L-21 34C-12 26 12 26 21 34L24 150Z', '#a43a2a')}${P('M-24 44C-12 34 12 34 24 44L23 60C12 52 -12 52 -23 60Z', '#7a2519')}${P('M-19 40C-30 22 -31 -4 -26 -14C-22 -23 -12 -22 -9 -17C-6 -24 5 -24 7 -17C11 -22 20 -20 22 -12C29 -10 30 4 26 16C24 26 20 34 18 40Z', '#f0c09a')}${L('M-9 -17C-11 -8 -10 -2 -8 3M7 -17C5 -8 6 -2 8 3M22 -12C19 -6 20 0 21 4', '#c0835f', 2.4)}${L('M-27 14C-16 6 -2 10 4 16', '#c0835f', 2.4)}`;
