/*
 * 相手の顔。mood: calm 考え中・glad 勝った・sad 負けた・doubt うたがう。lid は、まぶたの重さ（0 ぱっちり・1 半分・2 ほそい目）。
 * 240×240。首から下は、カードと台にかくれる。
 */
const INK = '#2a1a1f';
const c = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const e = (x, y, a, b, f) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}"/>`;
const p = (d, f) => `<path d="${d}" fill="${f}"/>`;
const l = (d, w = 6, s = INK) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

export const LOOKS = {
  koharu: {
    skin: '#ffcfa3',
    eye: [38, 21, 128],
    back: () => c(48, 62, 30, '#4a2a2f') + c(192, 62, 30, '#4a2a2f') + c(66, 78, 9, '#e8402a') + c(174, 78, 9, '#e8402a') + e(120, 116, 88, 84, '#4a2a2f') + p('M52 240q4-46 68-46t68 46Z', '#f2b91d'),
    front: () => p('M38 120C34 14 206 14 202 120 186 86 160 78 120 78 80 78 54 86 38 120Z', '#4a2a2f') + e(66, 156, 15, 10, '#ff9b86') + e(174, 156, 15, 10, '#ff9b86'),
    head: e(120, 128, 78, 74, '#ffcfa3'),
    mouth: 166,
  },
  riku: {
    skin: '#f3bd8c',
    eye: [34, 15, 124],
    back: () => p('M44 240q2-44 76-44t76 44Z', '#3b55b8') + e(42, 128, 15, 26, '#e8402a') + e(198, 128, 15, 26, '#e8402a'),
    front: () => p('M46 112C36 26 204 26 194 112 186 98 178 104 172 90 160 104 150 98 144 88 130 104 116 100 110 88 98 104 86 100 78 90 70 104 56 98 46 112Z', '#241c33') + l('M42 104C40 10 200 10 198 104', 9, '#e8402a'),
    head: p('M50 100h140v44c0 46-36 66-70 66s-70-20-70-66Z', '#f3bd8c'),
    mouth: 172,
  },
  oji: {
    skin: '#f0a67e',
    eye: [36, 14, 112],
    back: () => p('M28 240q4-50 92-50t92 50Z', '#2f7d4f') + c(40, 124, 16, '#f0a67e') + c(200, 124, 16, '#f0a67e'),
    front: () => p('M46 100C44 60 62 52 70 62 64 78 60 92 56 112Z', INK) + p('M194 100C196 60 178 52 170 62 176 78 180 92 184 112Z', INK) + l('M112 40q-6-14 4-20M126 40q8-12 0-22', 4) + e(120, 138, 21, 17, '#e06a4c') + p('M76 166q22-24 44-8 22-16 44 8-24 8-44-2-20 10-44 2Z', INK),
    head: e(120, 124, 78, 88, '#f0a67e'),
    mouth: 180,
  },
  bucho: {
    skin: '#8fc27a',
    eye: [40, 19, 106],
    back: () => e(120, 214, 116, 90, '#4c6b3a') + p('M10 214q30-80 110-86 80 6 110 86', '#5f8549') + l('M60 146l-22 66M180 146l22 66', 5, '#3f5a30') + p('M64 240q4-54 56-54t56 54Z', '#2f3550') + p('M100 188h40l-20 40Z', '#fffdf4') + p('M114 196h12l6 44h-24Z', '#e8402a'),
    front: () => l('M112 146v3M128 146v3', 5, '#4c6b3a'),
    head: p('M48 104C48 50 82 36 120 36s72 14 72 68c0 58-34 90-72 90s-72-32-72-90Z', '#8fc27a'),
    mouth: 164,
  },
  shinjin: {
    skin: '#ffd6b5',
    eye: [34, 22, 122],
    back: () => p('M54 240q2-46 66-46t66 46Z', '#7a4fb5') + p('M102 194h36l-18 34Z', '#fffdf4'),
    front: () => p('M50 104l-10-34 26 8 2-34 28 24 22-34 20 32 32-20-2 32 26-4-14 32C168 82 84 82 50 104Z', '#b5562a') + `<g fill="none" stroke="${INK}" stroke-width="6"><circle cx="86" cy="122" r="29"/><circle cx="154" cy="122" r="29"/><path d="M115 118q5-4 10 0"/></g>`,
    head: p('M52 96h136v42c0 44-32 68-68 68s-68-24-68-68Z', '#ffd6b5'),
    mouth: 174,
  },
  haitatsu: {
    skin: '#f6c79b',
    eye: [35, 18, 128],
    back: () => p('M36 240q4-48 84-48t84 48Z', '#2c6e58') + p('M98 194h44l-22 30Z', '#fffdf4') + l('M64 200l60 40', 12, '#7a4a2a') + c(44, 132, 14, '#f6c79b') + c(196, 132, 14, '#f6c79b'),
    front: () => p('M46 100C40 40 72 26 120 26s80 14 74 74c-40-12-108-12-148 0Z', '#2c6e58') + p('M50 100c40-14 100-14 140 0l18 14c-52-14-124-14-176 0Z', '#1b4638') + c(120, 62, 19, '#fffdf4') + l('M110 54h20M110 62h20M120 62v11', 5, '#e8402a') + p('M108 150q12 12 24 0l-4 8h-16Z', '#e39a72'),
    head: p('M48 92h144v46c0 48-34 72-72 72s-72-24-72-72Z', '#f6c79b'),
    mouth: 176,
  },
  baa: {
    skin: '#ffd9bd',
    eye: [36, 13, 130],
    back: () => c(120, 36, 32, '#e9e6ef') + e(120, 118, 90, 82, '#e9e6ef') + p('M36 240q4-48 84-48t84 48Z', '#8d5aa8') + l('M88 196l32 30 32-30', 9, '#e6d3f0'),
    front: () => p('M40 124C34 22 206 22 200 124 182 82 146 90 120 74 94 90 58 82 42 122Z', '#e9e6ef') + l('M66 170q-8-6-6-14M174 170q8-6 6-14', 3.5, '#d89a7a') + l('M98 40q22 12 44 0', 4, '#c9c4d6') + e(120, 152, 7, 5, '#eeb08c'),
    head: e(120, 134, 76, 74, '#ffd9bd'),
    mouth: 176,
  },
};
function eyes([dx, r, y], mood, lid, skin) {
  if (mood === 'glad') return [-1, 1].map((k) => l(`M${120 + k * dx - 15} ${y + 5}q15-20 30 0`, 7)).join('');
  let o = '';
  const look = mood === 'doubt' ? 0.34 : 0;
  for (const k of [-1, 1]) {
    const x = 120 + k * dx;
    o += c(x, y, r, '#fffdf6') + c(x + r * look, y + r * 0.12, r * 0.62, INK) + c(x + r * (look + 0.2), y - r * 0.14, r * 0.2, '#fffdf6');
    const cut = mood === 'doubt' ? Math.max(1, lid) : lid;
    if (cut) {
      const h = cut > 1 ? y + r * 0.02 : y - r * 0.34;
      o += p(`M${x - r - 3} ${h}V${y - r - 4}h${r * 2 + 6}V${h}Z`, skin) + l(`M${x - r - 2} ${h}h${r * 2 + 4}`, 5.5);
      if (cut > 1) o += p(`M${x - r - 3} ${y + r * 0.6}V${y + r + 4}h${r * 2 + 6}V${y + r * 0.6}Z`, skin) + l(`M${x - r + 2} ${y + r * 0.6}h${r * 2 - 4}`, 3.5);
    } else o += l(`M${x - r + 2} ${y - r - (mood === 'sad' ? 6 + k * 0 : 9)}q${r - 2} ${mood === 'sad' ? 2 : -9} ${r * 2 - 4} 0`, 5);
  }
  return o;
}
function mouth(y, mood) {
  if (mood === 'glad') return p(`M92 ${y - 6}h56q-3 32-28 32t-28-32Z`, '#8c1f2b') + p(`M97 ${y - 6}h46l-2 9h-42Z`, '#fffdf6');
  if (mood === 'sad') return l(`M102 ${y + 8}q18-18 36 0`, 6);
  if (mood === 'doubt') return l(`M100 ${y + 4}q12-9 20-2t20-4`, 6);
  return l(`M106 ${y}q14 9 28 0`, 6);
}
/** 顔1つ。名前は読み上げの側で言う */
export function face(id, mood = 'calm', lid = 0) {
  const k = LOOKS[id];
  return `<svg viewBox="0 0 240 240" aria-hidden="true">${k.back()}${k.head}${eyes(k.eye, mood, lid, k.skin)}${mouth(k.mouth, mood)}${k.front()}</svg>`;
}
/** カードの絵: 0 みかん・1 もち・2 まつ。24×24 */
export const SUITS = [
  '<path d="M12 5.2c6.6 0 10 3.7 10 8.300s-4 8.3-10 8.3-10-3.7-10-8.3 3.4-8.3 10-8.300Z" fill="#ee7d12"/><path d="M12 7c.4-3 2.7-4.8 6-4.700C17.6 5.4 15.4 7.1 12 7Z" fill="#2f7d4f"/>',
  '<g fill="#fff" stroke="#3f6fae" stroke-width="2"><ellipse cx="12" cy="16.2" rx="9.8" ry="5.3"/><ellipse cx="12" cy="8.6" rx="6.6" ry="4.6"/></g>',
  '<path d="M12 1.8 18.2 9h-3l4.3 5h-3.300l4.3 5H3.500l4.3-5H4.500l4.3-5h-3Z" fill="#1f7a53"/><path d="M10.4 19h3.200v3.500h-3.200Z" fill="#7b4a2a"/>',
];
export const SUIT_NAMES = ['みかん', 'もち', 'まつ'];
