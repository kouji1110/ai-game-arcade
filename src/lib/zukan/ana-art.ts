/** The sixteen grounds of 図鑑「穴」. Every one is a square from -800 to 800 round a hole of radius 100, drawn to the scale of its hole (`unitsOf`). */
import { HOLES, KOME, unitsOf } from './ana';

const R = 100;
const f = (n: number) => String(Math.round(n * 10) / 10);
function seeded(seed: number): () => number {
  let s = seed;
  return () => ((s = (s * 48271) % 2147483647) / 2147483647);
}
const rect = (x: number, y: number, w: number, h: number, fill: string, r = 0) => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${fill}"${r ? ` rx="${r}"` : ''}/>`;
const circ = (x: number, y: number, r: number, fill: string, more = '') => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${fill}"${more}/>`;
const path = (d: string, fill: string, more = '') => `<path d="${d}" fill="${fill}"${more}/>`;
const line = (d: string, stroke: string, w: number, more = '') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${more}/>`;
const ring = (r: number, w: number, stroke: string, more = '') => `<circle r="${f(r)}" fill="none" stroke="${stroke}" stroke-width="${f(w)}"${more}/>`;
const at = (a: number, r: number): [number, number] => [Math.cos(a) * r, Math.sin(a) * r];
const p = (a: number, r: number) => at(a, r).map(f).join(' ');
const turn = (deg: number, s: string) => `<g transform="rotate(${f(deg)})">${s}</g>`;
const move = (x: number, y: number, deg: number, s: string) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(deg)})">${s}</g>`;
const words = (x: number, y: number, size: number, text: string, fill: string, anchor = 'start') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="${anchor}" font-weight="700">${text}</text>`;
const many = <T>(n: number, make: (i: number) => T) => Array.from({ length: n }, (_, i) => make(i));
/** A closed shape round the hole whose edge is not quite a circle. */
function rough(r: number, by: number, seed: number, n = 40): string {
  const rnd = seeded(seed);
  const pts = many(n, (i) => at((i / n) * Math.PI * 2, r + (rnd() - 0.5) * by * 2));
  const mid = (a: [number, number], b: [number, number]) => `${f((a[0] + b[0]) / 2)} ${f((a[1] + b[1]) / 2)}`;
  return `M${mid(pts[n - 1]!, pts[0]!)}${pts.map((q, i) => `Q${f(q[0])} ${f(q[1])} ${mid(q, pts[(i + 1) % n]!)}`).join('')}Z`;
}
const all = (fill: string) => rect(-800, -800, 1600, 1600, fill);

function mado(): string {
  const rnd = seeded(11);
  // Frost grows away from the hole, never into the draught beside it.
  const feather = (a: number, from: number, long: number) => {
    let d = `M${p(a, from)}L${p(a, from + long)}`;
    for (let q = 0.12; q < 0.95; q += 0.11) {
      const l = long * 0.3 * (1.05 - q);
      const [x, y] = at(a, from + long * q);
      for (const side of [-1, 1]) { const [u, v] = at(a + side * 0.85, l); d += `M${f(x)} ${f(y)}l${f(u)} ${f(v)}`; }
    }
    return d;
  };
  const d = many(23, (i) => feather((i / 23) * Math.PI * 2 + (rnd() - 0.5) * 0.12, 150 + rnd() * 46, 190 + rnd() * 250)).join('');
  return all('#4f9fdc') + rect(-800, 60, 1600, 740, '#8cc6ea') + path('M-800 190Q-600 90-420 170T-80 150T260 190T560 130T800 190V800H-800Z', '#f4f9fc') + path('M-800 420Q-520 330-250 420T300 400T800 440V800H-800Z', '#d7e8f2')
    + path('M800-620L250-420Q180-390 240-372L800-440Z', '#e9eef3') + path('M800-560L400-425 800-470Z', '#b9c6d2') + rect(560, -470, 120, 46, '#d8402f', 6)
    + line(d, '#ffffff', 7, ' opacity=".94"') + ring(R + 9, 18, '#dff1fb') + ring(R + 21, 6, '#7fb4d6');
}
function cap(): string {
  // Seen from its tip, on the wood of a desk: the cap is 9 mm across.
  const u = unitsOf({ mm: 2 }, 1);
  return all('#e2a86d') + many(13, (i) => line(`M-800 ${-740 + i * 122}Q-300 ${-790 + i * 122 + (i % 3) * 40} 200 ${-740 + i * 122}T800 ${-760 + i * 122}`, i % 2 ? '#d1935a' : '#edbb86', 14)).join('')
    + circ(46, 60, u * 4.6, '#b87b45') + path(`M-96-380L-78-780Q0-830 78-780L96-380Z`, '#12469c') + path('M-46-400L-38-740Q0-764 38-740L46-400Z', '#2f74d8')
    + circ(0, 0, u * 4.6, '#12469c') + circ(0, 0, u * 4.1, '#1f5fc4') + circ(0, 0, u * 2.9, '#2f74d8') + line(`M${p(-2.6, u * 3.5)}A${u * 3.5} ${u * 3.5} 0 0 1 ${p(-1.75, u * 3.5)}`, '#a9ccff', 26) + circ(0, 0, R + 34, '#1f5fc4') + ring(R + 8, 16, '#0d357a');
}
function goen(): string {
  const r = unitsOf({ mm: 5 }, 11);
  const [lo, mid, hi] = ['#a97722', '#dcab45', '#f4d488'];
  const teeth = many(16, (i) => turn(i * 22.5, rect(-17, -(R + 62), 34, 40, hi, 5))).join('');
  // The ear of rice bends over the hole from the left, the water lies below it.
  const ear = many(12, (i) => { const a = -2.75 + i * 0.2; const [x, y] = at(a, 292 + (i % 2) * 34); return `<ellipse cx="${f(x)}" cy="${f(y)}" rx="44" ry="19" fill="${hi}" transform="rotate(${f((a * 180) / Math.PI + 62)} ${f(x)} ${f(y)})"/>`; }).join('');
  const sea = many(6, (i) => { const y = 196 + i * 34; const x = Math.sqrt(Math.max(0, 392 ** 2 - y ** 2)); return line(`M${f(-x)} ${y}H${f(x)}`, hi, 9); }).join('');
  return all('#b23a2f') + many(9, (i) => many(9, (k) => { const [x, y] = [-800 + i * 200 + (k % 2) * 100, -800 + k * 200]; return path(`M${x - 34} ${y}L${x} ${y - 34}L${x + 34} ${y}L${x} ${y + 34}Z`, '#c65145'); }).join('')).join('')
    + circ(18, 26, r + 6, '#7f211a') + circ(0, 0, r, lo) + circ(0, 0, r - 12, mid) + ring(r - 26, 7, lo) + line(`M${p(-3.0, 262)}A262 262 0 0 1 ${p(-0.42, 262)}`, hi, 12) + ear + sea
    + teeth + ring(R + 26, 30, hi) + ring(R + 6, 12, lo);
}
function punch(): string {
  const [ink, soft] = ['#23252b', '#8d9199'];
  const row = (y: number, t: string, x = -330) => words(x, y, 74, t, soft);
  return all('#a7774c') + many(9, (i) => rect(-800, -780 + i * 180, 1600, 7, '#956539')).join('') + rect(-386, -800, 1300, 1600, '#7a522f') + rect(-400, -800, 1300, 1600, '#fbfaf5')
    + row(-560, 'ことしの忘年会について') + row(-400, 'おくれた人は、ぜんぶ払う') + row(-232, 'ことに決まりました。')
    + words(-122, 40, 112, '集合', ink, 'end') + words(122, 40, 112, '時', ink) + words(246, 40, 112, '駅前です', ink)
    + row(232, '時間をまちがえないように、') + row(376, 'この紙は大事にとじて') + row(520, 'おいてください。')
    + ring(R + 5, 7, '#cfcabd') + path(`M${p(0.4, R + 1)}l34 8-26 14Z`, '#fbfaf5');
}
function renkon(): string {
  const rnd = seeded(5);
  const holes = many(9, (i) => {
    const a = (i / 9) * Math.PI * 2 + 0.2;
    const [x, y] = at(a, 372 + (i % 2) * 16);
    return `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(112 + rnd() * 22)}" ry="${f(84 + rnd() * 14)}" fill="#3a2a22" stroke="#d9bf95" stroke-width="16" transform="rotate(${f((a * 180) / Math.PI)} ${f(x)} ${f(y)})"/>`;
  }).join('');
  return all('#c8875a') + many(14, (i) => line(`M-800 ${-760 + i * 116}Q0 ${-800 + i * 116 + (i % 4) * 26} 800 ${-756 + i * 116}`, i % 3 ? '#b87648' : '#d99b6e', 9)).join('')
    + path(rough(640, 14, 3), '#8f5a34', ' transform="translate(16 26)"') + path(rough(634, 12, 3), '#c99a68') + path(rough(598, 9, 8), '#f8ebd0')
    + many(70, () => { const a = rnd() * 6.283; const r = 180 + rnd() * 390; return line(`M${p(a, r)}L${p(a, r + 14 + rnd() * 18)}`, '#e8d3a9', 5); }).join('') + holes
    + line(`M${p(1.0, 210)}Q${p(1.3, 330)} ${p(1.12, 560)}`, '#ffffff', 3) + ring(R + 11, 22, '#e2c99d');
}
function cd(): string {
  const u = unitsOf({ mm: 15 }, 1);
  const out = u * 60;
  const inner = u * 23;
  const hues = ['#ff6b6b', '#ffb84d', '#f7ec6e', '#7fe08a', '#5fc9f0', '#8a8cf5', '#d57bea'];
  const fan = (from: number, wide: number) => many(28, (i) => { const [a, b] = [from + (wide * i) / 28, from + (wide * (i + 1.08)) / 28]; return path(`M${p(a, inner)}L${p(a, out - 8)}L${p(b, out - 8)}L${p(b, inner)}Z`, hues[Math.floor((i / 28) * 7)]!, ' opacity=".82"'); }).join('');
  return all('#2c2c39') + circ(20, 30, out, '#121218') + circ(0, 0, out, '#c9ced8') + circ(0, 0, out - 8, '#aeb5c2') + fan(-1.25, 0.62) + fan(1.9, 0.62) + fan(0.1, 0.24) + fan(3.24, 0.24)
    + many(9, (i) => ring(inner + 46 + i * 56, 2, '#ffffff', ' opacity=".5"')).join('') + circ(0, 0, inner, '#e4e8ee') + circ(0, 0, u * 19, '#3a3a48') + circ(0, 0, u * 17.4, '#dfe4ea') + ring(u * 13, 5, '#b7bec9') + ring(R + 6, 12, '#ffffff');
}
function roll(): string {
  const u = unitsOf({ mm: 38 }, 1);
  const out = u * 60;
  // Tiles, the roll on the wall, and the end of the paper hanging down in front of them.
  const tiles = many(9, (i) => many(9, (k) => rect(-800 + i * 190 - 60, -800 + k * 190 - 40, 182, 182, (i * 3 + k * 5) % 11 === 0 ? '#58a3c2' : '#7dbcd6', 8)).join('')).join('');
  const turns = many(15, (i) => ring(R + 30 + i * ((out - R - 40) / 15), 2.6, i % 4 === 1 ? '#c9c1b0' : '#e0d9ca')).join('');
  return all('#5c9db9') + tiles + circ(26, 34, out, '#3f7f9c') + rect(out - 34 + 26, 34, 40, 800, '#3f7f9c') + rect(out - 40, 0, 40, 800, '#efe9dc') + many(5, (i) => line(`M${f(out - 38)} ${150 + i * 150}h36`, '#c9c1b0', 4, ' stroke-dasharray="4 8"')).join('')
    + circ(0, 0, out, '#f8f4ea') + turns + ring(R + 12, 24, '#b98a5a') + line(`M${p(-2.6, R + 14)}A${R + 14} ${R + 14} 0 0 1 ${p(-1.3, R + 14)}`, '#d9ae7d', 7) + ring(R + 2, 5, '#8a6138');
}
function golf(): string {
  const ball = unitsOf({ mm: 108 }, 42.7) / 2;
  const rnd = seeded(21);
  return all('#3f9a4b') + many(5, (i) => path(`M${-800 + i * 400}-800h200l-120 1600h-200Z`, '#4aa956')).join('')
    + many(150, () => { const [x, y] = [rnd() * 1600 - 800, rnd() * 1600 - 800]; return Math.hypot(x, y) < 130 ? '' : line(`M${f(x)} ${f(y)}l${f(rnd() * 10 - 5)}-18`, rnd() > 0.5 ? '#57b862' : '#358841', 5); }).join('')
    // The line it came along ends a hair's breadth from the edge.
    + line('M640 760Q300 470 172 118', '#6cc776', 26, ' opacity=".8"') + ring(R + 5, 10, '#f5f5ef') + `<ellipse cx="190" cy="106" rx="${f(ball)}" ry="${f(ball * 0.6)}" fill="#2a7336"/>` + circ(168, 74, ball, '#ffffff') + many(6, (i) => circ(156 + (i % 3) * 13, 64 + Math.floor(i / 3) * 14, 3.4, '#cfd6d0')).join('');
}
function kora(): string {
  const rnd = seeded(8);
  const bolt = (i: number) => { const [x, y] = at((i / 12) * Math.PI * 2 + 0.13, 196); return circ(x + 3, y + 5, 21, '#4b2415') + path(many(6, (k) => `${k ? 'L' : 'M'}${f(x + Math.cos(k * 1.047 + i) * 20)} ${f(y + Math.sin(k * 1.047 + i) * 20)}`).join('') + 'Z', '#b7693a') + circ(x - 3, y - 4, 8, '#dc9159'); };
  return all('#8b8f86') + many(60, () => path(rough(20 + rnd() * 34, 9, 1 + Math.floor(rnd() * 900), 7), ['#777b73', '#a1a59b', '#6b6f68'][Math.floor(rnd() * 3)]!, ` transform="translate(${f(rnd() * 1600 - 800)} ${f(rnd() * 1600 - 800)})"`)).join('')
    + line('M-800-420Q-420-300-300-520T-60-800M420 800Q360 520 560 430T800 300M-800 460Q-560 420-470 560T-420 800', '#54584f', 11) + path('M-800-800H-250Q-330-640-520-600T-800-420Z', '#eef3f4') + path('M800 800H330Q420 660 610 640T800 470Z', '#eef3f4')
    // The lid, taken off for the picture only.
    + move(470, -330, 14, circ(12, 18, 236, '#5b5e57') + circ(0, 0, 232, '#7d3b20') + circ(0, 0, 208, '#a4552c') + line('M-70 0a70 70 0 0 1 140 0', '#5e2a15', 24) + path(rough(70, 24, 31, 12), '#c67a42', ' transform="translate(-96 96)"'))
    + circ(8, 14, 250, '#5b5e57') + circ(0, 0, 246, '#8a4224') + circ(0, 0, 226, '#a85a30') + path(rough(48, 20, 14, 10), '#c97f48', ' transform="translate(-150 -120)"') + many(12, bolt).join('') + ring(R + 22, 44, '#6b3019') + ring(R + 5, 10, '#d08a52');
}
function manhole(): string {
  const rnd = seeded(17);
  const lid = circ(8, 12, 108, '#26282c') + circ(0, 0, 105, '#8b8f96') + circ(0, 0, 92, '#6d7178') + many(6, (i) => turn(i * 60, path('M-13-24L0-84L13-24Z', '#a8acb3'))).join('') + circ(0, 0, 20, '#a8acb3');
  const cone = (x: number, y: number) => rect(x - 40, y - 40, 80, 80, '#d95a1b', 10) + circ(x, y, 33, '#f57c2e') + circ(x, y, 22, '#ffffff') + circ(x, y, 12, '#f57c2e');
  return all('#4a4d53') + many(210, () => circ(rnd() * 1600 - 800, rnd() * 1600 - 800, 3 + rnd() * 5, rnd() > 0.5 ? '#5a5e65' : '#3d4045')).join('')
    + rect(-800, 420, 1600, 64, '#f1efe6') + rect(-800, 560, 1600, 240, '#b9b4a8') + many(9, (i) => rect(-800 + i * 180, 560, 8, 240, '#99948a')).join('') + rect(-430, -800, 60, 1070, '#f1efe6') + rect(520, -800, 60, 300, '#f1efe6') + rect(520, -330, 60, 300, '#f1efe6')
    + move(258, -58, 24, lid) + cone(-190, -190) + cone(-210, 186) + cone(186, 206) + cone(80, -262) + ring(R + 13, 26, '#83878e') + ring(R + 2, 5, '#c3c7cd');
}
function koori(): string {
  const rnd = seeded(29);
  const shoe = (x: number, y: number, d: number) => move(x, y, d, `<ellipse rx="22" ry="46" fill="#bcd9e6"/><ellipse cy="58" rx="17" ry="20" fill="#bcd9e6"/>`);
  return all('#e6f3f8') + many(16, (i) => line(`M-800 ${-770 + i * 104}q200-${40 + rnd() * 40} 420 0t430 6 420-10 400 0`, i % 2 ? '#d3e8f1' : '#f7fcfe', 16)).join('')
    + many(7, (i) => shoe(-560 + i * 62 + (i % 2) * 74, 690 - i * 92, 34)).join('')
    // The hose with the hot water comes in from the right, the string of sensors waits on the left.
    + line('M800-560Q420-640 330-380T96-150Q30-96 0 0', '#23272e', 46) + line('M800-572Q412-652 318-388T84-158', '#5a616c', 9)
    + line('M-800-330Q-500-420-300-280', '#2d3540', 9) + many(4, (i) => { const [x, y] = [[-700, -362], [-560, -374], [-430, -346], [-318, -290]][i]!; return circ(x + 5, y + 8, 33, '#b9d5e2') + circ(x, y, 32, '#e7a83a') + circ(x - 9, y - 10, 11, '#ffe3a1') + rect(x - 34, y - 5, 68, 10, '#2d3540'); }).join('')
    + line('M420 300V120', '#7b4a2a', 11) + path('M420 122l130 34-130 40Z', '#e0452f') + path(rough(196, 24, 6), '#c4e1ed') + path(rough(152, 14, 12), '#8fc4da') + ring(R + 9, 18, '#5aa3c2');
}
function darvaza(): string {
  const rnd = seeded(37);
  const u = unitsOf({ mm: 70_000 }, 1000);
  const flames = many(46, (i) => { const a = (i / 46) * Math.PI * 2; const l = 14 + rnd() * 26; return path(`M${p(a - 0.07, R + 2)}Q${p(a - 0.03, R + l * 0.6)} ${p(a + 0.03, R + l)}Q${p(a + 0.05, R + l * 0.4)} ${p(a + 0.08, R + 2)}Z`, i % 3 ? '#ff9a2e' : '#ffd35c'); }).join('');
  const people = many(17, (i) => { const a = 0.3 + i * 0.34 + rnd() * 0.12; const r = 178 + rnd() * 40; const [x, y] = at(a, r); return line(`M${f(x)} ${f(y)}L${p(a, r + 34)}`, '#5e2c18', u * 0.7) + circ(x, y, u * 0.8, '#fff0d0'); }).join('');
  const car = (x: number, y: number, d: number, c: string) => move(x, y, d, rect(-u * 2.2, -u, u * 4.4, u * 2, c, 1.5) + rect(-u * 0.9, -u * 0.8, u * 1.7, u * 1.6, '#20130f'));
  return all('#3a2016') + many(5, (i) => circ(0, 0, 620 - i * 92, ['#4a2818', '#5f331c', '#7c4320', '#a55a26', '#d57c2e'][i]!)).join('') + many(120, () => { const a = rnd() * 6.283; const r = 170 + rnd() * 620; return line(`M${p(a, r)}l${f(8 + rnd() * 18)} ${f(rnd() * 6 - 3)}`, r > 500 ? '#583322' : '#8f4f26', 4); }).join('')
    + line('M-800 330Q-420 300-300 210T-180 60M-800 350Q-410 320-286 226T-168 74M800-520Q500-430 330-250T190-90M800-536Q490-446 318-262T178-100', '#6b3a1f', 4) + people + car(-262, 178, -38, '#e8e2d5') + car(-306, 212, -36, '#c8402c') + car(296, -214, -46, '#dfe6ea')
    + many(5, (i) => move(-420 + i * 44, -330 + (i % 2) * 30, i * 14, path('M-14 11L0-13L14 11Z', '#f4d9a5') + path('M0-13L14 11H4Z', '#c79a5a'))).join('') + path(rough(R + 16, 6, 9), '#ffb347') + flames;
}
function umi(): string {
  const rnd = seeded(41);
  const u = unitsOf({ mm: 318_000 }, 1000);
  const reef = many(120, () => { const a = rnd() * 6.283; const r = 330 + rnd() * 470; const [x, y] = at(a, r); return path(rough(12 + rnd() * 40, 11, 1 + Math.floor(rnd() * 900), 9), ['#2c9aa2', '#69c9bd', '#a9ddc2', '#1f8794'][Math.floor(rnd() * 4)]!, ` transform="translate(${f(x)} ${f(y)})"`); }).join('');
  return all('#38b3b6') + path('M-800-800H800V-560Q420-420 60-560T-800-470Z', '#1b8f9f') + path('M-800 800H800V620Q300 480-160 610T-800 560Z', '#7fd6c8') + reef
    + path(rough(262, 26, 13), '#59c6bd') + path(rough(206, 18, 23), '#d8e7b4') + path(rough(176, 13, 33), '#a3cf9f') + path(rough(148, 9, 43), '#2f9fa8') + ring(R + 12, 26, '#0b5f7c') + ring(R + 2, 6, '#063c55')
    // A boat of fifteen metres.
    + line('M430-250Q360-190 262-150', '#ffffff', 6, ' opacity=".85"') + line('M420-268Q346-206 258-158', '#ffffff', 3, ' opacity=".6"') + move(252, -147, 156, path(`M${f(-u * 7)}-3H${f(u * 4)}L${f(u * 8)} 0L${f(u * 4)} 3H${f(-u * 7)}Z`, '#ffffff'));
}
function mir(): string {
  const rnd = seeded(53);
  const u = unitsOf({ mm: 1.2e6 }, 1000);
  const block = (x: number, y: number) => { const w = 15 + rnd() * 16; return rect(x + 3, y + 4, w, 9, '#4f4c3b') + rect(x, y, w, 9, ['#e9e2d2', '#d98f72', '#8fb0bd', '#e8c983'][Math.floor(rnd() * 4)]!); };
  const town = many(13, (r) => many(15, (c) => (rnd() < 0.16 ? '' : block(-500 + c * 42 + (r % 2) * 5, 178 + r * 29))).join('')).join('');
  const trees = many(170, () => { const [x, y] = [rnd() * 1600 - 800, rnd() * 1600 - 800]; return (x > -540 && x < 170 && y > 140 && y < 580) || Math.hypot(x, y) < 210 ? '' : circ(x, y, 7 + rnd() * 10, rnd() > 0.5 ? '#4c6440' : '#6d8353'); }).join('');
  return all('#7d8c62') + trees + line('M-800-330Q-520-260-430-430T-90-620T800-700', '#6fa3b3', 30) + move(520, 330, -28, rect(-250, -18, 500, 36, '#a7a596') + line('M-220 0H220', '#efeee4', 3, ' stroke-dasharray="22 16"')) + rect(-530, 156, 690, 412, '#8f8c74', 26)
    + many(4, (i) => rect(-530, 252 + i * 87, 690, 5, '#c9c4ae')).join('') + many(4, (i) => rect(-410 + i * 168, 156, 5, 412, '#c9c4ae')).join('') + town
    + path(rough(116, 26, 61), '#b8aa8a', ' transform="translate(300 -210)"') + path(rough(72, 16, 62), '#d3c6a5', ' transform="translate(286 -224)"') + path(rough(82, 20, 63), '#b8aa8a', ' transform="translate(-300 -130)"') + path(rough(48, 12, 64), '#d3c6a5', ' transform="translate(-306 -138)"')
    + path(rough(182, 12, 65), '#b19f7a') + path(rough(150, 7, 66), '#cdbd96') + ring(R + 30, 5, '#8c7b59') + ring(R + 17, 5, '#8c7b59') + ring(R + 5, 9, '#75664a')
    + line(`M-90 160Q-60 150-${f(R * 0.55)} ${f(R * 1.05)}`, '#e6dcc0', 6) + rect(150, 40, u * 40, u * 12, '#d8402f');
}
function m87(): string {
  const rnd = seeded(71);
  const stars = many(90, () => circ(rnd() * 1600 - 800, rnd() * 1600 - 800, 1.4 + rnd() * 2.6, '#8a7466')).join('');
  return '<defs><radialGradient id="ana-m" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="430"><stop offset=".2" stop-color="#7a2408"/><stop offset=".26" stop-color="#f08a25"/><stop offset=".31" stop-color="#ffae45"/><stop offset=".38" stop-color="#d2500f"/><stop offset=".5" stop-color="#5a1805"/><stop offset="1" stop-color="#070302" stop-opacity="0"/></radialGradient><radialGradient id="ana-n" gradientUnits="userSpaceOnUse" cx="16" cy="128" r="165"><stop offset="0" stop-color="#fff3c0"/><stop offset=".34" stop-color="#ffd16a" stop-opacity=".9"/><stop offset="1" stop-color="#ff8a1e" stop-opacity="0"/></radialGradient><radialGradient id="ana-o" gradientUnits="userSpaceOnUse" cx="-30" cy="-190" r="250"><stop offset="0" stop-color="#200803" stop-opacity=".8"/><stop offset="1" stop-color="#200803" stop-opacity="0"/></radialGradient></defs>'
    + all('#070302') + stars + circ(0, 0, 430, 'url(#ana-m)') + circ(-30, -190, 250, 'url(#ana-o)') + circ(16, 128, 165, 'url(#ana-n)');
}
function hitomi(): string {
  const rnd = seeded(83);
  const iris = unitsOf({ mm: 3 }, 6);
  const threads = many(150, (i) => { const a = (i / 150) * Math.PI * 2 + rnd() * 0.03; const [from, to] = [R + 6 + rnd() * 40, iris - 24 - rnd() * 110]; return line(`M${p(a, from)}Q${p(a + (rnd() - 0.5) * 0.1, (from + to) / 2)} ${p(a + (rnd() - 0.5) * 0.05, to)}`, ['#8a4f24', '#c98a45', '#5e3015', '#a96a31'][Math.floor(rnd() * 4)]!, 5 + rnd() * 5); }).join('');
  const lashes = (up: boolean) => many(15, (i) => { const x = -560 + i * 80; const y = (up ? -1 : 1) * (300 - (x * x) / 2100); const l = up ? 170 : 90; return line(`M${x} ${f(y)}q${f(x * 0.05)} ${f((up ? -1 : 1) * l * 0.7)} ${f(x * 0.24)} ${f((up ? -1 : 1) * l)}`, '#2a1610', up ? 17 : 10); }).join('');
  const eye = 'M-800 60Q-420-316 0-316T800 60Q420 318 0 318T-800 60Z';
  return `<defs><clipPath id="ana-e"><path d="${eye}"/></clipPath></defs>` + all('#f0c3a4') + line('M-800-190Q-400-520 0-520T800-190', '#d99f7d', 18)
    + `<g clip-path="url(#ana-e)">` + all('#fbf6f1') + line('M-790 60q90-30 150 10t130-10M790 90q-90-30-150 20t-130-10', '#eeb6ab', 6) + circ(0, 0, iris + 10, '#3d1f0f') + circ(0, 0, iris - 12, '#7a4220') + threads + ring(R + 26, 40, '#c98a45', ' opacity=".6"') + path('M-800 60Q-420-316 0-316T800 60V-20Q400-250 0-250T-800-20Z', '#c9b4aa', ' opacity=".5"')
    + `</g>` + circ(0, 0, R, '#000') + path('M150-190h92v78h-92Z', '#ffffff', ' transform="rotate(-8 196-150)"') + line('M196-190v78M150-151h92', '#a96a31', 7, ' transform="rotate(-8 196-150)"')
    + `<g clip-path="url(#ana-e)"><rect class="an-lid" x="-800" y="-960" width="1600" height="640" fill="#e9b492"/><rect class="an-lid is-low" x="-800" y="320" width="1600" height="640" fill="#e9b492"/></g>` + `<g class="an-lash">${lashes(true)}</g>` + lashes(false) + line(eye, '#a5633f', 9);
}

const ART: Readonly<Record<string, () => string>> = { mado, cap, goen, punch, renkon, cd, roll, golf, kora, manhole, koori, darvaza, umi, mir, m87, hitomi };
/** One ground with its hole. */
export function drawHole(id: string): string {
  const art = ART[id];
  if (!art) throw new Error(`図鑑「穴」に ${id} の絵がありません`);
  // The eye draws its own, under the lids.
  return `<svg viewBox="-800 -800 1600 1600" aria-hidden="true">${art()}${id === 'hitomi' ? '' : circ(0, 0, R, '#000')}</svg>`;
}
/** The grain, upright, `long` units tall: drawn at 100 and scaled by the page. */
export const GRAIN = `<path d="M0-50C20-50 29-22 28 6C27 34 15 50 0 50C-17 50-29 32-28 4C-27-24-18-42-9-43C-10-34-2-40 0-50Z" fill="#fff"/><path d="M-10-26C-15-6-15 14-9 32" fill="none" stroke="#dcd6c6" stroke-width="4" stroke-linecap="round"/>`;
/** How long the grain is in each picture, in units; never so small that nobody could find it. */
export const grainUnits = (id: string): number => Math.max(5, unitsOf(HOLES.find((h) => h.id === id)!, KOME.long));
