/*
 * What the signs of the town are made of (signs/signs.js; printed by scripts/town-signs.mjs). Every sign is printed three
 * times: `day`, `lit` (evening, everything burns) and `night` (what is broken stays dark). MODE says which one this is.
 */
const MODE = document.documentElement.dataset.mode;
const DAY = MODE === 'day';
const LIT = !DAY;
/** A small fixed row of numbers, so that a sign looks the same at every printing. */
function dice(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
let ids = 0;
const svg = (w, h, inner, style = '') => `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="position:absolute;left:0;top:0;${style}">${inner}</svg>`;
/** Uneven paint, dust and streaks of rain over whatever lies below. */
function grain(w, h, { f = 0.8, fy = f, a = 0.35, dark = 1, seed = 3 } = {}) {
  const id = `g${++ids}`;
  return svg(w, h, `<filter id="${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${f} ${fy}" numOctaves="4" seed="${seed}"/><feColorMatrix values="0 0 0 0 ${dark ? 0 : 1}  0 0 0 0 ${dark ? 0 : 1}  0 0 0 0 ${dark ? 0 : 1}  0 0 0 ${a * 3} ${-a * 1.25}"/></filter><rect width="${w}" height="${h}" filter="url(#${id})"/>`, 'mix-blend-mode:multiply');
}
/** The sky of the hour over `h`. */
function sky(w, h, { stars = 60, seed = 5, day = ['#5f9fd3', '#c9e2ec'], night = ['#0a1030', '#2a2f5c'] } = {}) {
  const r = dice(seed);
  const dots = DAY ? '' : Array.from({ length: stars }, () => `<circle cx="${r() * w}" cy="${r() * h * 0.9}" r="${0.7 + r() * r() * 2.6}" fill="#fff" opacity="${0.35 + r() * 0.65}"/>`).join('');
  const [a, b] = DAY ? day : night;
  return `<div style="position:absolute;inset:0;background:linear-gradient(${a},${b})"></div>${svg(w, h, dots)}`;
}
/** Walls in daylight. */
const WALL = {
  plaster: (w, h, c) => `<div style="position:absolute;inset:0;background:${c}"></div>${grain(w, h, { f: 0.02, fy: 0.004, a: 0.16 })}${grain(w, h, { f: 0.6, a: 0.2, seed: 9 })}`,
  brick: (w, h, c, bh = 34) => {
    const r = dice(11); let s = '';
    for (let y = 0, row = 0; y < h; y += bh, row++) for (let x = row % 2 ? -bh * 1.3 : 0; x < w; x += bh * 2.6) s += `<rect x="${x + 2}" y="${y + 2}" width="${bh * 2.6 - 4}" height="${bh - 4}" rx="2" fill="#000" opacity="${r() * 0.2}"/><rect x="${x + 2}" y="${y + 2}" width="${bh * 2.6 - 4}" height="2.5" fill="#fff" opacity=".13"/>`;
    let j = ''; for (let y = 0; y < h; y += bh) j += `<rect x="0" y="${y - 2}" width="${w}" height="4" fill="#000" opacity=".22"/>`;
    return `<div style="position:absolute;inset:0;background:${c}"></div>${svg(w, h, s + j)}${grain(w, h, { f: 0.5, a: 0.24 })}`;
  },
  tile: (w, h, c, t = 40) => {
    const r = dice(4); let s = '';
    for (let y = 0; y < h; y += t) for (let x = 0; x < w; x += t) s += `<rect x="${x + 1.5}" y="${y + 1.5}" width="${t - 3}" height="${t - 3}" rx="3" fill="${r() > 0.5 ? '#000' : '#fff'}" opacity="${r() * 0.12}"/><path d="M${x + 4} ${y + t - 5}V${y + 4}H${x + t - 5}" stroke="#fff" stroke-width="1.6" opacity=".22" fill="none"/>`;
    return `<div style="position:absolute;inset:0;background:${c}"></div>${svg(w, h, s)}${grain(w, h, { f: 0.03, fy: 0.005, a: 0.16 })}`;
  },
  tin: (w, h, c, p = 36) => `<div style="position:absolute;inset:0;background:repeating-linear-gradient(90deg,rgba(0,0,0,.26) 0,rgba(255,255,255,.2) ${p * 0.4}px,rgba(255,255,255,.05) ${p * 0.6}px,rgba(0,0,0,.26) ${p}px),${c}"></div>${grain(w, h, { f: 0.02, fy: 0.004, a: 0.4 })}`,
  wood: (w, h, c, p = 60) => {
    let s = ''; for (let y = 0; y < h; y += p) s += `<rect x="0" y="${y}" width="${w}" height="3" fill="#000" opacity=".45"/><rect x="0" y="${y + 3}" width="${w}" height="2" fill="#fff" opacity=".16"/>`;
    return `<div style="position:absolute;inset:0;background:${c}"></div>${grain(w, h, { f: 0.006, fy: 0.16, a: 0.5 })}${svg(w, h, s)}`;
  },
};
/** What stands behind a sign: by night the same thing with the light taken away. `light` lays the light of the sign on it. */
const behind = (html, dim = 0.24) => `<div style="position:absolute;inset:0;isolation:isolate;${DAY ? '' : `filter:brightness(${dim}) saturate(.75)`}">${html}${DAY ? '' : '<div style="position:absolute;inset:0;background:#4657a8;mix-blend-mode:multiply;opacity:.55"></div>'}</div>`;
/** The light a sign throws: itself once more, only what burns, far out of focus. */
const spill = (html, blur = 46, k = 0.9) => (DAY ? '' : `<div class="spill" style="position:absolute;inset:0;filter:blur(${blur}px) saturate(1.5);opacity:${k};mix-blend-mode:plus-lighter">${html}</div><div class="spill" style="position:absolute;inset:0;filter:blur(${blur / 3}px) saturate(1.4);opacity:${k * 0.55};mix-blend-mode:plus-lighter">${html}</div>`);

/** 「お[そ]ば[屋]さ[ん]」: what stands in brackets goes out at night. */
function letters(text, draw) {
  let dead = false; const out = []; let i = 0;
  for (const c of text) {
    if (c === '[') dead = true; else if (c === ']') dead = false;
    else out.push(draw(c, LIT && !(dead && MODE === 'night'), i++));
  }
  return out.join('');
}
const off = (on) => (on || DAY ? '' : ' is-off');
/** A tube bent into letters. */
const neon = (text, { size = 150, color = '#ff4f8b', font = 'Zen Maru Gothic', weight = 700, gap = 0, up = false } = {}) => `<span style="display:inline-flex;flex-direction:${up ? 'column' : 'row'};gap:${gap}px;font:${weight} ${size}px/1.04 '${font}'">${letters(text, (c, on) => `<b class="n${off(on)}" style="font-weight:inherit;${
  on ? `color:#fff;-webkit-text-stroke:${size / 60}px ${color};text-shadow:0 0 ${size / 40}px #fff,0 0 ${size / 14}px ${color},0 0 ${size / 6}px ${color},0 0 ${size / 2.6}px ${color}`
  : DAY ? `color:color-mix(in srgb,${color} 30%,#fff);-webkit-text-stroke:${size / 60}px color-mix(in srgb,${color} 55%,#8a8a92);text-shadow:${size / 22}px ${size / 14}px ${size / 40}px rgba(0,0,0,.42)`
  : `color:#5b5f78;-webkit-text-stroke:${size / 60}px #767b98;text-shadow:${size / 40}px ${size / 26}px 2px rgba(0,0,0,.6)`}">${c}</b>`)}</span>`;
/** Letters of plastic, thick, with a lamp in each. */
const box = (text, { size = 150, color = '#e0352b', glow = color, side = '#5a1511', font = 'Dela Gothic One', weight = 400, gap = 0, up = false, deep = 0.075 } = {}) => {
  const n = Math.round(size * deep);
  const thick = (c) => Array.from({ length: n }, (_, i) => `${i + 1}px ${i + 1}px 0 ${c}`).join(',');
  return `<span style="display:inline-flex;flex-direction:${up ? 'column' : 'row'};gap:${gap}px;font:${weight} ${size}px/1.06 '${font}'">${letters(text, (c, on) => `<b class="n${off(on)}" style="font-weight:inherit;${
    on ? `color:color-mix(in srgb,${color} 38%,#fff);-webkit-text-stroke:${size / 50}px color-mix(in srgb,${glow} 80%,#fff);text-shadow:${thick(`color-mix(in srgb,${side} 60%,${glow})`)},0 0 ${size / 8}px ${glow},0 0 ${size / 3}px ${glow}`
    : DAY ? `color:${color};text-shadow:${thick(side)},${n * 2.2}px ${n * 3}px ${n}px rgba(0,0,0,.4)`
    : `color:#4c5068;text-shadow:${thick('#191a26')},-1px -1px 0 #757b98`}">${c}</b>`)}</span>`;
};
/** One lit panel for every letter. `paint` is the letter, `pane` the plastic. */
const panes = (text, { size = 150, paint = '#c92a1e', pane = '#fff6dc', glow = '#ffe9b0', font = 'Dela Gothic One', weight = 400, gap = 6, up = false, round = 8, pad = 0.12, frame = '#4c4f58', w = size * (1 + pad * 2), h = w } = {}) => `<span style="display:inline-flex;flex-direction:${up ? 'column' : 'row'};gap:${gap}px;padding:${gap + 4}px;background:${DAY ? frame : `color-mix(in srgb,${frame} 40%,#000)`};border-radius:${round + 6}px;box-shadow:inset 0 2px 0 rgba(255,255,255,.3),inset 0 -3px 0 rgba(0,0,0,.4)${DAY ? ',14px 20px 16px rgba(0,0,0,.38)' : ''};font:${weight} ${size}px/1 '${font}'">${letters(text, (c, on) => `<b class="n${off(on)}" style="font-weight:inherit;display:grid;place-items:center;width:${w}px;height:${h}px;border-radius:${round}px;${
  on ? `color:${paint};background:radial-gradient(circle at 50% 50%,#fff,color-mix(in srgb,${pane} 80%,${glow}) 70%,${glow});box-shadow:0 0 ${size / 6}px ${glow}`
  : DAY ? `color:${paint};background:linear-gradient(160deg,#fff 0,${pane} 35%,color-mix(in srgb,${pane} 86%,#8a7a50));box-shadow:inset 0 0 ${size / 6}px rgba(90,70,30,.25)`
  : `color:#0b0c12;background:linear-gradient(160deg,#565b74,#3a3e54)`}">${c}</b>`)}</span>`;
/** Letters out of light bulbs, sampled from a font. */
function bulbs(text, { size = 150, step = 13, r = 5, color = '#ffb52e', font = 'Mochiy Pop One', board = '#b3261d', edge = '#7d1610', gap = 8, colors = null } = {}) {
  let n = 0;
  return `<span style="display:inline-flex;gap:${gap}px">${letters(text, (c, on, i) => {
    const tint = colors ? colors[i % colors.length] : color;
    const cv = Object.assign(document.createElement('canvas'), { width: size, height: size }); const p = cv.getContext('2d', { willReadFrequently: true });
    p.font = `400 ${size * 0.96}px '${font}'`; p.textAlign = 'center'; p.textBaseline = 'middle'; p.fillText(c, size / 2, size * 0.53);
    const d = p.getImageData(0, 0, size, size).data; let s = ''; const k = ++n;
    for (let y = step / 2; y < size; y += step) for (let x = step / 2; x < size; x += step) if (d[((y | 0) * size + (x | 0)) * 4 + 3] > 110) s += on
      ? `<circle cx="${x}" cy="${y}" r="${r * 2.1}" fill="${tint}" opacity=".45"/><circle cx="${x}" cy="${y}" r="${r}" fill="#fffbe8"/>`
      : `<circle cx="${x + 1.5}" cy="${y + 2}" r="${r}" fill="#000" opacity=".4"/><circle cx="${x}" cy="${y}" r="${r}" fill="${DAY ? `color-mix(in srgb,${tint} 45%,#fff)` : '#5c6078'}"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.35}" r="${r * 0.32}" fill="#fff" opacity="${DAY ? 0.9 : 0.25}"/>`;
    return `<b class="n${off(on)}" data-k="${k}" style="display:block;position:relative;width:${size}px;height:${size}px;border-radius:50%;background:${DAY ? board : on ? `color-mix(in srgb,${board} 70%,${tint})` : `color-mix(in srgb,${board} 22%,#0c0d18)`};box-shadow:inset 0 0 0 ${size / 22}px ${DAY ? edge : on ? `color-mix(in srgb,${edge} 70%,${tint})` : '#1c1622'}${DAY ? ',8px 12px 10px rgba(0,0,0,.35)' : on ? `,0 0 ${size / 4}px ${tint}` : ''}"><svg width="${size}" height="${size}" viewBox="${-size * 0.14} ${-size * 0.14} ${size * 1.28} ${size * 1.28}">${s}</svg></b>`;
  })}</span>`;
}
/** Painted letters that need a lamp from outside. */
const paint = (text, { size = 60, color = '#222', font = 'Zen Kaku Gothic New', weight = 900, up = false, gap = 0, style = '' } = {}) => `<span style="display:inline-flex;flex-direction:${up ? 'column' : 'row'};gap:${gap}px;white-space:pre;font:${weight} ${size}px/1.1 '${font}';color:${color};${style}">${up ? [...text].map((c) => `<b style="font-weight:inherit;text-align:center">${c}</b>`).join('') : text}</span>`;
const at = (x, y, html, style = '') => `<div style="position:absolute;left:${x}px;top:${y}px;white-space:nowrap;${style}">${html}</div>`;
const mid = (y, html, style = '') => `<div style="position:absolute;left:0;right:0;top:${y}px;display:flex;justify-content:center;white-space:nowrap;${style}">${html}</div>`;
const rect = (x, y, w, h, style) => `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;${style}"></div>`;
/** Wall, light on the wall, sign. */
const scene = (back, sign, { dim, blur, k, front = '' } = {}) => behind(back, dim) + spill(sign, blur, k) + `<div style="position:absolute;inset:0">${sign}</div>${front}`;
