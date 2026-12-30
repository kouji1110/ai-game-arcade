/* 貼り紙の1週間の絵。360×270 の店。人は draw.js と同じ形: 大きなくつ、まゆと鼻と口だけ */
import { called, wordsOf } from './kami.js';

const INK = '#15203a';
const LOOK = {
  T: { coat: '#e9efff', leg: '#3b4660', skin: '#f0bf98', hair: '#59657f', apron: '#0a8a4a' },
  D: { coat: '#a5552d', leg: '#5a4a3a', skin: '#e2a77f', hair: '#ffffff', cap: 1, pot: 1 },
  M: { coat: '#3b4660', leg: '#232c42', skin: '#f3bd95', hair: INK, tie: '#6fd3f2', bag: '#a5552d' },
  P: { coat: '#ff8f6b', leg: '#2d4fd0', skin: '#f0bf98', hair: '#5f3a1a', long: 1, mike: 1 },
  S: { coat: '#8c4fa8', leg: '#8c4fa8', skin: '#f3bd95', hair: '#d9a53a', up: 1, pearls: 1 },
  H: { coat: '#15203a', leg: '#15203a', skin: '#eab48d', hair: '#3b4660', tie: '#e8362d', paper: 1 },
  C: { coat: '#ffd21f', leg: '#2d4fd0', skin: '#f3bd95', hair: '#5f3a1a', small: 0.68 },
  B: { coat: '#4f9e3f', leg: '#5a4a3a', skin: '#eab48d', hair: '#e4e4ee', up: 1, leek: 1 },
  O: { coat: '#e98aa4', leg: '#3b4660', skin: '#f3bd95', hair: '#59657f', long: 1, lunch: 1 },
};
function person(k) {
  const L = LOOK[k];
  const shoe = (x) => `<path d="M${x - 6} 0v-7q9-2 15 4 2 3-1 3z" fill="${INK}"/>`;
  const extra = [
    L.apron && `<path d="M-9-52h19l4 34h-26z" fill="${L.apron}"/>`,
    L.tie && `<path d="M5-58l4 3-1 15-4 4-3-5z" fill="${L.tie}"/>`,
    L.pearls && `<path d="M-7-57q8 10 17 2" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="0 4" stroke-linecap="round"/>`,
    L.bag && `<rect x="-24" y="-27" width="17" height="13" rx="2" fill="${L.bag}"/>`,
    L.pot && `<g transform="translate(19-37)"><path d="M-8 0q-1-11 8-11t8 11q0 4-8 4t-8-4z" fill="#3a6b52"/><path d="M-3-12h6M8-7q7 0 3 8" fill="none" stroke="#3a6b52" stroke-width="3"/></g>`,
    L.mike && `<path d="M17-36l5-10" stroke="${INK}" stroke-width="4"/><circle cx="23" cy="-49" r="5" fill="${INK}"/>`,
    L.paper && `<path d="M12-46h13v17h-13z" fill="#fff"/><path d="M15-41h7m-7 4h7" stroke="${INK}" stroke-width="1.5"/>`,
    L.leek && `<path d="M17-30l3-18" stroke="#fff" stroke-width="5"/><path d="M20-48l1-14m-1 14l7-12m-7 12l-5-12" stroke="#2f7a2a" stroke-width="3"/>`,
    L.lunch && `<path d="M13-40h16v11h-16z" fill="#e8362d"/><path d="M17-40l4-6 4 6" fill="none" stroke="#e8362d" stroke-width="3"/>`,
  ].filter(Boolean).join('');
  const hair = L.up
    ? `<circle cx="-7" cy="-86" r="7" fill="${L.hair}"/><path d="M-10-73q-2-14 12-14 9 0 11 8-12-1-16 9z" fill="${L.hair}"/>`
    : L.long
      ? `<path d="M-11-60q-3-27 13-27 10 0 11 9-12-2-15 6l-1 13z" fill="${L.hair}"/>`
      : `<path d="M-10-73q-2-14 12-14 9 0 11 8-13-1-16 6z" fill="${L.hair}"/>`;
  return `<g transform="scale(${L.small ?? 1})"><path d="M-6-20L-7-5M6-20L7-5" stroke="${L.leg}" stroke-width="8"/>${shoe(-7)}${shoe(7)}
<path d="M-10-60q20-4 21 14l3 28h-28z" fill="${L.coat}"/><path d="M-5-52l-9 22M6-52l11 15" stroke="${L.coat}" stroke-width="7" stroke-linecap="round"/><path d="M6-52l11 15" stroke="#0002" stroke-width="7" stroke-linecap="round"/>
<circle cx="-14" cy="-29" r="3.6" fill="${L.skin}"/><circle cx="17" cy="-36" r="3.6" fill="${L.skin}"/>${extra}
<ellipse cx="2" cy="-72" rx="10.5" ry="12" fill="${L.skin}"/><ellipse cx="12.5" cy="-71" rx="4.4" ry="3" fill="${L.skin}"/>${hair}${L.cap ? `<path d="M-9-78q1-11 12-11 9 0 10 8l7 2v3h-29z" fill="#59657f"/>` : ''}
<path d="M5-76l6 1M6-64l5-1" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/></g>`;
}
const THING = {
  K: `<path d="M-19-28q-6 20 6 27h26q12-7 6-27z" fill="#bfeaf5"/><path d="M-20-22q20 5 40 0-2 14-7 21h-26q-6-7-7-21z" fill="#6fd3f2"/><g class="fish"><path d="M-9-12q7-8 16 0-9 8-16 0zM7-12l8-5v10z" fill="#f0592b"/><circle cx="-4" cy="-13" r="1.6" fill="${INK}"/></g><path d="M-19-28h38" stroke="#fff" stroke-width="3"/>`,
  A: `<ellipse cx="0" cy="0" rx="33" ry="11" fill="${INK}"/><path d="M-33 0a33 11 0 0 1 66 0 33 8 0 0 0-66 0z" fill="#0b1224"/>`,
  W: `<g><path d="M-16 0q2 9 10 7 6 8 12 1 9 0 10-8z" fill="#7b8db3"/><path class="drop" d="M0 14q7 10 0 14-7-4 0-14z" fill="#6fd3f2"/></g>`,
  N: `<path d="M-25-34h50v68h-50z" fill="#fff"/><path d="M-25-34h50v14h-50z" fill="#e8362d"/><text y="6" text-anchor="middle" font-size="19" fill="${INK}">閉店</text><path d="M-16 16h32m-32 8h22" stroke="#59657f" stroke-width="2.5"/>`,
  Z: '',
};
const CONE = `<g transform="translate(36 5)"><path d="M-8 0L-2-22h4L8 0z" fill="#ff7a2b"/><path d="M-5.500-9h11l-1.500-5h-8z" fill="#fff"/><path d="M-11 0h22" stroke="#ff7a2b" stroke-width="4"/></g>`;
/** 置き場所: x, 足もと y, 押せる所の幅と高さ、紙の高さ */
export function spot(s, k, at) {
  const sat = { T: [312, 176, 48, 92, 92], K: [247, 172, 48, 48, 46], A: [196, 238, 78, 44, 8], W: [196, 0, 54, 62, -48], N: [150, 88, 56, 76, 40] }[k];
  if (sat) return sat;
  const x = [34, 82, 130][at] ?? 130;
  return [x, 246, 47, k === 'C' ? 68 : 94, k === 'C' ? 66 : 92];
}
const slip = (w, y, tilt, k) => `<g transform="translate(0 ${y}) rotate(${tilt})"><path d="M-22-9h44v18h-44z" fill="#fff" stroke="${INK}" stroke-width="1.500"/><text y="4.500" text-anchor="middle" font-size="12.500" fill="${INK}">${called(w, k)}</text></g>`;
/** その物の絵。貼ってある言葉で、かわる */
export function draw(s, k, at) {
  const [x, y, w, h, top] = spot(s, k, at);
  const words = wordsOf(s, k);
  const on = (q) => words.includes(q);
  const body = LOOK[k] ? person(k) : THING[k];
  const mid = k === 'W' ? 24 : k === 'N' ? 0 : k === 'A' ? 0 : -h / 2;
  return `<g class="who" data-k="${k}" transform="translate(${x} ${y})">
${on('wazato') ? `<path d="M-14 ${mid - 92}h28l${w / 2 + 4} ${92 + h / 2}h${-w - 36}z" fill="#fff" opacity=".3"/>` : ''}
${on('okyaku') ? `<path d="M${-w / 2 + 2} ${k === 'W' ? 40 : k === 'N' ? 40 : 2}q${w / 2 - 2} -8 ${w - 4} 0 5 6 0 9h${-w + 4}q-5 -3 0 -9z" fill="#8c4fa8"/>` : ''}
<g class="body" ${on('inai') ? 'opacity=".25"' : ''}>${body}${k === 'A' && !on('inai') && !on('wazato') ? CONE : ''}</g>
${on('inai') ? `<ellipse cx="0" cy="${mid}" rx="${w / 2 - 1}" ry="${h / 2}" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="4 5"/>` : ''}
${on('tencho') ? `<g transform="translate(${LOOK[k] ? 2 : 0} ${k === 'A' ? -4 : k === 'W' ? 6 : k === 'N' ? -34 : k === 'K' ? -30 : -87})"><path d="M-11 0v-12l6 5 5-8 5 8 6-5v12z" fill="#ffd21f" stroke="${INK}" stroke-width="1.500"/></g>` : ''}
${on('urimono') ? `<g transform="translate(${w / 2 - 8} ${mid + 6}) rotate(14)"><path d="M0-9l6 5v18h-13v-18z" fill="#e8362d"/><text x="-.500" y="10" text-anchor="middle" font-size="11" fill="#fff">¥</text></g>` : ''}
${words.map((q, i) => slip(q, -top - 6 - i * 19 - (on('tencho') && k !== 'W' ? 10 : 0) + (k === 'W' ? i * 38 : 0), i % 2 ? 3 : -3, k)).join('')}</g>`;
}
export function room(s) {
  const crowd = s.day === 5 ? Array.from({ length: 9 }, (_, i) => `<g transform="translate(${8 + i * 13} ${112 + (i % 3) * 5})"><circle r="8" fill="${['#f3bd95', '#e2a77f', '#eab48d'][i % 3]}"/><path d="M-8-1a8 8 0 0 1 16 0q-8-5-16 0z" fill="${['#15203a', '#5f3a1a', '#8b93a8'][(i * 2) % 3]}"/><path d="M-10 26q0-17 10-17t10 17z" fill="${['#2d4fd0', '#e98aa4', '#4f9e3f', '#ff8f6b'][i % 4]}"/></g>`).join('') : '';
  return `<path d="M-900 0h2160v270h-2160z" fill="#2458e6"/><path d="M-900-900h2160v914h-2160z" fill="#1a43b8"/>
<path d="M10 40h98v106H10z" fill="${s.day === 2 || s.day === 3 || s.day === 4 ? '#8ba3c9' : '#8fe3f7'}"/><clipPath id="mado"><path d="M10 40h98v106H10z"/></clipPath><g clip-path="url(#mado)">${crowd}</g><path d="M10 40h98v106H10zM59 40v106" fill="none" stroke="#fff" stroke-width="5"/>
<path d="M232 56h118m-118 36h118" stroke="#1a43b8" stroke-width="7"/><g fill="#ffd21f"><path d="M240 36h14v17h-14zM330 70h12v19h-12z"/></g><g fill="#ff8f6b"><path d="M259 42h20v11h-20zM238 76h24v13h-24z"/></g><g fill="#fff"><path d="M322 32h9v21h-9zM336 40h9v13h-9z"/></g>
<path d="M-900 206h2160v900h-2160z" fill="#8fe3f7"/><path d="M-900 206h2160" stroke="#fff" stroke-width="4"/>`;
}
/** 店長の前にある台。店長のあとに描く */
export const COUNTER = `<path d="M222 172h1000v12H222z" fill="#ffd21f"/><path d="M228 184h1000v42H228z" fill="#c79a00"/><path d="M318 152h32v20h-32z" fill="#59657f"/><path d="M322 156h24v7h-24z" fill="#bfeaf5"/>`;
