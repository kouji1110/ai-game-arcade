/* すごろくの絵。こま（家にあるもの）、サイコロ、貼るカードの印。どれも SVG の文字列で返す */
export const HUE = { imo: '#e86a00', ani: '#1c5fd0', jii: '#8a4b1c', haha: '#d22457', bucho: '#1f7a45', ana: '#4b4f58' };
const INK = '#20310f';
const svg = (inner, box = '0 0 100 100', cls = '') => `<svg viewBox="${box}" class="${cls}" aria-hidden="true">${inner}</svg>`;

/** 妹はみかん、兄はミニカー、じいちゃんは将棋の歩、母はボタン、部長は本人、あなたは10円玉 */
const BODY = {
  imo: `<ellipse cx="50" cy="58" rx="40" ry="35" fill="#ff9418" stroke="${INK}" stroke-width="5"/><path d="M17 66C24 82 40 89 55 88" fill="none" stroke="#d96200" stroke-width="5" stroke-linecap="round"/><path d="M50 27C54 10 72 6 84 13C80 27 64 33 50 27Z" fill="#3f9c35" stroke="${INK}" stroke-width="4.500" stroke-linejoin="round"/><path d="M50 27C60 23 68 19 76 16" stroke="${INK}" stroke-width="2.500" fill="none"/><g fill="#d96200"><circle cx="32" cy="52" r="2.200"/><circle cx="68" cy="66" r="2.200"/><circle cx="60" cy="48" r="2.200"/><circle cx="44" cy="70" r="2.200"/><circle cx="28" cy="62" r="2"/></g><path d="M28 44C32 38 38 35 44 34" stroke="#ffd9a0" stroke-width="5" stroke-linecap="round" fill="none"/>`,
  ani: `<path d="M8 68V54C8 48 14 46 24 44L36 27C38 24 41 23 45 23H66C71 23 74 25 76 29L83 44C90 45 94 49 94 56V68C94 71 92 73 89 73H13C10 73 8 71 8 68Z" fill="#2f7bf0" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M34 45L42 32H53V45Z M59 45V32H67L73 45Z" fill="#dff0ff" stroke="${INK}" stroke-width="3.500" stroke-linejoin="round"/><path d="M9 58H20" stroke="#ffe500" stroke-width="7"/><g fill="#fff" stroke="${INK}" stroke-width="8"><circle cx="28" cy="74" r="9"/><circle cx="74" cy="74" r="9"/></g>`,
  jii: `<path d="M50 8L76 20L90 88C62 94 38 94 10 88L24 20Z" fill="#eec07c" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M20 84C40 88 62 88 82 84" stroke="#c98e45" stroke-width="4" fill="none"/><g fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M50 24V46M51 34H64M34 32V46M26 47H75M50 48V62C50 66 46 67 42 65M34 55L27 64M64 54L74 61M66 64C58 74 44 79 32 80"/></g>`,
  haha: `<circle cx="50" cy="52" r="40" fill="#ee4777" stroke="${INK}" stroke-width="5"/><circle cx="50" cy="52" r="28" fill="none" stroke="#b81d4a" stroke-width="5"/><g fill="#fff" stroke="${INK}" stroke-width="3.500"><circle cx="41" cy="43" r="5.500"/><circle cx="59" cy="43" r="5.500"/><circle cx="41" cy="61" r="5.500"/><circle cx="59" cy="61" r="5.500"/></g><path d="M41 43L59 61M59 43L41 61" stroke="#fff" stroke-width="4.500" stroke-linecap="round"/>`,
  bucho: `<path d="M16 70L8 78M24 74L20 88H33L36 76M62 76L66 88H79L74 72" fill="#9dbb58" stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/><path d="M74 58C80 56 78 44 86 40C94 37 99 44 97 52C95 63 88 71 76 71Z" fill="#9dbb58" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M12 70C10 40 26 22 46 22C66 22 80 42 79 70C58 78 32 78 12 70Z" fill="#54803a" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M34 26L30 44L44 54L60 46L58 26M30 44L14 54M44 54V74M60 46L77 54" fill="none" stroke="#2f5220" stroke-width="4" stroke-linejoin="round"/><path d="M86 47H93" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`,
  ana: `<circle cx="50" cy="52" r="40" fill="#c5793f" stroke="${INK}" stroke-width="5"/><circle cx="50" cy="52" r="32" fill="none" stroke="#8d4f22" stroke-width="3"/><g fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"><path d="M36 40V65"/><ellipse cx="60" cy="52.500" rx="9" ry="13"/></g>`,
};
export const piece = (who) => svg(BODY[who], '0 0 100 100', 'piece');
export const pieceSvg = (who) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="400" height="400">${BODY[who]}</svg>`;

const PIPS = { 1: [[50, 50]], 2: [[29, 29], [71, 71]], 3: [[26, 26], [50, 50], [74, 74]], 4: [[29, 29], [71, 29], [29, 71], [71, 71]], 5: [[27, 27], [73, 27], [50, 50], [27, 73], [73, 73]], 6: [[30, 24], [70, 24], [30, 50], [70, 50], [30, 76], [70, 76]] };
/** 1の目は、みかんの色 */
export const die = (n) => svg(`<rect x="4" y="4" width="92" height="92" rx="21" fill="#fff" stroke="${INK}" stroke-width="6"/>${PIPS[n].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${n === 1 ? 19 : 10}" fill="${n === 1 ? '#f27a08' : INK}"/>`).join('')}`, '0 0 100 100', 'die');

/** 貼るカード: 地の色と、印。押す前に、色と向きで分かるように */
export const CARD = { f: '#7fd3f2', b: '#ff9db0', z: '#d9c4ff', s: '#2b2f38', x: '#ffd24a', w: '#ff9d57', m: '#ffffff', q: '#a9dc6b' };
export function sign(c) {
  const k = c[0];
  const dark = k === 's' ? '#fff' : INK;
  const line = `fill="none" stroke="${dark}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"`;
  if (k === 'f' || k === 'b') return `<b>${c[1]}</b><span>${k === 'f' ? '進む' : 'もどる'}</span>`;
  if (k === 'z') return `${svg(`<path d="M18 40H70V58C70 76 60 84 44 84S18 76 18 58Z" ${line}/><path d="M70 46H76C92 46 92 68 72 68" ${line}/><path d="M34 26C28 18 40 14 34 6M54 26C48 18 60 14 54 6" ${line} stroke-width="7"/>`)}<span>1回休み</span>`;
  if (k === 's') return `${svg(`<path d="M82 78V46C82 26 64 18 48 18H20M38 2L18 18L38 36" ${line}/>`)}<span>ふりだし</span>`;
  // 1枚の角が、めくれる
  if (k === 'm') return `${svg(`<path d="M20 12H80V52L56 86H20Z" ${line}/><path d="M80 52H56V86" fill="#ffd24a" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/><path d="M36 32H62" ${line} stroke-width="7"/>`)}<span>ぜんぶ<br>めくる</span>`;
  // ふんだ人からはね返って、貼った人へ
  if (k === 'q') return `${svg(`<circle cx="24" cy="26" r="15" fill="#fff" stroke="${INK}" stroke-width="8"/><path d="M86 20V44C86 70 60 74 30 74M46 56L28 74L46 92" ${line}/>`)}<span>貼った人<br>4もどる</span>`;
  // 四方から、まん中のおわんへ
  if (k === 'w') return `${svg(`<path d="M28 50H72C72 68 62 76 50 76S28 68 28 50Z" fill="#fff" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/><path d="M50 6V34M40 25L50 35L60 25M2 58H18M10 49L19 58L10 67M98 58H82M90 49L81 58L90 67" ${line} stroke-width="7"/>`)}<span>みんな<br>ここへ</span>`;
  return `${svg(`<path d="M14 34H78M60 14L80 34L60 54M86 70H22M40 52L20 70L40 90" ${line}/>`)}<span>先頭と<br>かわる</span>`;
}

/** マスを、ジグザグの道に並べる。いちばん大きく入る列の数をさがす */
export function layout(width, height, cells) {
  let best = null;
  for (let cols = 3; cols <= 9; cols++) {
    const rows = Math.ceil(cells / cols);
    const s = Math.min((width - 12) / cols, (height - 12) / rows, 128);
    const free = cols * rows - cells;
    // 同じ大きさなら、さいごの列があまらないほう
    if (!best || s > best.s + 0.01 || (s > best.s - 0.01 && free <= best.free)) best = { cols, rows, s, free };
  }
  const { cols, rows, s } = best;
  const at = [];
  for (let k = 0; k < cells; k++) {
    const r = Math.floor(k / cols);
    const c = r % 2 ? cols - 1 - (k % cols) : k % cols;
    // 手で書いたように、少しだけ曲がっている
    at.push({ x: 6 + (c + 0.5) * s, y: 6 + (r + 0.5) * s + Math.sin(k * 1.9 + r) * s * 0.055 });
  }
  return { s, at, W: cols * s + 12, H: rows * s + 12 };
}
