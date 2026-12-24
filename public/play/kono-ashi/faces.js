/* こたつの人たちの寝顔。100×84 の中に、顔とふとん。起きると目があく。 */
export const YARN = {
  aka: ['#c8323a', '#f6e7cf'], ai: ['#2f5fa8', '#f6e7cf'], momo: ['#ee8fa5', '#fff4ea'], kara: ['#f0b429', '#7a3b12'], mido: ['#3f9a6b', '#f6e7cf'],
};
const INK = '#2a1a16';
const e = (x, y, rx, ry, f) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}"/>`;
const p = (d, f, more = '') => `<path d="${d}" fill="${f}" ${more}/>`;
const l = (d, c = INK, w = 2.6) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

/** 目と口。asleep / ok（起きて、にっこり）/ no（起きて、へんな顔） */
function face(mood, x = 50, y = 41, d = 10, brow = '') {
  const shut = l(`M${x - d - 5} ${y}q5 4.5 10 0M${x + d - 5} ${y}q5 4.5 10 0`);
  const open = e(x - d, y, 2.7, 3.4, INK) + e(x + d, y, 2.7, 3.4, INK);
  if (mood === 'ok') return brow + l(`M${x - d - 5} ${y + 1}q5-6 10 0M${x + d - 5} ${y + 1}q5-6 10 0`) + p(`M${x - 6} ${y + 9}q6 9 12 0Z`, INK);
  if (mood === 'no') return brow + open + l(`M${x - 6} ${y + 13}q3-5 6-1t6-1`);
  return brow + shut + e(x + 1, y + 12, 2.6, 2.2, INK);
}
const SKIN = '#f3c9a4';
const head = (rx = 24, ry = 24, y = 42, f = SKIN) => e(50 - rx, y + 1, 5, 6, f) + e(50 + rx, y + 1, 5, 6, f) + e(50, y, rx, ry, f);
const cheeks = e(35, 49, 5, 3.4, '#ea9a83') + e(65, 49, 5, 3.4, '#ea9a83');
const K = '#2b211f';

const LOOKS = {
  wakai: (m) => head() + p('M25 40Q22 12 50 13Q79 12 75 40Q71 28 62 27L58 21 52 28 44 20 40 29Q29 29 25 40Z', K) + face(m, 50, 42, 10, l('M35 34h9M56 34h9', K, 3)),
  otou: (m) => head(25, 24) + p('M25 38Q24 14 50 14Q76 14 75 38Q72 25 58 23Q36 21 25 38Z', '#3c302c') + face(m) + p('M40 49q10-6 20 0q-10 3-20 0Z', '#3c302c'),
  jii: (m) => head(25, 25) + p('M23 44Q19 30 28 25Q28 36 27 44ZM77 44Q81 30 72 25Q72 36 73 44Z', '#eeeae2') + face(m, 50, 42, 10, l('M34 34q5-4 10-1M56 33q5-3 10 1', '#eeeae2', 4)) + p('M38 50q12-7 24 0q-5 5-12 2q-7 3-12-2Z', '#eeeae2') + l('M43 22h14M41 26h18', '#d79f79', 1.6),
  gifu: (m) => head(26, 23, 43) + face(m, 50, 43, 11, l('M32 36q6-6 12-2M56 34q6-4 12 2', '#8d857d', 5)) + l('M42 25h16', '#d79f79', 1.6) + l('M31 54q-3 4-2 7M69 54q3 4 2 7', '#d79f79', 1.6),
  gibo: (m) => e(50, 11, 11, 9, '#9b938c') + head(23, 24) + p('M26 42Q22 16 50 16Q78 16 74 42Q70 27 50 25Q30 27 26 42Z', '#9b938c') + l('M50 16v9M38 18q4 4 3 8M62 18q-4 4-3 8', '#7f7871', 1.6) + face(m) + l('M31 47q-3 2-4 5M69 47q3 2 4 5', '#d79f79', 1.6),
  haha: (m) => e(50, 11, 11, 9, '#e9e4da') + l('M34 4L66 18', '#c8323a', 3) + head(23, 24) + p('M26 42Q22 16 50 16Q78 16 74 42Q70 27 50 25Q30 27 26 42Z', '#e9e4da') + l('M50 16v9M38 18q4 4 3 8M62 18q-4 4-3 8', '#c9c2b4', 1.6) + face(m) + l('M31 47q-3 2-4 5M69 47q3 2 4 5', '#d79f79', 1.6),
  akan: (m) => head(21, 20, 46) + l('M50 26q-8-9 0-12q7 0 4 6', '#6b4a35', 3) + cheeks + face(m, 50, 46, 8),
  onna: (m) => p('M22 60Q18 14 50 14Q82 14 78 60L66 62H34Z', '#43261c') + head(22, 22, 44) + p('M28 42Q28 24 50 23Q72 24 72 42Q62 33 50 33Q38 33 28 42Z', '#43261c') + cheeks + face(m, 50, 46, 9) + e(74, 24, 6, 5, '#c8323a'),
  juudai: (m) => p('M20 72Q14 12 50 12Q86 12 80 72Z', '#33211c') + head(22, 23, 43) + p('M27 44Q26 22 52 21Q45 34 27 44ZM73 44Q74 23 52 21Q58 34 73 44Z', '#33211c') + face(m, 50, 45, 9) + l('M22 42Q20 8 50 8Q80 8 78 42', '#f0b429', 4) + `<rect x="15" y="36" width="11" height="17" rx="5" fill="#f0b429"/><rect x="74" y="36" width="11" height="17" rx="5" fill="#f0b429"/>`,
  otona: (m) => p('M23 56Q17 12 52 13Q84 14 77 56Q74 62 69 58H31Q26 62 23 56Z', '#43261c') + head(22, 23, 43) + p('M27 42Q28 22 62 22Q74 28 73 42Q64 38 60 30Q46 40 27 42Z', '#43261c') + face(m, 50, 45, 9),
  otoko: (m) => head(23, 23, 43) + p('M26 38L25 24 32 27 34 16 42 21 49 12 55 20 65 15 66 25 75 23 74 38Q66 28 50 28Q34 28 26 38Z', K) + cheeks + face(m, 50, 44, 9) + l('M57 52l8 3', '#fff4ea', 5),
  wakamono: (m) => head(24, 24) + p('M25 42Q20 14 50 12Q82 13 75 42L70 30 60 33 58 25 47 33 42 26 34 34 31 29Z', '#7a4a26') + face(m, 50, 43, 10) + l('M50 60v4', K, 3),
  takashi: (m) => head(22, 25) + p('M27 38Q24 14 54 14Q78 15 73 38Q70 28 62 25Q44 30 36 22Q30 28 27 38Z', '#1f1a1c') + `<g fill="none" stroke="${INK}" stroke-width="2"><circle cx="40" cy="42" r="8"/><circle cx="60" cy="42" r="8"/><path d="M48 42h4"/></g>` + face(m),
  neko: (m) => p('M26 34L28 10 44 22H56L72 10 74 34Z', '#6b6560') + e(50, 42, 27, 22, '#6b6560') + e(50, 51, 14, 10, '#f4efe6') + l('M44 21v8M50 20v9M56 21v8', '#3f3a37', 3) + face(m, 50, 42, 12) + p('M46 48h8l-4 4Z', '#ee8fa5') + l('M24 46l-14-3M24 51l-13 3M76 46l14-3M76 51l13 3', '#f4efe6', 1.6),
  kame: (m) => p('M8 62Q10 22 50 20Q90 22 92 62Z', '#4b6b3a') + l('M34 30L28 50 42 60M66 30L72 50 58 60M34 30H66', '#2f4826', 3) + e(50, 52, 17, 15, '#a9b86a') + face(m === 'ok' ? 'asleep' : m, 50, 50, 8),
};

let uid = 0;
/** 編み目。V を並べる */
export function knit(id, [a, b], motif = 'shima') {
  const v = (x, y, c) => `<path d="M${x} ${y}l4 5v5l-4-5ZM${x + 8} ${y}l-4 5v5l4-5Z" fill="${c}"/>`;
  const rows = { shima: [1, 1, 0, 0], mizu: ['0100', '0000', '0001', '0000'], giza: ['1000', '0101', '0010', '0000'], muji: [0, 0, 0, 0], koushi: ['1100', '1100', '0011', '0011'] }[motif];
  let s = '';
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) for (const y of [r * 6, r * 6 - 24]) s += v(c * 8, y, (typeof rows[r] === 'string' ? rows[r][c] === '1' : rows[r]) ? b : a);
  return `<pattern id="${id}" width="32" height="24" patternUnits="userSpaceOnUse"><rect width="32" height="24" fill="${a}"/>${s}<path d="M0 0H32M0 6H32M0 12H32M0 18H32" stroke="#000" stroke-opacity=".12" stroke-width="1"/></pattern>`;
}
export const MOTIF = { aka: 'giza', ai: 'shima', momo: 'mizu', kara: 'koushi', mido: 'muji' };

export function portrait(person, mood = 'asleep') {
  const id = `q${++uid}`;
  return `<svg viewBox="0 0 100 84" aria-hidden="true"><defs>${knit(id, YARN[person.color], MOTIF[person.color])}</defs><path d="M10 72Q8 36 24 32H76Q92 36 90 72Z" fill="#f7efe0"/><g class="head">${LOOKS[person.look](mood)}</g><path d="M0 84V68Q24 58 50 63T100 66V84Z" fill="url(#${id})"/><path d="M0 68Q24 58 50 63T100 66" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2.5"/></svg>`;
}

/** 横から見た靴下。つま先は右。かかとが (0,0) のあたり、足首は上へ */
export const SOCK = 'M-15-46L-15-6Q-15 17 8 18L40 18Q55 17 55 3Q55-10 38-12L22-14Q15-16 15-24L15-46Z';
export const CUFF = 'M-18-52H18V-38H-18Z';
export const sockSvg = (color, id, two) => {
  const one = (x, y) => `<g transform="translate(${x} ${y})"><path d="${SOCK}" fill="url(#${id})" stroke="#1b100d" stroke-width="2.5"/><path d="${CUFF}" fill="${YARN[color][1]}" stroke="#1b100d" stroke-width="2.5"/></g>`;
  return `<svg viewBox="${two ? '-24 -60 130 86' : '-24 -60 88 86'}" aria-hidden="true"><defs>${knit(id, YARN[color], MOTIF[color])}</defs>${two ? one(42, 0) : ''}${one(0, 0)}</svg>`;
};
