/* 絵。人は、ろうそくで下から照らされた所だけを描く（顔の線は引かない） */
const S = (d, f, more = '') => `<path d="${d}" fill="${f}" ${more}/>`;
const L = (d, w = 3, c = 'var(--lit)') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const NIGHT = '#24202f';
/** ろうそくのとどかない所の肌 */
const DIM = '#80492f';
const face = (cx, cy, rx, ry) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${DIM}"/>`;
/* どの顔も、あご・鼻の下・ほお骨・まぶたの上だけが明るい。happy で口が開く */
const mouth = (x, y, w, mood) => (mood === 'ok' ? S(`M${x - w} ${y}q${w} ${w * 1.5} ${w * 2} 0Z`, '#7a2418') + S(`M${x - w * 0.7} ${y + w * 0.35}q${w * 0.7} ${w * 0.7} ${w * 1.4} 0q-${w * 0.7} -${w * 0.3} -${w * 1.4} 0Z`, '#ffd9a0') : mood === 'no' ? L(`M${x - w} ${y + 5}q${w} -${w} ${w * 2} 0`, 4, '#7a2418') : L(`M${x - w * 0.8} ${y + 1}h${w * 1.6}`, 4, '#7a2418'));
const eyes = (x1, x2, y, r, mood) => [x1, x2].map((x) => (mood === 'ok' ? L(`M${x - r} ${y}q${r} -${r * 1.2} ${r * 2} 0`, 3.6, '#ffcf87') : `<circle cx="${x}" cy="${y}" r="${r}" fill="#0f0d16"/><circle cx="${x}" cy="${y + r * 0.45}" r="${r * 0.42}" fill="#ffe3b0"/>`)).join('');
const WHO = {
  jii: (m) => S('M52 200q4-46 38-54l-8-24q-10-70 38-74q48 4 38 74l-8 24q34 8 38 54Z', NIGHT) + face(120, 104, 36, 58) + S('M86 116q2 46 34 48q32-2 34-48q-6 24-34 26q-28-2-34-26Z', '#f0a04b') + S('M110 104q10-9 20 0l4 12q-14 9-28 0Z', '#f7b765') + S('M88 104q8-9 17-3l-3 10q-9 2-14-7ZM152 104q-8-9-17-3l3 10q9 2 14-7Z', '#c97634') + L('M86 82q10-9 19-1M154 82q-10-9-19-1', 7, '#efe6d2') + eyes(97, 143, 93, 4.4, m) + S('M98 124q22-14 44 0q4 12-4 12q-18-10-36 0q-8 0-4-12Z', '#efe6d2') + mouth(120, 142, 9, m),
  itoko: (m) => S('M56 200q8-36 42-44l-2-20q-24-20-14-58q8-36 40-34q44 2 42 44q0 34-22 48l2 20q34 8 40 44Z', NIGHT) + face(124, 104, 32, 54) + S('M80 96q-6-48 40-52q46 0 46 50q-10-20-24-22q-34 12-62 24Z', NIGHT) + S('M96 118q8 40 28 40t28-40q-10 20-28 20t-28-20Z', '#ee9a48') + S('M116 108q8-7 16 0l2 8q-10 6-20 0Z', '#f4b260') + S('M94 102q10-6 18 2l-6 8q-8 0-12-10ZM154 102q-10-6-18 2l6 8q8 0 12-10Z', '#b96a33') + eyes(106, 142, 94, 4.8, m) + L('M80 66q24 22 50 4q14 16 34 10', 9, '#3a3145') + S('M92 158h64l6 14h-76Z', '#c65a3a') + mouth(124, 134, 9, m),
  chichi: (m) => S('M40 200q4-44 46-52l-2-16q-16-14-16-48q2-44 52-44t52 44q0 34-16 48l-2 16q42 8 46 52Z', NIGHT) + face(120, 96, 46, 66) + S('M72 84q2-46 48-48t48 48q-14-26-48-26t-48 26Z', NIGHT) + S('M74 104q0 56 46 58q46-2 46-58q-10 32-46 32t-46-32Z', '#ea9443') + S('M106 104q14-12 28 0l4 12q-18 10-36 0Z', '#f4b260') + `<g fill="none" stroke="#ffcf87" stroke-width="4"><rect x="78" y="82" width="34" height="22" rx="4"/><rect x="128" y="82" width="34" height="22" rx="4"/><path d="M112 90h16"/></g>` + eyes(95, 145, 93, 4.4, m) + S('M92 146q28 14 56 0q-6 16-28 16t-28-16Z', '#9a5226') + mouth(120, 136, 11, m),
  haha: (m) => S('M50 200q6-40 42-50v-14q-38 2-32-50q6-48 60-48t60 48q6 52-32 50v14q36 10 42 50Z', NIGHT) + face(120, 104, 34, 56) + S('M82 92q2-44 38-48q36 4 38 48q-10-26-30-30q-26 6-46 30Z', NIGHT) + S('M88 112q6 48 32 48t32-48q-10 26-32 26t-32-26Z', '#f2a450') + S('M113 108q7-6 14 0l3 7q-10 7-20 0Z', '#f9bd70') + S('M84 104q12-6 20 4l-8 8q-10-2-12-12ZM156 104q-12-6-20 4l8 8q10-2 12-12Z', '#c97634') + eyes(100, 140, 96, 4.4, m) + L('M92 86q8-5 15-1M148 86q-8-5-15-1', 3.4, '#ffcf87') + L('M84 92q4-28 40-32q26 4 34 30', 5, '#4a3b50') + mouth(120, 138, 9, m),
  baa: (m) => S('M58 200q2-40 34-48q-26-10-24-46q4-40 52-40t52 40q2 36-24 46q32 8 34 48Z', NIGHT) + face(120, 112, 40, 50) + `<circle cx="120" cy="52" r="19" fill="#6d6472"/>` + S('M84 122q4 38 36 40q32-2 36-40q-12 16-36 16t-36-16Z', '#eea04c') + S('M112 114q8-8 16 0l3 8q-11 7-22 0Z', '#f7b765') + S('M82 112q14-8 22 4l-6 9q-14 0-16-13ZM158 112q-14-8-22 4l6 9q14 0 16-13Z', '#cf7d38') + eyes(100, 140, 104, 3.4, m) + L('M90 94q9-5 17 0M150 94q-9-5-17 0', 3, '#b9afb4') + L('M80 84q38-26 80 0', 6, '#8b818c') + mouth(120, 142, 8, m),
  imouto: (m) => S('M70 200q4-26 32-32q-34-8-32-48q2-42 50-42t50 42q2 40-32 48q28 6 32 32Z', NIGHT) + S('M68 88q-24-14-26 12q6 22 26 12ZM172 88q24-14 26 12q-6 22-26 12Z', NIGHT) + face(120, 122, 40, 46) + S('M78 116q0-46 42-46t42 46q-6-24-24-24h-36q-18 0-24 24Z', NIGHT) + S('M82 132q8 34 38 36q30-2 38-36q-14 16-38 16t-38-16Z', '#f6ac58') + `<ellipse cx="120" cy="131" rx="6" ry="4" fill="#ffc67c"/>` + S('M84 128q10-6 16 2l-6 7q-8 0-10-9ZM156 128q-10-6-16 2l6 7q8 0 10-9Z', '#d8823c') + eyes(103, 137, 118, 6, m) + mouth(120, 148, 8, m),
  neko: (m) => S('M64 200q-6-52 24-66l-6-46l24 20h28l24-20l-6 46q30 14 24 66Z', NIGHT) + S('M96 146q24 22 48 0q-2 18-24 20q-22-2-24-20Z', '#e8994a') + (m === 'ok' ? L('M94 134q8 8 15 0M131 134q8 8 15 0', 3.6, '#ffcf87') : `<ellipse cx="102" cy="134" rx="8" ry="9" fill="#ffcf87"/><ellipse cx="138" cy="134" rx="8" ry="9" fill="#ffcf87"/><rect x="100" y="127" width="4" height="14" rx="2" fill="#0f0d16"/><rect x="136" y="127" width="4" height="14" rx="2" fill="#0f0d16"/>`) + S('M115 146h10l-5 6Z', '#7a2418') + L('M120 152q-6 8-12 3M120 152q6 8 12 3', 3, '#7a2418') + L('M88 148l-22-5M88 154l-22 4M152 148l22-5M152 154l22 4', 2, '#ffcf87'),
};
export function person(who, mood = '') {
  if (who === 'minna') return ['jii', 'baa', 'chichi', 'imouto'].map((w, i) => `<g transform="translate(${-62 + i * 72} ${i % 2 ? 40 : 14}) scale(.78)">${WHO[w](mood)}</g>`).join('');
  return WHO[who](mood);
}
/** 台所: 窓の雪、ろうそく、影。mood が ok なら少し明るい */
export function room(who, mood) {
  const snow = [[14, 30], [40, 62], [66, 22], [84, 78], [30, 96], [70, 112], [52, 44], [22, 124]].map(([x, y], i) => `<circle class="flake" style="animation-delay:${-i * 0.9}s" cx="${26 + x}" cy="${20 + y * 0.8}" r="${2 + (i % 3)}"/>`).join('');
  const x = who === 'minna' ? 110 : 128;
  return `<defs><radialGradient id="glow"><stop offset="0" stop-color="#e08a3c" stop-opacity=".62"/><stop offset=".45" stop-color="#9a5230" stop-opacity=".3"/><stop offset="1" stop-color="#9a5230" stop-opacity="0"/></radialGradient><clipPath id="win"><rect x="24" y="18" width="92" height="112"/></clipPath></defs>
  <rect x="-900" y="-1200" width="2200" height="1700" fill="#17131f"/><rect x="24" y="18" width="92" height="112" fill="#2b3a5e"/><g clip-path="url(#win)" fill="#dfe6f2">${snow}<path d="M24 118q24-12 46-4t46-2v20H24Z"/></g><path d="M70 18v112M24 72h92M18 12h104v124H18Z" fill="none" stroke="#0f0c15" stroke-width="8"/>
  <circle class="glow" cx="250" cy="190" r="230" fill="url(#glow)"/>
  <g transform="translate(${x} 0)" class="who">${person(who, mood)}</g>
  <rect x="-900" y="196" width="2200" height="400" fill="#6b3d26"/><rect x="-900" y="196" width="2200" height="5" fill="#d98a47"/>
  <g transform="translate(346 126)"><path d="M-9 74V26q9-6 18 0v48Z" fill="#f3e4c4"/><path d="M-9 34q5 12 7 0" fill="#fff6df"/><path d="M0 26v-8" stroke="#17131f" stroke-width="2.5"/><path class="flame" d="M0-14q12 16 9 26q-3 8-9 8t-9-8q-3-10 9-26Z" fill="#ffb347"/><path class="flame" d="M0 0q6 8 4 14q-2 5-4 5t-4-5q-2-6 4-14Z" fill="#fff3c4"/><ellipse cx="0" cy="76" rx="24" ry="6" fill="#c9a86b"/></g>`;
}
/** 火の上のもの。on = 火にかかっている */
export function dish(kind, on, out) {
  const flame = on && kind === 'pot' ? `<g class="gas" fill="#6fb4ff">${[-26, -13, 0, 13, 26].map((x) => `<path d="M${x} 24q7 10 5 16h-10q-2-6 5-16Z"/>`).join('')}</g>` : '';
  const steam = (on || out) && kind !== 'radio' ? `<g class="steam" fill="none" stroke="#f3e4c4" stroke-width="4" stroke-linecap="round" opacity=".75"><path d="M-12-34q-7-8 0-15t0-15"/><path d="M12-34q-7-8 0-15t0-15"/></g>` : '';
  const thing = {
    cup: `<path d="M-26-20h52l-7 44h-38Z" fill="#f3e4c4"/><path d="M-24-8h48l-3 18h-42Z" fill="#d8442e"/><path d="M-30-26h60v8h-60Z" fill="#fff6df"/>${out ? '<path d="M-30-26l14-22l46 4v18Z" fill="#cfc3ad"/>' : ''}`,
    tea: `<path d="M-24-16h44q8 38-22 40q-30-2-22-40Z" fill="#4f8a72"/><path d="M20-8q22-8 18-22" fill="none" stroke="#4f8a72" stroke-width="8" stroke-linecap="round"/><path d="M-24-4q-20 0-14 14t18 6" fill="none" stroke="#c9a86b" stroke-width="5"/><path d="M-20-22h36v7h-36Z" fill="#6fae93"/><circle cx="-2" cy="-26" r="5" fill="#6fae93"/>`,
    pot: `<path d="M-34-14h68v24q0 14-14 14h-40q-14 0-14-14Z" fill="#c9ccd2"/><path d="M-34-14h14v38q-14 0-14-14Z" fill="#8f949e"/><path d="M34-6h16M-34-6h-14" stroke="#8f949e" stroke-width="7" stroke-linecap="round"/>${out ? '<path d="M-26-14q26-16 52 0Z" fill="#ffd38a"/>' : '<path d="M-36-20h72v7h-72Z" fill="#e5e7ea"/><circle cx="0" cy="-25" r="5" fill="#33303c"/>'}`,
    radio: `<path d="M22-24L36-58" stroke="#c9ccd2" stroke-width="4" stroke-linecap="round"/><rect x="-40" y="-24" width="80" height="50" rx="8" fill="#b5412c"/><circle cx="-17" cy="1" r="15" fill="#4a1c16"/><path d="M-26-4h18M-27 2h20M-24 8h14" stroke="#e8a08a" stroke-width="2.4"/><rect x="6" y="-14" width="26" height="12" fill="#f3e4c4"/><path d="M14-14v12" stroke="#d8442e" stroke-width="2"/><circle cx="12" cy="13" r="5" fill="#f3e4c4"/><circle cx="26" cy="13" r="5" fill="#f3e4c4"/>`,
  }[kind];
  return flame + steam + thing;
}

/* ---- 砂時計 ---- */
export const LOOK = {
  4: ['#ff8a66', '#3f7d5c'], 5: ['#8fd0ff', '#d9d2c0'], 7: ['#ffd057', '#5a6fb0'], 8: ['#ff9fc0', '#a8402f'], 9: ['#b8e07a', '#8a5bb0'], 11: ['#f4f0e4', '#33808a'], 0: ['#d7b7ff', '#7d7466'],
};
export const sizeOf = (t) => 0.8 + (t || 6) * 0.022;
/** ガラスの半分の幅。y は首（0）からの高さ 0〜70 */
const half = (y) => (y < 4 ? 4 : y > 62 ? 38 - ((y - 62) / 8) ** 2 * 6 : 4 + 34 * Math.sin((Math.min(1, (y - 4) / 40) * Math.PI) / 2) ** 1.15);
const edge = Array.from({ length: 36 }, (_, i) => i * 2);
const side = (s, up) => edge.map((y) => `${(s * half(y)).toFixed(1)} ${up ? -y : y}`);
const bulb = (up) => `M${side(-1, up).join('L')}L${side(1, up).reverse().join('L')}Z`;
export const GLASS = `M${side(-1, true).reverse().join('L')}L${side(-1, false).join('L')}L${side(1, false).reverse().join('L')}L${side(1, true).join('L')}Z`;
/** ふくらみの中の点。砂の高さは、この点を下から数えて決める（まわしているあいだも砂は水平） */
const dots = [];
for (let y = 1; y < 70; y += 3) for (let x = -36; x <= 36; x += 3) if (Math.abs(x) < half(y)) dots.push([x, y]);
/** 砂の形。up = 上のふくらみ、f = 0〜1、deg = 台の傾き、heap = 砂の山（下は＋、上のくぼみは−） */
function sand(up, f, deg, heap) {
  if (f <= 0.002) return '';
  const a = (deg * Math.PI) / 180;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const depth = dots.map(([x, y0]) => {
    const y = up ? -y0 : y0;
    return x * s + y * c - heap * Math.abs(x * c - y * s);
  }).sort((p, q) => q - p);
  const lv = depth[Math.min(depth.length - 1, Math.round(f * (depth.length - 1)))] - (f > 0.995 ? 4 : 0);
  const at = (X, Y) => `${(X * c + Y * s).toFixed(1)} ${(-X * s + Y * c).toFixed(1)}`;
  return `M${at(-90, lv + heap * 90)}L${at(0, lv)}L${at(90, lv + heap * 90)}L${at(90, 200)}L${at(-90, 200)}Z`;
}
/** 1つの砂時計。中身は paintGlass が書きかえる */
export function glass(t, id, fog) {
  const [grain, wood] = LOOK[t];
  const cap = { 4: 'M-46-70q46-28 92 0Z', 5: 'M-44-86h88v16h-88Z', 7: 'M-48-70l10-14h76l10 14Z', 8: 'M-46-70q-4-16 8-16h4l-2-12l14 12h44l14-12l-2 12q14 0 10 16Z', 9: 'M-52-78q52-12 104 0l-6 8h-92Z', 11: 'M-44-70v-8h12v-10h64v10h12v8Z', 0: 'M-46-82h92v12h-92Z' }[t];
  return `<clipPath id="${id}a"><path d="${bulb(true)}"/></clipPath><clipPath id="${id}b"><path d="${bulb(false)}"/></clipPath>
  <path d="M-43-74v148M43-74v148" stroke="${wood}" stroke-width="5"/><path d="${GLASS}" fill="#fff3d6" fill-opacity=".13"/>
  <g clip-path="url(#${id}a)"><path class="up" fill="${grain}"/></g><g clip-path="url(#${id}b)"><path class="down" fill="${grain}"/></g>
  <path class="fall" d="" stroke="${grain}" stroke-width="3"/><path d="${GLASS}" fill="none" stroke="#fff3d6" stroke-width="2.6" stroke-opacity=".85"/>${fog ? `<path d="${GLASS}" fill="#d9d5de" fill-opacity=".62"/>` : ''}<path d="M-26-54q-6 16 4 30M-28 34q-4 12 2 24" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-opacity=".5"/>
  <path d="${cap}" fill="${wood}"/><path d="${cap}" fill="${wood}" transform="scale(1 -1)"/>`;
}
/** a = いま a側（番号のついた側でなく、はじめ上だったふくらみ）にある割合、deg = 傾き、run = 落ちているか */
export function paintGlass(g, a, deg, run) {
  const flat = Math.abs(Math.cos((deg * Math.PI) / 180)) ** 6;
  const upA = Math.cos((deg * Math.PI) / 180) > 0;
  const heap = (isUp) => (isUp ? -0.5 : 0.38) * flat;
  g.querySelector('.up').setAttribute('d', sand(true, a, deg, heap(upA)));
  g.querySelector('.down').setAttribute('d', sand(false, 1 - a, deg, heap(!upA)));
  g.querySelector('.fall').setAttribute('d', run ? (upA ? 'M0-3V66' : 'M0 3V-66') : '');
}
