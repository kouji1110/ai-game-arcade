/* 絵。バックミラーの中の子ども、道、種類のしるし。ぜんぶ SVG の文字列で返す。 */
export const ICON = {
  t: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c2 0 9 11 9 14.500C21 20 19 21 17 21H7c-2 0-4-1-4-3.500C3 14 10 3 12 3Z" fill="#ff9a3d"/><path d="M8 14h8v7H8Z" fill="#14202e"/></svg>',
  a: '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="#ff7f9f"><ellipse cx="12" cy="16" rx="6" ry="5"/><circle cx="4.500" cy="11" r="2.500"/><circle cx="9" cy="6" r="2.700"/><circle cx="15" cy="6" r="2.700"/><circle cx="19.500" cy="11" r="2.500"/></g></svg>',
  m: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500 21 7v10l-9 4.500L3 17V7Z" fill="#63c9f2"/><path d="M3 7l9 4.500L21 7M12 11.500v10" fill="none" stroke="#14202e" stroke-width="1.800"/></svg>',
};
export const KIND = { t: '食べもの', a: '生きもの', m: 'もの' };

const SKY = {
  day: { up: '#7fc4e8', low: '#d6eef5', hill: '#4c8a86', road: '#59636d', town: '#3d6f78', lamp: 0 },
  dusk: { up: '#3b3a78', low: '#f08a55', hill: '#3a2f5c', road: '#2f3044', town: '#2a2348', lamp: 1 },
  night: { up: '#0d1733', low: '#27406f', hill: '#0a1128', road: '#1c2438', town: '#0b1430', lamp: 1 },
  rain: { up: '#1f2b3d', low: '#4c6076', hill: '#18222f', road: '#28323f', town: '#141d29', lamp: 1 },
  snow: { up: '#24365c', low: '#8ea4c4', hill: '#dfe8f2', road: '#6d7b91', town: '#2d3d5e', lamp: 1 },
  dawn: { up: '#5a78b8', low: '#ffd7a8', hill: '#4a5c86', road: '#4a5066', town: '#3a4a74', lamp: 0 },
};
export const inkOf = (sky) => SKY[sky].up;

/** 前の道。turn が進むと、車の列が少しずつ動く */
export function road(sky, turn = 0, rear = false) {
  const c = SKY[sky];
  let s = `<rect x="-900" y="-900" width="2200" height="1700" fill="${c.up}"/><path d="M-900 250H1300V430H-900Z" fill="${c.low}"/>`;
  for (let i = 0; i < 6; i++) s += `<rect x="-900" y="${130 + i * 20}" width="2200" height="20.5" fill="${c.low}" opacity="${(0.14 * (i + 1)).toFixed(2)}"/>`;
  if (sky === 'night') s += [[40, 40], [92, 110], [150, 60], [210, 150], [262, 46], [330, 120], [372, 70], [306, 190], [20, 170]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.800" fill="#fff"/>`).join('');
  s += `<path d="M-900 350Q-700 300 -480 352T-200 340T0 372Q60 330 120 356T250 340T400 362Q560 310 740 356T1300 330V460H-900Z" fill="${c.hill}"/>`;
  for (let i = 0; i < 58; i++) { const h = 14 + ((i * 37) % 30); const x = i * 38 - 880; s += `<rect x="${x}" y="${400 - h}" width="30" height="${h + 40}" fill="${c.town}"/>${c.lamp ? `<rect x="${x + 7}" y="${408 - h}" width="5" height="6" fill="#ffd36b"/><rect x="${x + 18}" y="${418 - h}" width="5" height="6" fill="#ffd36b" opacity="${i % 3 ? 0.2 : 1}"/>` : ''}`; }
  s += `<path d="M-900 420H1300V900H-900Z" fill="${sky === 'snow' ? '#e6edf5' : c.hill}"/><path d="M176 416H224L555 896H-155Z" fill="${c.road}"/>`;
  s += `<path d="M186 416L60 700M214 416L340 700" stroke="#f5f1e6" stroke-width="3" stroke-dasharray="26 22" stroke-dashoffset="${-turn * 24}" opacity=".7" fill="none"/>`;
  const car = (x, y, k, body) => `<g transform="translate(${x} ${y}) scale(${k})"><rect x="-34" y="-8" width="14" height="14" rx="3" fill="#0b0e16"/><rect x="20" y="-8" width="14" height="14" rx="3" fill="#0b0e16"/><path d="M-24 -44h48l8 22h-64Z" fill="${body}"/><path d="M-20 -40h40l5 16h-50Z" fill="#101a2c"/><rect x="-37" y="-24" width="74" height="24" rx="6" fill="${body}"/><rect x="-35" y="-20" width="15" height="9" rx="3" fill="#ff3b30"/><rect x="20" y="-20" width="15" height="9" rx="3" fill="#ff3b30"/>${c.lamp ? '<circle cx="-27" cy="-15" r="19" fill="#ff3b30" opacity=".22"/><circle cx="27" cy="-15" r="19" fill="#ff3b30" opacity=".22"/>' : ''}</g>`;
  const d = (turn % 5) * 1.5;
  s += car(203, 432 - d, 0.28, '#7a8aa8') + car(188, 446 - d, 0.4, '#b8483f') + car(216, 466 - d, 0.58, '#d9d4c4') + car(172, 500 - d, 0.86, '#39506f');
  if (sky === 'rain') for (let i = 0; i < 130; i++) { const x = ((i * 97) % 1500) - 550; const y = (i * 151) % 640; s += `<path d="M${x} ${y}l-5 22" stroke="#cfe0f0" stroke-width="1.600" opacity=".4"/>`; }
  if (sky === 'snow') for (let i = 0; i < 130; i++) s += `<circle cx="${((i * 97) % 1500) - 550}" cy="${(i * 151) % 560}" r="${1.5 + (i % 3)}" fill="#fff" opacity=".85"/>`;
  // うしろの席から見た、前の2つの席とハンドル
  if (rear) {
    const seat = (x) => `<path d="M${x - 66} 900V566q0-44 44-44h44q44 0 44 44v334Z" fill="#3f3448"/><path d="M${x - 54} 900V572q0-38 38-38h32q38 0 38 38v328Z" fill="#54465e"/><rect x="${x - 34}" y="452" width="68" height="58" rx="20" fill="#54465e" stroke="#3f3448" stroke-width="5"/><path d="M${x - 14} 508v18M${x + 14} 508v18" stroke="#a9a2b4" stroke-width="5"/>`;
    s += `<path d="M-900 548Q200 498 1300 548V900H-900Z" fill="#1d1a26"/><ellipse cx="312" cy="534" rx="58" ry="26" fill="none" stroke="#0d0c12" stroke-width="10"/><path d="M236 640q0-92 76-92t76 92Z" fill="${rear}"/><ellipse cx="312" cy="462" rx="40" ry="42" fill="#33231f"/>${seat(88)}${seat(312)}`;
  }
  return `<svg viewBox="0 0 400 700" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${s}</svg>`;
}

const TOP = { 4: '#ffcf3f', 5: '#ff7f9f', 6: '#63c9f2', 7: '#ffffff', 8: '#8bd17c', 9: '#ff5a4a', 10: '#5a78c8', 11: '#ff9a3d', 12: '#9a8bd0', 13: '#4fb0a5', 14: '#e8ecf2', 15: '#c9566b', 16: '#2f4a78', 17: '#7b8f4a', 18: '#d9b98a' };
/** ともだち（ミラーの左）。めがねと、みじかいかみ */
function buddy(L, says) {
  const x = 47; const y = 88; const skin = '#e9b98c'; const hair = '#5a3a22';
  return `<path d="M-14 172Q-12 124 30 122H64Q104 124 106 172Z" fill="#ffd34d" stroke="${L}" stroke-width="3"/><path d="M12 124L92 170" stroke="#1d1a26" stroke-width="8"/>`
    + `<g transform="rotate(${says ? -5 : 4} ${x} 120)"><circle cx="${x - 34}" cy="${y + 5}" r="7" fill="${skin}" stroke="${L}" stroke-width="2.5"/><circle cx="${x + 34}" cy="${y + 5}" r="7" fill="${skin}" stroke="${L}" stroke-width="2.5"/><ellipse cx="${x}" cy="${y}" rx="34" ry="36" fill="${skin}" stroke="${L}" stroke-width="3"/>`
    + `<path d="M${x - 35} ${y - 4}Q${x - 34} ${y - 44} ${x} ${y - 43}T${x + 35} ${y - 4}L${x + 27} ${y - 15}L${x + 17} ${y - 9}L${x + 6} ${y - 18}L${x - 6} ${y - 9}L${x - 17} ${y - 18}L${x - 27} ${y - 9}Z" fill="${hair}"/>`
    + `<circle cx="${x - 13}" cy="${y + 5}" r="3.6" fill="${L}"/><circle cx="${x + 13}" cy="${y + 5}" r="3.6" fill="${L}"/><g fill="none" stroke="${L}" stroke-width="2.4"><circle cx="${x - 13}" cy="${y + 5}" r="9.5"/><circle cx="${x + 13}" cy="${y + 5}" r="9.5"/><path d="M${x - 3.5} ${y + 5}h7"/></g>`
    + (says ? `<path d="M${x - 10} ${y + 18}h20q-1 13-10 13t-10-13Z" fill="#8f2230" stroke="${L}" stroke-width="2.5"/>` : `<path d="M${x - 6} ${y + 21}q6 5 12 0" stroke="${L}" stroke-width="3" fill="none" stroke-linecap="round"/>`) + '</g>';
}
/** ミラーの中。mood: idle / think（考え中）/ glad（はった）/ stuck（ことばがない）/ sleep / smug */
export function mirror({ age, sky, mikan, phones, back, friend }, mood = 'idle') {
  const c = SKY[sky];
  const grown = (age - 4) / 14; // 0..1
  const L = '#1b1420';
  const skin = '#f6cfa8';
  const hair = '#33231f';
  const says = mood === 'friend';
  if (says) mood = 'idle';
  const headY = 92 - grown * 14;
  const r = 40 - grown * 3;
  const body = 46 + grown * 26;
  let s = `<rect width="380" height="160" fill="${c.low}"/><rect width="380" height="42" fill="${c.up}" opacity=".55"/>`;
  s += c.lamp ? '<circle cx="36" cy="58" r="8" fill="#fff4c4"/><circle cx="36" cy="58" r="17" fill="#fff4c4" opacity=".25"/><circle cx="70" cy="58" r="8" fill="#fff4c4"/><circle cx="70" cy="58" r="17" fill="#fff4c4" opacity=".25"/>' : '<path d="M22 44h54l8 24H14Z" fill="#6d8aa0"/>';
  // うしろの席
  s += '<path d="M0 0h380v20H0Z" fill="#241c2a"/><path d="M0 84Q100 68 190 70T380 84V160H0Z" fill="#54465e"/><path d="M0 84Q100 68 190 70T380 84V94Q280 80 190 81T0 94Z" fill="#6c5b78"/><path d="M88 78v82M252 78v82" stroke="#3f3448" stroke-width="3"/>';
  if (age < 8) s += `<path d="M98 160V64q0-20 20-20h68q20 0 20 20v96Z" fill="#c9414b"/><path d="M110 160V70q0-14 14-14h56q14 0 14 14v90Z" fill="#e4616a"/>`;
  if (mikan) s += '<path d="M274 98h86v62h-86Z" fill="#c98d4e"/><path d="M274 98h86v12h-86Z" fill="#a86c33"/><circle cx="292" cy="96" r="12" fill="#ff9a2e"/><circle cx="316" cy="92" r="13" fill="#ffab45"/><circle cx="341" cy="96" r="12" fill="#ff9a2e"/><rect x="298" y="122" width="38" height="20" rx="3" fill="#fff6e2"/><path d="M272 160L364 92" stroke="#1d1a26" stroke-width="9"/>';
  if (back) s += '<path d="M20 100q34-24 72 0l8 60H12Z" fill="#3f6b8f"/><path d="M40 96q16-18 32 0" fill="none" stroke="#27455e" stroke-width="5"/><rect x="34" y="122" width="44" height="26" rx="5" fill="#557fa3"/>';
  if (friend) s += buddy(L, says);
  // からだ
  const cx = 152;
  s += `<path d="M${cx - body} 172Q${cx - body} ${headY + r + 6} ${cx - 16} ${headY + r + 2}H${cx + 16}Q${cx + body} ${headY + r + 6} ${cx + body} 172Z" fill="${TOP[age]}" stroke="${L}" stroke-width="3"/><path d="M${cx + 28} ${headY + r + 6}L${cx - body + 6} 170" stroke="#1d1a26" stroke-width="8"/>`;
  const tilt = mood === 'sleep' ? 16 : mood === 'think' ? -7 : mood === 'glad' ? 5 : 0;
  s += `<g transform="rotate(${tilt} ${cx} ${headY + r})">`;
  // かみ（年で変わる）
  if (age >= 9 && age < 18) s += `<path d="M${cx - r - 5} ${headY + 26 + grown * 14}Q${cx - r - 12} ${headY - r - 10} ${cx} ${headY - r - 9}T${cx + r + 5} ${headY + 26 + grown * 14}Z" fill="${hair}"/>`;
  if (age === 5 || age === 7) s += `<circle cx="${cx - r - 6}" cy="${headY - 14}" r="13" fill="${hair}"/><circle cx="${cx + r + 6}" cy="${headY - 14}" r="13" fill="${hair}"/>`;
  s += `<circle cx="${cx - r}" cy="${headY + 5}" r="8" fill="${skin}" stroke="${L}" stroke-width="2.500"/><circle cx="${cx + r}" cy="${headY + 5}" r="8" fill="${skin}" stroke="${L}" stroke-width="2.500"/>`;
  s += `<ellipse cx="${cx}" cy="${headY}" rx="${r}" ry="${r + grown * 4}" fill="${skin}" stroke="${L}" stroke-width="3"/>`;
  s += `<path d="M${cx - r - 1} ${headY - 4}Q${cx - r + 2} ${headY - r - 9} ${cx} ${headY - r - 8}T${cx + r + 1} ${headY - 4}Q${cx + 22} ${headY - 10} ${cx + 12} ${headY - 21}Q${cx - 4} ${headY - 8} ${cx - r - 1} ${headY - 4}Z" fill="${hair}"/>`;
  if (age === 4 || age === 9) s += `<path d="M${cx - r - 3} ${headY - 14}Q${cx - r} ${headY - r - 18} ${cx} ${headY - r - 17}T${cx + r + 3} ${headY - 14}Z" fill="${age === 4 ? '#8fa3b8' : '#ff5a4a'}" stroke="${L}" stroke-width="3"/>${age === 4 ? `<ellipse cx="${cx - 34}" cy="${headY - 34}" rx="13" ry="10" fill="#a9bccf" stroke="${L}" stroke-width="2.500"/><ellipse cx="${cx + 34}" cy="${headY - 34}" rx="13" ry="10" fill="#a9bccf" stroke="${L}" stroke-width="2.500"/><path d="M${cx} ${headY - 26}q2 16 12 12" stroke="#a9bccf" stroke-width="7" fill="none" stroke-linecap="round"/>` : `<path d="M${cx - r - 3} ${headY - 15}h${2 * r + 6}" stroke="#fff" stroke-width="5"/>`}`;
  if (phones) s += `<path d="M${cx - r - 1} ${headY + 8}Q${cx - 30} ${headY + 40} ${cx - 8} ${headY + 60}" fill="none" stroke="#fff" stroke-width="2.500"/><circle cx="${cx - r + 1}" cy="${headY + 7}" r="4.500" fill="#fff" stroke="${L}" stroke-width="1.500"/>`;
  // 顔
  const ey = headY + 4;
  const eye = (x) => (mood === 'sleep' ? `<path d="M${x - 7} ${ey}q7 7 14 0" stroke="${L}" stroke-width="3" fill="none" stroke-linecap="round"/>` : mood === 'glad' ? `<path d="M${x - 7} ${ey + 3}q7-10 14 0" stroke="${L}" stroke-width="3.500" fill="none" stroke-linecap="round"/>` : `<ellipse cx="${x + (mood === 'think' ? 2 : 0)}" cy="${ey - (mood === 'think' ? 3 : 0)}" rx="4" ry="${mood === 'stuck' ? 6 : 5}" fill="${L}"/><circle cx="${x + 1.500}" cy="${ey - 2 - (mood === 'think' ? 3 : 0)}" r="1.500" fill="#fff"/>`);
  s += eye(cx - 15) + eye(cx + 15) + `<ellipse cx="${cx - 25}" cy="${ey + 12}" rx="6.500" ry="4" fill="#ff8f86" opacity=".65"/><ellipse cx="${cx + 25}" cy="${ey + 12}" rx="6.500" ry="4" fill="#ff8f86" opacity=".65"/>`;
  const my = ey + 16;
  s += { idle: `<path d="M${cx - 7} ${my}q7 6 14 0" stroke="${L}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    think: `<circle cx="${cx + 2}" cy="${my + 2}" r="3.500" fill="${L}"/>`,
    glad: `<path d="M${cx - 13} ${my - 3}h26q-1 17-13 17t-13-17Z" fill="#8f2230" stroke="${L}" stroke-width="2.500"/>${age === 6 ? `<path d="M${cx - 9} ${my - 2}h5v5h-5ZM${cx + 5} ${my - 2}h5v5h-5Z" fill="#fff"/>` : `<path d="M${cx - 10} ${my - 2}h20v4h-20Z" fill="#fff"/>`}`,
    stuck: `<path d="M${cx - 9} ${my + 3}q4.500-6 9 0t9 0" stroke="${L}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    smug: `<path d="M${cx - 8} ${my}q9 5 16-3" stroke="${L}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    sleep: `<ellipse cx="${cx}" cy="${my + 1}" rx="4" ry="3" fill="#8f2230"/>` }[mood];
  if (age === 18) s += `<path d="M${cx - r + 2} ${headY - 8}q-7 26 2 44" stroke="${hair}" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M${cx + r - 2} ${headY - 8}q7 26-2 44" stroke="${hair}" stroke-width="6" fill="none" stroke-linecap="round"/>`;
  s += '</g>';
  if (mood === 'sleep') s += '<text x="208" y="62" font-size="22" font-weight="800" fill="#fff">z</text><text x="224" y="44" font-size="16" font-weight="800" fill="#fff">z</text>';
  return `<svg viewBox="0 0 380 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${s}</svg>`;
}

/** うしろの席から見たミラー。運転している人の顔が大きく、ときどきとなりの子も。mood は mirror と同じで、yawn（あくび）が1つ多い */
export function driver({ age, sky, mikan, small }, mood = 'idle') {
  const c = SKY[sky];
  const L = '#1b1420'; const skin = '#f6cfa8'; const hair = '#33231f';
  const cx = 186; const y = 76; const r = 50;
  let s = `<rect width="380" height="160" fill="${c.low}"/><rect width="380" height="42" fill="${c.up}" opacity=".55"/>`;
  s += '<path d="M0 0h380v16H0Z" fill="#241c2a"/><path d="M0 104Q100 90 190 92T380 104V160H0Z" fill="#54465e"/><path d="M0 104Q100 90 190 92T380 104V113Q280 101 190 102T0 113Z" fill="#6c5b78"/>';
  if (mikan) s += '<path d="M300 104h70v56h-70Z" fill="#c98d4e"/><path d="M300 104h70v11h-70Z" fill="#a86c33"/><circle cx="315" cy="102" r="10" fill="#ff9a2e"/><circle cx="335" cy="98" r="11" fill="#ffab45"/><circle cx="355" cy="102" r="10" fill="#ff9a2e"/>';
  s += `<path d="M${cx - 92} 172Q${cx - 88} 134 ${cx - 22} 124H${cx + 22}Q${cx + 88} 134 ${cx + 92} 172Z" fill="${topOf(age)}" stroke="${L}" stroke-width="3"/><path d="M${cx - 44} 130L${cx + 40} 172" stroke="#1d1a26" stroke-width="9"/>`;
  s += `<g transform="rotate(${mood === 'think' ? -5 : mood === 'yawn' ? 7 : 0} ${cx} 126)">`;
  s += `<path d="M${cx - r - 4} ${y + 30}Q${cx - r - 12} ${y - r - 12} ${cx} ${y - r - 11}T${cx + r + 4} ${y + 30}Z" fill="${hair}"/>`;
  s += `<circle cx="${cx - r + 2}" cy="${y + 8}" r="9" fill="${skin}" stroke="${L}" stroke-width="2.500"/><circle cx="${cx + r - 2}" cy="${y + 8}" r="9" fill="${skin}" stroke="${L}" stroke-width="2.500"/><ellipse cx="${cx}" cy="${y + 2}" rx="${r - 4}" ry="${r + 3}" fill="${skin}" stroke="${L}" stroke-width="3"/>`;
  s += `<path d="M${cx - r + 2} ${y - 2}Q${cx - r + 4} ${y - r - 10} ${cx} ${y - r - 9}T${cx + r - 2} ${y - 2}Q${cx + 26} ${y - 12} ${cx + 14} ${y - 26}Q${cx - 6} ${y - 10} ${cx - r + 2} ${y - 2}Z" fill="${hair}"/>`;
  const ey = y + 4;
  const shutEye = mood === 'glad' || mood === 'yawn';
  for (const x of [cx - 19, cx + 19]) {
    s += `<path d="M${x - 9} ${ey - 13 - (mood === 'stuck' ? 4 : 0)}q9-5 18 0" stroke="${hair}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    s += shutEye ? `<path d="M${x - 8} ${ey + (mood === 'yawn' ? 0 : 4)}q8 ${mood === 'yawn' ? 6 : -10} 16 0" stroke="${L}" stroke-width="3.500" fill="none" stroke-linecap="round"/>`
      : `<ellipse cx="${x}" cy="${ey}" rx="5" ry="${mood === 'stuck' ? 7 : 6}" fill="${L}"/><circle cx="${x + 2}" cy="${ey - 2.500}" r="1.800" fill="#fff"/>`;
  }
  if (age >= 27) s += `<g fill="none" stroke="#5a2f2a" stroke-width="3"><rect x="${cx - 34}" y="${ey - 9}" width="29" height="21" rx="8"/><rect x="${cx + 5}" y="${ey - 9}" width="29" height="21" rx="8"/><path d="M${cx - 5} ${ey}h10"/></g>`;
  const my = ey + 24;
  s += { idle: `<path d="M${cx - 9} ${my}q9 7 18 0" stroke="${L}" stroke-width="3" fill="none" stroke-linecap="round"/>`, think: `<circle cx="${cx + 3}" cy="${my + 2}" r="4" fill="${L}"/>`,
    glad: `<path d="M${cx - 15} ${my - 4}h30q-1 18-15 18t-15-18Z" fill="#8f2230" stroke="${L}" stroke-width="2.500"/><path d="M${cx - 12} ${my - 3}h24v4h-24Z" fill="#fff"/>`,
    stuck: `<path d="M${cx - 10} ${my + 3}q5-6 10 0t10 0" stroke="${L}" stroke-width="3" fill="none" stroke-linecap="round"/>`, smug: `<path d="M${cx - 10} ${my}q11 6 19-4" stroke="${L}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    yawn: `<ellipse cx="${cx}" cy="${my + 5}" rx="11" ry="14" fill="#8f2230" stroke="${L}" stroke-width="2.500"/>` }[mood] ?? '';
  s += '</g>';
  if (small) s += kidOf(L, small, mood);
  return `<svg viewBox="0 0 380 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${s}</svg>`;
}
export const topOf = (age) => ({ 19: '#d9b98a', 20: '#4fb0a5', 22: '#c9566b', 24: '#2f4a78', 27: '#7b8f4a', 29: '#5a78c8', 31: '#e0a03a', 32: '#8a6a9a', 35: '#c98d7a', 36: '#3f7f8f' })[age];
/** となりの子（ミラーの左）。4さいの日は、ぞうの帽子 */
function kidOf(L, age, mood) {
  const x = 56; const y = 98; const skin = '#f2c49a'; const asleep = mood === 'glad' || mood === 'sleep';
  const says = mood === 'kid';
  return `<path d="M12 172V92q0-22 22-22h44q22 0 22 22v80Z" fill="#c9414b"/><path d="M28 172Q28 134 ${x} 130T84 172Z" fill="${age === 4 ? '#ffcf3f' : '#ff7f9f'}" stroke="${L}" stroke-width="3"/><g transform="rotate(${asleep ? 14 : says ? -5 : 0} ${x} 130)">`
    + `<circle cx="${x - 29}" cy="${y + 5}" r="6.500" fill="${skin}" stroke="${L}" stroke-width="2.500"/><circle cx="${x + 29}" cy="${y + 5}" r="6.500" fill="${skin}" stroke="${L}" stroke-width="2.500"/><circle cx="${x}" cy="${y}" r="30" fill="${skin}" stroke="${L}" stroke-width="3"/>`
    + `<path d="M${x - 30} ${y - 3}Q${x - 28} ${y - 37} ${x} ${y - 37}T${x + 30} ${y - 3}Q${x + 14} ${y - 20} ${x} ${y - 15}T${x - 30} ${y - 3}Z" fill="#6b4226"/>`
    + (age === 4 ? `<path d="M${x - 32} ${y - 12}Q${x - 30} ${y - 45} ${x} ${y - 45}T${x + 32} ${y - 12}Z" fill="#8fa3b8" stroke="${L}" stroke-width="3"/><ellipse cx="${x - 27}" cy="${y - 28}" rx="11" ry="9" fill="#a9bccf" stroke="${L}" stroke-width="2.500"/><ellipse cx="${x + 27}" cy="${y - 28}" rx="11" ry="9" fill="#a9bccf" stroke="${L}" stroke-width="2.500"/><path d="M${x} ${y - 24}q2 14 10 10" stroke="#a9bccf" stroke-width="6" fill="none" stroke-linecap="round"/>` : `<path d="M${x} ${y - 36}q-4-10 2-14M${x} ${y - 36}q8-6 12-2" stroke="#6b4226" stroke-width="4" fill="none" stroke-linecap="round"/>`)
    + (asleep ? `<path d="M${x - 17} ${y + 4}q6 6 12 0M${x + 5} ${y + 4}q6 6 12 0" stroke="${L}" stroke-width="3" fill="none" stroke-linecap="round"/>` : `<circle cx="${x - 11}" cy="${y + 4}" r="3.600" fill="${L}"/><circle cx="${x + 11}" cy="${y + 4}" r="3.600" fill="${L}"/>`)
    + `<ellipse cx="${x - 18}" cy="${y + 13}" rx="5" ry="3" fill="#ff8f86" opacity=".65"/><ellipse cx="${x + 18}" cy="${y + 13}" rx="5" ry="3" fill="#ff8f86" opacity=".65"/>`
    + (says ? `<path d="M${x - 9} ${y + 13}h18q-1 12-9 12t-9-12Z" fill="#8f2230" stroke="${L}" stroke-width="2.500"/>` : `<path d="M${x - 5} ${y + 16}q5 4 10 0" stroke="${L}" stroke-width="2.800" fill="none" stroke-linecap="round"/>`) + '</g>';
}
