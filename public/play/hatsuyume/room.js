/** 寝ている部屋。白い線だけの絵で、色があるのは、あなたが持ってきた物だけ */
import { THINGS } from './dreams.js';
const L = '#e7e4ff', D = '#1d1c47', B = '#2a2960', W = 3;
const P = (d, f = 'none', q = '') => `<path d="${d}" fill="${f}" stroke="${L}" stroke-width="${W}" stroke-linecap="round" stroke-linejoin="round" ${q}/>`;
const F = (d, f, q = '') => `<path d="${d}" fill="${f}" ${q}/>`;
const S = (d, w = W, c = L) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const eye = (x, y, r = 4.5) => `<g class="shut">${S(`M${x + 1} ${y - 5}q-7 4-4 11`, 3)}</g><g class="opened"><circle cx="${x - 3}" cy="${y}" r="${r}" fill="${L}"/><circle cx="${x - 3}" cy="${y - 1.6}" r="2" fill="${D}"/></g>`;
/** あおむけの横顔。左が頭のてっぺん、上が鼻。1人ずつ、線の形がちがう */
export const PEOPLE = {
  chichi: { name: '父', nose: [8, -62], body: 1, draw: () => P('M62 14L60-4Q50-8 47-20Q45-35 33-33Q28-34 27-30Q26-37 20-34Q19-40 14-36Q17-50 9-59Q1-64-2-52L-6-36Q-22-44-37-34Q-52-20-48 14Z', B) + S('M-48 6Q-60-24-36-37M-54 0L-62-8M-55-10L-62-20M-48-22L-56-32M-40-31L-46-42', 3) + S('M40-24l3-5M46-14l5-3M36-22l1-5M43-8l5-1M34-14l2-4', 1.8) + eye(-6, -25) + S('M-14-38q-2-6 4-7', 3) + S('M6-10q-7-6-13 1q-2 9 7 8', 2.4) },
  imouto: { name: '妹', nose: [6, -40], body: 0.72, draw: () => P('M44 14L42 2Q34 0 32-9Q30-20 21-18Q18-18 17-15Q15-21 11-18Q12-24 9-29Q4-34 1-27L0-20Q-14-34-32-26Q-50-14-46 14Z', B) + F('M-46 14Q-56-18-34-29Q-18-36-4-24L-8-12-15-16-19-6-27-12-29 6-38 0-36 14Z', L) + `<circle cx="-46" cy="-24" r="9" fill="${L}"/><circle cx="-60" cy="-22" r="6" fill="${L}"/>` + eye(1, -11, 4) + S('M26-10q4 2 4 6', 2) },
  haha: { name: '母', nose: [6, -52], body: 0.9, draw: () => P('M58 14L56-1Q44-5 41-16Q40-29 30-27Q26-29 25-24Q23-31 17-28Q17-33 13-31Q14-40 9-48Q3-53 0-43L-5-31Q-22-40-36-30Q-50-18-47 14Z', B) + F('M-47 14Q-56-20-34-33Q-20-40-8-34Q-20-24-16-6Q-10 4-14 14Z', L) + `<circle cx="-58" cy="-6" r="15" fill="${L}"/>` + S('M-66-12q8-7 15 0M-67-3q9 6 17 0', 2, D) + eye(-3, -19) + S('M-3 2q-6-4-10 2q0 7 7 6', 2.2) + `<circle cx="-3" cy="13" r="2.4" fill="${L}"/>` },
  jii: { name: 'じいちゃん', nose: [6, -58], body: 0.9, draw: () => P('M60 14L58 0Q52-2 50-13Q50-31 40-30Q36-29 35-22L27-14L22-27Q20-33 15-31Q18-46 9-55Q1-60-3-47L-7-31Q-24-42-39-30Q-54-16-49 14Z', B) + S('M-10-36Q-20-46-12-54M-13-35Q-24-41-22-51M-7-38Q-10-48-3-54', 3) + S('M-28-30q4 7 0 14M-35-24q3 5 0 11', 2) + eye(-6, -21) + S('M23-30q6-9 13-6M24-27q8-4 13 0', 3) + S('M-2-2q-8-7-15 1q-2 11 8 10', 2.4) + S('M-52 2l-8-3M-50 9l-9 1', 2.4) },
  me: { name: 'わたし', nose: [6, -48], body: 0.95, draw: () => P('M56 14L54-2Q45-5 43-15Q42-28 32-25Q28-27 27-22Q25-30 19-27Q20-32 15-30Q17-40 9-46Q2-50-1-41L-5-31Q-21-41-36-31Q-51-19-48 14Z', B) + F('M-49 14Q-60-12-40-32Q-52-40-56-52Q-42-48-32-37Q-34-50-28-58Q-22-46-18-38Q-8-44 0-42L-4-30Q-16-30-20-16L-26-4-32 14Z', L) + eye(-2, -21) + S('M-12 0q-7-6-12 1q-1 9 7 8', 2.4) + S('M30-12q3 1 4 4', 2) },
  neko: { name: 'ねこ', nose: [12, -34], body: 0.7, draw: () => P('M44 14Q44 0 34-6Q30-16 24-18Q20-30 13-30Q6-30 3-20Q-6-28-18-24L-46-38-38-12-58-2-38 14Z', B) + S('M12-30l0 6M12-24q7 0 10 6M20-22l20-18M23-17l24-11M14-28l12-24', 2) + eye(-2, -8) + S('M-40-32l8 14M-50-3l14-3', 2) + S('M-22-22l3 9M-15-23l2 8', 2.4) },
  kame: { name: 'カメの部長', nose: [10, -32], body: 1.12, draw: () => P('M56 14L46-2Q34-6 28-14Q18-32 2-29Q-22-26-26-6Q-28 8-16 14Z', B) + S('M14-26l3 2M26-12Q14-8 6-12', 2.4) + eye(-2, -12) + S('M34 0l6 8M40 4l6 6', 2) },
};
const nekoIn = () => `<path d="M-46 20Q-58-22-18-30Q24-38 44-12Q54 6 46 20Z" fill="#f2f0ea"/><path d="M-6-32Q24-36 42-14Q30 0 14-4Q-2-10-6-32Z" fill="#33303f"/><path d="M-60-8L-58-32-44-24Q-34-28-24-24L-12-34-10-8Q-14 12-36 12Q-56 12-60-8Z" fill="#f2f0ea"/><path d="M-24-24L-12-34-10-10Q-22-10-24-24Z" fill="#33303f"/><path d="M-50-6q4 4 8 0M-30-6q4 4 8 0M-40 1l4 3 4-3" fill="none" stroke="#1d1c47" stroke-width="2.4" stroke-linecap="round"/><path d="M44 12Q66 16 58-2" fill="none" stroke="#33303f" stroke-width="9" stroke-linecap="round"/>`;
const kameIn = () => `<path d="M-40 14Q-66 14-62-4Q-56-16-42-8L-30 6Z" fill="#7fb36a"/><circle cx="-54" cy="-3" r="2.6" fill="#1d1c47"/><path d="M-34 20l-8 8h16ZM22 20l-4 8h16Z" fill="#7fb36a"/><path d="M-44 18Q-38-32 2-32Q42-32 48 18Z" fill="#a5743a"/><path d="M-16-26L-24-4-8 16M18-28L26-6 12 16M-24-4H26M-24-4L-42 8M26-6L46 8" fill="none" stroke="#6d4a1f" stroke-width="3"/>`;
const hand = '<path d="M-150-26Q-96-30-60-20Q-30-26-12-14Q0-6-8 0Q-22-4-34-4Q-20 2-22 10Q-34 18-58 12Q-100 8-150 14Z" fill="#f6b48c"/><path d="M-150-32L-104-32-104 18-150 18Z" fill="#e4402e"/>';
export function room(who) {
  const p = PEOPLE[who];
  const cat = who !== 'neko';
  const b = p.body;
  const end = 150 + 210 * b;
  const top = 128 - 30 * b;
  const mid = 160 + 84 * b;
  return `<svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
  <g class="win">${P('M262 10H378V88H262Z', '#12123a')}<g class="stars">${[[276, 28], [300, 60], [338, 24], [362, 66], [320, 44]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8" fill="${L}"/>`).join('')}</g><g class="gale"><rect x="263" y="11" width="114" height="76" fill="#bfe6fb"/>${Array.from({ length: 12 }, (_, i) => `<g transform="translate(${268 + ((i * 37) % 104)} 0)"><circle class="fall" style="animation-delay:-${(i * 0.37).toFixed(2)}s" r="${2.4 + (i % 3)}" fill="#fff"/></g>`).join('')}</g>
    <g class="sash">${P('M264 12H320V86H264Z', '#2a2960', 'fill-opacity=".45"')}${S('M292 12V86M264 49H320')}</g><g class="sash2">${P('M320 12H376V86H320Z', '#2a2960', 'fill-opacity=".45"')}${S('M348 12V86M320 49H376')}</g></g>
  ${S('M0 196H400')}${S('M40 206H150M210 210H380', 2)}
  <g class="turner"><g class="man">
    ${P('M38 178Q30 160 54 158H150Q168 162 158 180Q150 194 60 192Q38 192 38 178Z', D)}
    <g transform="translate(100 160)"><g class="head">${p.draw()}</g></g>
    <g class="feet"><path d="M${end - 66} 158Q${end - 60} ${top + 4} ${end - 28} ${top + 6}Q${end - 2} ${top + 10} ${end} 160Z" fill="#e4402e"/></g>
    <g class="belly">${P(`M146 192Q140 160 162 150Q${mid - 40} ${top} ${mid} ${top}Q${end - 70} ${top + 4} ${end - 50} ${top + 26}Q${end - 24} ${top + 6} ${end - 8} ${top + 30}Q${end + 8} 168 ${end + 4} 194Z`, D)}
      ${S(`M150 176Q162 160 178 158M${mid - 30} ${top + 18}q30-10 60 4M${mid + 20} ${top + 52}q26-8 44 6M196 172q20-10 40-2`, 2)}
      <g transform="translate(${mid} ${top - 14})"><g class="it neko">${cat ? nekoIn() : kameIn()}</g></g></g>
    <g transform="translate(${end - 26} ${top + 30})"><g class="it yutanpo">${[-18, 0, 18].map((x) => `<path d="M${x} -26q-6-9 0-17t0-16" fill="none" stroke="#ff8a5c" stroke-width="5" stroke-linecap="round"/>`).join('')}</g></g>
    <g class="it mizu"><path d="M168 172Q176 186 180 200" fill="none" stroke="#e7e4ff" stroke-width="11" stroke-linecap="round"/><path d="M146 194H222L212 218H156Z" fill="#ffce3f"/><ellipse cx="184" cy="194" rx="38" ry="7" fill="#4fb2ec"/><path d="M180 196V186" stroke="#e7e4ff" stroke-width="11" stroke-linecap="round"/></g>
  </g></g>
  <g class="noses" transform="translate(${100 + p.nose[0]} ${160 + p.nose[1]})">${Object.entries(THINGS).map(([k, f]) => `<g class="it ${k}"><g transform="translate(-26 -6)">${hand}</g><g transform="translate(-8 -20) scale(.25)">${f()}</g></g>`).join('')}</g>
  <g class="zz" transform="translate(${118 + p.nose[0]} ${140 + p.nose[1]})"><text x="14" y="0" font-size="17">ぐう</text></g>
</svg>`;
}
export const face = (who) => `<svg viewBox="-70 -70 140 90" aria-hidden="true">${PEOPLE[who].draw()}</svg>`;
/** ボタンの絵 */
export const icon = {
  negaeri: () => '<svg viewBox="0 0 80 64" aria-hidden="true"><path d="M10 52Q10 34 34 34H56Q72 34 72 52Z" fill="#e4402e"/><circle cx="20" cy="34" r="11" fill="#f6b48c"/><path d="M9 33Q10 21 21 22Q30 23 31 32Q20 26 9 33Z" fill="#1a1c3a"/><path d="M30 20Q44 4 62 16" fill="none" stroke="#1a1c3a" stroke-width="5" stroke-linecap="round"/><path d="M66 6L66 22L51 20Z" fill="#1a1c3a"/></svg>',
  ...Object.fromEntries(Object.entries(THINGS).map(([k, f]) => [k, () => `<svg viewBox="-124 -124 248 248" aria-hidden="true">${f()}</svg>`])),
  neko: (who) => `<svg viewBox="-68 -46 136 80" aria-hidden="true">${who === 'neko' ? kameIn() : nekoIn()}</svg>`,
  mado: () => '<svg viewBox="0 0 80 64" aria-hidden="true"><path d="M6 4H74V60H6Z" fill="#bfe6fb"/><circle cx="52" cy="18" r="4" fill="#fff"/><circle cx="62" cy="36" r="5" fill="#fff"/><circle cx="48" cy="46" r="4" fill="#fff"/><path d="M6 4H36V60H6ZM21 4V60M6 32H36" fill="#5b7fd0" stroke="#fff" stroke-width="4"/><path d="M6 4H74V60H6Z" fill="none" stroke="#fff" stroke-width="5"/></svg>',
  yutanpo: () => '<svg viewBox="0 0 80 64" aria-hidden="true"><path d="M8 40Q8 18 40 18T72 40T40 60T8 40Z" fill="#e4402e"/><path d="M20 28V52M31 24V56M42 23V57M53 25V55M63 30V50" stroke="#a52718" stroke-width="4" stroke-linecap="round"/><path d="M32 8H48V20H32Z" fill="#ffce3f"/></svg>',
  mizu: () => '<svg viewBox="0 0 80 64" aria-hidden="true"><path d="M4 26H76L64 58H16Z" fill="#ffce3f"/><ellipse cx="40" cy="26" rx="36" ry="10" fill="#e0a91c"/><ellipse cx="40" cy="27" rx="31" ry="7" fill="#4fb2ec"/></svg>',
};
