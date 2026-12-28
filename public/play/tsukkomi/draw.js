/*
 * 客席の40人・相方・非常用の箱。切り紙のように、線をひかず面だけでかく。
 * 顔でいちばん大きいのは鼻。鼻が横を向いていれば相方を、正面なら「あなた」を見ている。
 */
export const C = { dark: '#1f2b2c', wall: '#2b3a3a', seat: '#7d2430', seat2: '#651b27', red: '#d8301f', cream: '#fff4da', ink: '#1d1a18', green: '#a9c7b3' };
let q = 1;
const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
const pick = (a) => a[Math.floor(rnd() * a.length)];
const f1 = (n) => n.toFixed(1);

// 頭の形（中心 0,0、だいたい幅 72・高さ 90）
const HEADS = [
  'M-32 -12C-32 -46 32 -46 32 -12C34 22 20 46 0 46C-20 46 -34 22 -32 -12Z',
  'M-27 -40H27C34 -20 33 20 26 40C14 50 -14 50 -26 40C-33 20 -34 -20 -27 -40Z',
  'M-22 -36C-10 -46 10 -46 22 -36C28 -14 42 14 38 30C28 50 -28 50 -38 30C-42 14 -28 -14 -22 -36Z',
  'M-38 -8C-36 -38 36 -38 38 -8C40 18 26 38 0 38C-26 38 -40 18 -38 -8Z',
  'M-34 -34C-14 -44 14 -44 34 -34C36 -4 22 34 0 52C-22 34 -36 -4 -34 -34Z',
  'M-24 -44C-8 -52 8 -52 24 -44C30 -14 30 26 22 48C8 56 -8 56 -22 48C-30 26 -30 -14 -24 -44Z',
];
const SKIN = [['#e9b78f', '#c98a63'], ['#d99c72', '#b3714c'], ['#f0c8a4', '#d39a78'], ['#b97c54', '#925a39'], ['#e2a987', '#bd7a5c'], ['#c98f63', '#a06a43']];
const HAIR = ['#2a211f', '#453029', '#6d5a50', '#a7a29a', '#d9d5cb', '#1d1f2a', '#7a4326'];
const CLOTH = ['#3f6f73', '#c9a03a', '#d9cdb4', '#38507a', '#8a9a55', '#b9654a', '#5a4a6d', '#d58b8b', '#2f5a45', '#8fa9b5'];
const HAIRS = [
  (c) => `<path d="M-37 2C-46 -62 46 -62 37 2C32 -18 20 -26 0 -26C-20 -26 -32 -18 -37 2Z" fill="${c}"/>`,
  (c) => `<path d="M-38 -10C-40 -58 40 -58 38 -10L28 -18H-28Z" fill="${c}"/>`,
  (c) => `<path d="M-40 34C-54 -66 54 -66 40 34L31 30C34 -2 30 -20 4 -28C-20 -22 -34 -8 -31 30Z" fill="${c}"/>`,
  (c) => `<path d="M-36 6C-46 -10 -40 -34 -28 -34C-32 -16 -32 -6 -36 6ZM36 6C46 -10 40 -34 28 -34C32 -16 32 -6 36 6Z" fill="${c}"/>`,
  (c) => `<circle cy="-54" r="15" fill="${c}"/><path d="M-35 -4C-42 -56 42 -56 35 -4C26 -24 -26 -24 -35 -4Z" fill="${c}"/>`,
  (c) => `<path d="M-35 -6C-34 -56 30 -62 38 -30C40 -20 38 -12 35 -4C28 -20 8 -30 -10 -28C-24 -26 -32 -18 -35 -6Z" fill="${c}"/>`,
  (c) => `<path d="M-46 -26C-46 -64 46 -64 46 -26C50 -4 42 4 36 0C36 -18 24 -26 0 -26C-24 -26 -36 -18 -36 0C-42 4 -50 -4 -46 -26Z" fill="${c}"/>`,
  () => '',
  (c) => `<path d="M-37 -22C-34 -58 34 -58 37 -22Z" fill="${c}"/><rect x="-46" y="-28" width="92" height="9" rx="4" fill="${c}"/>`,
];
// 鼻。[横向き（左の相方を見る）, 正面]
const NOSES = [
  (c) => [`<path d="M2 -14C-10 -4 -42 4 -40 16C-38 26 -14 24 2 18Z" fill="${c}"/>`, `<ellipse cy="8" rx="13" ry="15" fill="${c}"/>`],
  (c) => [`<path d="M0 -20L-44 14L0 20Z" fill="${c}"/>`, `<path d="M0 -20L16 20H-16Z" fill="${c}"/>`],
  (c) => [`<circle cx="-24" cy="8" r="16" fill="${c}"/>`, `<circle cy="8" r="17" fill="${c}"/>`],
  (c) => [`<path d="M0 -18C-16 -16 -20 6 -38 8C-44 18 -26 24 0 20Z" fill="${c}"/>`, `<path d="M-6 -18H6L10 10C20 12 18 24 0 24C-18 24 -20 12 -10 10Z" fill="${c}"/>`],
  (c) => [`<rect x="-42" y="0" width="44" height="17" rx="8" fill="${c}"/>`, `<rect x="-19" y="0" width="38" height="17" rx="8" fill="${c}"/>`],
];
const EYES = [
  '<ellipse cx="-15" cy="-10" rx="3.4" ry="4.6"/><ellipse cx="15" cy="-10" rx="3.4" ry="4.6"/>',
  '<rect x="-22" y="-11" width="12" height="4" rx="2"/><rect x="10" y="-11" width="12" height="4" rx="2"/>',
  '<path d="M-22 -7L-10 -13V-6ZM22 -7L10 -13V-6Z"/>',
  '<circle cx="-13" cy="-9" r="2.8"/><circle cx="13" cy="-9" r="2.8"/><path d="M-22 -18L-8 -21M22 -18L8 -21" stroke="#1d1a18" stroke-width="3.4"/>',
];
const SPECS = '<g fill="none" stroke="#1d1a18" stroke-width="3"><circle cx="-15" cy="-9" r="11"/><circle cx="15" cy="-9" r="11"/><path d="M-4 -9H4"/></g>';

function person(i) {
  const [skin, dark] = pick(SKIN);
  const hair = pick(HAIR);
  const [side, front] = pick(NOSES)(dark);
  const eyes = pick(EYES) + (rnd() < 0.22 ? SPECS : '');
  const cloth = pick(CLOTH);
  const back = pick(HAIRS);
  const wide = 11 + rnd() * 8;
  return `<path d="M-52 110C-52 62 -30 48 0 48C30 48 52 62 52 110Z" fill="${cloth}"/><path d="M-13 30H13V56C6 64 -6 64 -13 56Z" fill="${dark}"/>
<g class="hd"><path d="${HEADS[(i * 5 + Math.floor(rnd() * 2)) % HEADS.length]}" fill="${skin}"/>${back(hair)}
<g class="sd"><g fill="${C.ink}" transform="translate(-13 0)">${eyes}</g>${side}<path d="M-26 32H-8" stroke="${C.ink}" stroke-width="4" stroke-linecap="round"/></g>
<g class="fr"><g fill="${C.ink}">${eyes}</g>${front}<path d="M-8 33H8" stroke="${C.ink}" stroke-width="4" stroke-linecap="round"/></g>
<g class="la"><path d="M-23 -7Q-15 -17 -7 -7M7 -7Q15 -17 23 -7" fill="none" stroke="${C.ink}" stroke-width="4.4" stroke-linecap="round"/>${front}<path d="M${f1(-wide)} 25H${f1(wide)}C${f1(wide)} 47 ${f1(-wide)} 47 ${f1(-wide)} 25Z" fill="#5a1519"/><path d="M${f1(-wide + 3)} 25H${f1(wide - 3)}V30H${f1(-wide + 3)}Z" fill="#fff"/></g></g>`;
}
/** 1人だけ、カメがいる。笑うのは、みんなの1つあと */
const TURTLE = `<path d="M-50 110C-50 60 -26 50 0 50C26 50 50 60 50 110Z" fill="#5d5a2e"/><path d="M-30 110L-14 74H14L30 110" fill="none" stroke="#8b8748" stroke-width="5"/><path d="M-10 26H10V60H-10Z" fill="#5f8f4d"/><path d="M0 60L-15 52V70ZM0 60L15 52V70Z" fill="${C.red}"/>
<g class="hd"><path d="M-25 -2C-25 -32 25 -32 25 -2C26 24 14 36 0 36C-14 36 -26 24 -25 -2Z" fill="#7fae62"/>
<g class="sd"><path d="M-6 0C-20 -2 -38 6 -36 16C-34 26 -14 26 0 22Z" fill="#6b9a50"/><circle cx="-17" cy="-9" r="3.6"/><circle cx="6" cy="-9" r="3.6"/><path d="M-30 20Q-20 22 -8 18" fill="none" stroke="${C.ink}" stroke-width="3"/></g>
<g class="fr"><ellipse cy="12" rx="17" ry="12" fill="#6b9a50"/><circle cx="-4" cy="8" r="1.8"/><circle cx="4" cy="8" r="1.8"/><circle cx="-13" cy="-9" r="3.6"/><circle cx="13" cy="-9" r="3.6"/><path d="M-9 17H9" stroke="${C.ink}" stroke-width="3"/></g>
<g class="la"><ellipse cy="12" rx="17" ry="12" fill="#6b9a50"/><path d="M-19 -8Q-13 -15 -7 -8M7 -8Q13 -15 19 -8" fill="none" stroke="${C.ink}" stroke-width="4"/><path d="M-13 14H13C12 30 -12 30 -13 14Z" fill="#5a1519"/></g></g>`;

/** 何列に、何人ずつ（うしろから） */
const rowsFor = (r) => (r > 2.3 ? [15, 13, 12] : r > 1.35 ? [11, 10, 10, 9] : r > 0.85 ? [9, 8, 8, 8, 7] : [8, 7, 7, 7, 6, 5]);
export const TURTLE_AT = 37;
/** 客席。横 W・縦 H の中に40人 */
export function hall(W, H, still = null) {
  q = 7331;
  const rows = rowsFor(W / H);
  let out = `<rect width="${W}" height="${H}" fill="${C.wall}"/>`;
  let i = 0;
  let y = 0;
  // 手前ほど大きい。最後の列の服が、下のふちで切れる
  const unit = rows.map((n) => W / n);
  const fit = (H * 1.02) / unit.reduce((a, u, k) => a + u * (k === rows.length - 1 ? 1.02 : 0.86), 0);
  rows.forEach((n, k) => {
    const u = unit[k];
    const step = u * 0.86 * fit;
    const z = Math.min(u / 92, (step * 1.5) / 112);
    const cy = y + step * 0.62;
    y += step;
    out += `<rect x="0" y="${f1(cy + 20 * z)}" width="${W}" height="${f1(H)}" fill="${k % 2 ? C.seat : C.seat2}"/>`;
    for (let a = 0; a < n; a += 1) {
      const x = u * (a + 0.5 + (k % 2 ? 0.1 : -0.1));
      const me = i === TURTLE_AT ? (person(i), TURTLE) : person(i);
      const cls = still ? ` ${still(i)}` : '';
      out += `<g transform="translate(${f1(x)} ${f1(cy + (rnd() - 0.5) * step * 0.12)}) scale(${z.toFixed(3)})"><path d="M-47 110V26Q-47 10 -31 10H31Q47 10 47 26V110Z" fill="#94303c"/><g class="p${cls}" data-i="${i}">${me}</g></g>`;
      i += 1;
    }
  });
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${out}</svg>`;
}
/** 鼻がこっちを向く順（いつも同じ。カメは、おそいほう） */
export const ORDER = (() => {
  q = 90210;
  const a = [...Array(40).keys()].filter((x) => x !== TURTLE_AT);
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  a.splice(33, 0, TURTLE_AT);
  return a;
})();

/** 相方。ひょろ長くて、鼻も長い。横向きと、こっちを見る顔 */
export const MAN = `<svg viewBox="0 0 200 260" aria-hidden="true"><path d="M2 262C4 196 34 168 80 166C128 168 152 200 156 262Z" fill="#e0a92e"/><path d="M20 262V196M46 262V176M74 262V168M104 262V170M130 262V188M4 230H152M8 204H146" stroke="#c4861a" stroke-width="5"/><path d="M64 166L84 212L104 168Z" fill="#fff"/><path d="M84 184L66 172V198ZM84 184L102 172V198Z" fill="#2f5a7a"/><path d="M66 128H100V170C94 182 74 182 66 170Z" fill="#c98a63"/>
<g id="manHead"><g class="m-side"><path d="M44 40C48 14 112 12 118 44L120 118C116 146 96 156 80 152C56 148 44 120 44 40Z" fill="#edc09a"/><path d="M114 62C134 72 168 84 166 98C164 108 140 108 116 104Z" fill="#cf8f66"/><ellipse cx="102" cy="66" rx="4" ry="6" fill="${C.ink}"/><path d="M92 50Q102 44 112 50" fill="none" stroke="${C.ink}" stroke-width="5" stroke-linecap="round"/><path d="M40 76C28 28 60 2 94 8C122 10 130 34 122 46C104 30 84 34 72 44C68 56 66 66 60 78Z" fill="${C.ink}"/><ellipse cx="58" cy="86" rx="9" ry="13" fill="#cf8f66"/><g class="mouth"><path class="m-shut" d="M98 124H118" stroke="${C.ink}" stroke-width="5" stroke-linecap="round"/><path class="m-open" d="M94 116H120C120 138 98 138 94 116Z" fill="#5a1519"/></g></g>
<g class="m-front"><path d="M42 44C44 12 120 12 122 44L122 116C120 144 100 154 82 154C64 154 44 144 42 116Z" fill="#edc09a"/><path d="M36 78C24 8 142 8 128 78C122 46 112 36 82 36C52 36 42 46 36 78Z" fill="${C.ink}"/><ellipse cx="62" cy="70" rx="4.6" ry="6.4" fill="${C.ink}"/><ellipse cx="102" cy="70" rx="4.6" ry="6.4" fill="${C.ink}"/><path d="M50 56Q60 48 72 54M92 54Q104 48 114 56" fill="none" stroke="${C.ink}" stroke-width="5" stroke-linecap="round"/><path d="M74 72H90L96 106C96 116 68 116 68 106Z" fill="#cf8f66"/><path d="M68 131Q82 125 96 131" fill="none" stroke="${C.ink}" stroke-width="5" stroke-linecap="round"/><path d="M128 40C136 52 140 58 134 66C128 70 120 64 122 56Z" fill="#a9dcee"/></g></g></svg>`;

const FOLDS = [...Array(9).keys()];
/** ハリセン。柄が下、扇が上 */
export const HARISEN = `<g>${FOLDS.map((k) => {
  const a0 = -26 + k * 5.8;
  const a1 = a0 + 5.8;
  const at = (a, r) => `${f1(Math.sin((a * Math.PI) / 180) * r)} ${f1(-Math.cos((a * Math.PI) / 180) * r)}`;
  return `<path d="M${at(a0, 40)}L${at(a0, 178 + (k % 2 ? 0 : 6))}L${at(a1, 178 + (k % 2 ? 6 : 0))}L${at(a1, 40)}Z" fill="${k % 2 ? '#d6cdb6' : '#fffdf4'}"/>`;
}).join('')}<path d="M-19 -48L19 -48L13 6L15 44H-15L-13 6Z" fill="${C.ink}"/><path d="M-15 -26H15M-14 -8H14M-14 12H14M-15 30H15" stroke="#6b625a" stroke-width="4"/></g>`;
/** 非常用の箱の中 */
export const BOX = `<svg viewBox="0 0 200 210" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><rect x="6" y="4" width="188" height="202" rx="8" fill="#a51f12"/><rect x="16" y="14" width="168" height="182" rx="3" fill="#5d1009"/><path d="M58 152H142" stroke="#8d8d88" stroke-width="9" stroke-linecap="round"/><g id="tool" transform="translate(100 160) scale(.8)">${HARISEN}</g><g id="glass"><rect x="16" y="14" width="168" height="182" fill="#bfe3df" opacity=".2"/><path d="M30 14H74L16 118V52ZM100 14H116L16 190V164Z" fill="#fff" opacity=".3"/></g><g id="shards" fill="#d4f0ec">${[[40, 40, 0], [92, 60, 1], [150, 44, 2], [60, 110, 3], [128, 104, 4], [44, 160, 5], [100, 150, 6], [156, 158, 7]].map(([x, y, k]) => `<path class="sh" style="--x:${(x - 100) * 0.9}px;--y:${70 + (k % 3) * 34}px;--r:${k * 47 - 150}deg" d="M${x} ${y - 18}L${x + 16} ${y + 6}L${x - 12} ${y + 14}Z"/>`).join('')}</g></svg>`;
