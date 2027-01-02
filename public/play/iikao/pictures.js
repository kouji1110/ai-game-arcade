/* 両方に約束したものを、両方とも守ったようす。320×200 の絵。番号は topics.js の順 */
import { face } from './face.js';

const INK = '#2a2230';
const S = `stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"`;
const shape = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${S} ${more}/>`;
const line = (d, w = 4, c = INK) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const box = (x, y, w, h, fill, r = 4) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${S}/>`;
const plain = (x, y, w, h, fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;
const dot = (x, y, r, fill, edge = true) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${edge ? S : ''}/>`;
const word = (t, x, y, size, fill = INK, more = '') => `<text x="${x}" y="${y}" font-size="${size}" font-weight="800" font-family="sans-serif" text-anchor="middle" fill="${fill}" ${more}>${t}</text>`;
const kid = (i, x, y, s, mood = 'like', more = '') => face(i, mood, '').replace('<svg ', `<svg x="${x}" y="${y}" width="${s}" height="${s}" ${more} `);
const note = (x, y, s = 1, c = INK) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="0" rx="7" ry="5" fill="${c}" transform="rotate(-20)"/>${line('M6 -2V-26l12 5', 4, c)}</g>`;
const steam = (x, y) => line(`M${x} ${y}q-8-9 0-18t0-18`, 4, '#fff');
/** 校長先生。(0,0) が顔のまん中 */
const head = (mouth, extra = '') => `${shape('M-62 112c0-46 22-60 62-60s62 14 62 60Z', '#4a4356')}${shape('M-14 52l14 22 14-22Z', '#fff')}${shape('M-4 72h8l5 30-9 10-9-10Z', '#e4432f')}${dot(0, 0, 44, '#f3c9a5')}${shape('M-44 2c-10-4-12-22 0-26 2 8 4 12 8 14Z', '#fff')}${shape('M44 2c10-4 12-22 0-26-2 8-4 12-8 14Z', '#fff')}${mouth}${extra}`;
const shutEyes = line('M-24-6q8-9 16 0M8-6q8-9 16 0');

const DRAW = [
  // メロンパンに焼きそば
  () => plain(0, 0, 320, 200, '#ff9e5e') + `<ellipse cx="160" cy="176" rx="126" ry="16" fill="#fff" ${S}/>` + shape('M58 140h204q-4 34-40 34H98q-36 0-40-34Z', '#f0b64a')
    + [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => line(`M${54 + i * 24} ${122 + (i % 3) * 5}q12-26 24 0t${i % 2 ? 6 : -4} ${26 + (i % 4) * 6}`, 9, i % 2 ? '#a9622a' : '#c97c35')).join('')
    + [[84, 128], [132, 120], [186, 124], [232, 130]].map(([x, y]) => line(`M${x} ${y}l14 8`, 7, '#e4432f')).join('') + [[108, 138], [160, 134], [212, 142]].map(([x, y]) => line(`M${x} ${y}l10-5`, 6, '#4f9a4c')).join('')
    + shape('M52 116C52 54 100 24 160 24s108 30 108 92q-108 22-216 0Z', '#f6d77c') + line('M96 44q-6 40 4 80M140 28q-8 48-2 100M184 28q8 48 2 100M226 44q6 40-6 80M64 78q96-22 192 0M84 50q76-18 152 0', 4, '#cf9a3a'),
  // 校歌を1分で
  () => plain(0, 0, 320, 200, '#b9402f') + `<g transform="translate(118 84)">${head('<ellipse cx="0" cy="20" rx="20" ry="18" fill="#9c3b34" ' + S + '/>', line('M-26-12l14 6M26-12l-14 6') + line('M-58-34l-16-12M-64-8h-20M-30-58l-6-18', 5, '#ffd95a'))}</g>`
    + box(64, 168, 108, 40, '#c98b52') + [[186, 62], [206, 92], [196, 128], [226, 48], [232, 112]].map(([x, y], i) => note(x, y, 0.9 + (i % 2) * 0.3, '#ffd95a')).join('')
    + dot(276, 96, 32, '#fff') + box(268, 50, 16, 12, '#fff') + line('M276 92V72', 5) + word('1分', 276, 115, 18),
  // 席はそのまま、名前だけ
  () => plain(0, 0, 320, 200, '#7cc5a1') + plain(0, 150, 320, 50, '#d9a96d')
    + [[6, 14], [13, 114], [21, 214]].map(([i, x], n) => kid(i, x, 44, 92, n === 1 ? 'none' : 'like') + box(x - 2, 128, 96, 18, '#f0c98d') + line(`M${x + 8} 148v42M${x + 84} 148v42`) + box(x + 14, 148, 64, 28, '#fff') + word(['ソウタ', 'ハル', 'ミオ'][n], x + 46, 168, 17)).join('')
    + line('M70 30q40-26 84 0M174 30q40-26 84 0', 5) + line('M146 18l10 12-15 3M82 18L70 30l15 3M250 18l10 12-15 3M186 18l-12 12 15 3', 5),
  // ロボットが起こしに来る
  () => plain(0, 0, 320, 200, '#41538c') + box(146, 16, 158, 122, '#ffc77a') + dot(286, 34, 12, '#e4432f', false)
    + box(178, 48, 90, 66, '#dfe6ea', 14) + dot(206, 78, 12, '#ffd23f') + dot(240, 78, 12, '#ffd23f') + dot(206, 78, 3, INK, false) + dot(240, 78, 3, INK, false) + line('M208 100h30M223 48V32') + dot(223, 28, 6, '#e4432f') + box(190, 114, 66, 22, '#c3ced5', 2) + line('M164 138V52', 7, '#9a6a3c') + shape('M148 52h32l-6-24h-20Z', '#ffd95a')
    + line('M146 138h158', 10) + kid(9, 14, 78, 90, 'liar') + shape('M0 146q80-22 176 6v54H0Z', '#e7745d') + line('M20 172q60-14 130 6', 4, '#fff'),
  // ねこのチャイム
  () => plain(0, 0, 320, 200, '#f6c64c') + box(70, 112, 180, 74, '#fffaf0', 8) + [0, 1, 2, 3, 4].map((i) => line(`M96 ${128 + i * 11}h128`, 4, '#b9a88a')).join('')
    + shape('M226 84c40-6 46-40 28-50-8-4-14 6-6 12 6 6-6 24-28 20Z', '#fff') + shape('M84 114c-8-48 30-62 76-62s86 16 80 62Z', '#fff') + shape('M186 54c24-4 48 4 54 30 4 20-6 30-20 30h-30Z', '#e8954a')
    + shape('M66 70l4-34 22 16h22l22-16 4 34c2 30-16 42-37 42s-39-12-37-42Z', '#fff') + shape('M114 52l22-16 4 34-14-4Z', '#e8954a') + line('M84 78q7 7 14 0M110 78q7 7 14 0M104 88l-5 5M104 88l5 5M74 92l-18 2M134 92l18 2')
    + dot(104, 116, 9, '#e4432f') + word('zzz', 176, 34, 26),
  // 口パクのカラオケ
  () => plain(0, 0, 320, 200, '#5b3f78') + box(10, 14, 300, 66, '#8a5a34') + [...Array(17)].map((_, i) => box(18 + i * 17, 24 + (i * 5) % 14, 13, 56 - (i * 5) % 14, ['#e4432f', '#ffd95a', '#7cc5a1', '#fff', '#7fb2e5'][(i * 3) % 5], 1)).join('')
    + plain(0, 84, 320, 116, '#7a5a9a') + kid(3, 96, 82, 126) .replace('M39 61q11 15 22 0Z', 'M40 60q10 22 20 0Z') + line('M208 186l-32-22', 9) + dot(172, 160, 11, '#cfd4da')
    + shape('M228 104h74q8 0 8 8v34q0 8-8 8h-52l-22 14 4-22Z', '#fff') + word('・・・', 272, 138, 26) + box(14, 104, 70, 74, '#fff') + word('し ず', 49, 138, 20) + word('か に', 49, 164, 20),
  // 2日間、中止
  () => plain(0, 0, 320, 200, '#6fc0ec') + dot(284, 34, 20, '#ffd23f') + plain(0, 128, 320, 72, '#d9a067') + [150, 172, 194].map((y) => line(`M0 ${y}q160-22 320 0`, 4, '#fff')).join('')
    + [[40, 1], [170, 2]].map(([x, n]) => box(x, 40, 110, 118, '#fff', 8) + plain(x + 2, 42, 106, 24, '#e4432f') + word('体育祭', x + 55, 60, 16, '#fff') + word(`${n}日め`, x + 55, 92, 18) + line(`M${x + 34} 104l42 42M${x + 76} 104l-42 42`, 9, '#e4432f')).join(''),
  // 見るだけのカレー
  () => plain(0, 0, 320, 200, '#3c8077') + box(114, 158, 186, 44, '#b9402f') + `<ellipse cx="208" cy="146" rx="70" ry="13" fill="#fff" ${S}/>` + shape('M146 142q10-40 58-38v40Z', '#fffaf0') + shape('M196 144q-2-42 24-36 42 2 48 34-34 10-72 2Z', '#a85c1f') + dot(226, 124, 6, '#e8833a', false) + dot(246, 134, 6, '#f6d77c', false) + dot(212, 134, 5, '#e8833a', false)
    + `<path d="M126 158V54q0-16 16-16h132q16 0 16 16v104Z" fill="#dff4ff" fill-opacity=".35" ${S}/>` + line('M146 62l20-12M146 84l44-28', 5, '#fff') + box(168, 166, 80, 24, '#ffd95a') + word('年に1回', 208, 184, 16) + kid(5, 4, 84, 116, 'liar'),
  // こわくないおばけ屋敷
  () => plain(0, 0, 320, 200, '#3b2f57') + shape('M0 0h320v34q-20 18-40 0-20 18-40 0-20 18-40 0-20 18-40 0-20 18-40 0-20 18-40 0-20 18-40 0-20 18-40 0Z', '#e4432f')
    + shape('M186 176q-12-10-22 0-10 10-22 0-10-10-22 0c-12-72-4-122 46-122s58 50 48 122q-14-10-28 0Z', '#fff') + line('M146 92q7-8 14 0M180 92q7-8 14 0') + shape('M158 106q12 14 24 0Z', '#9c3b34') + dot(140, 106, 7, '#f6a5a0', false) + dot(200, 106, 7, '#f6a5a0', false)
    + line('M128 126q-24 4-36 16', 16, INK) + line('M128 126q-24 4-36 16', 9, '#fff') + box(66, 126, 34, 30, '#7cc5a1', 6) + steam(76, 122) + steam(90, 122) + kid(11, 224, 92, 100) + box(6, 156, 104, 34, '#ffd95a') + word('お茶 どうぞ', 58, 179, 17),
  // 0を2倍
  () => plain(0, 0, 320, 200, '#7fb2e5') + `<g transform="rotate(-5 160 100)">${box(54, 16, 212, 168, '#fff')}${line('M74 44h80', 5, '#b9c4cf')}${word('宿題', 218, 50, 18)}${word('0 × 2 = 0', 156, 104, 42)}${line('M74 136h80M74 156h80', 4, '#d5dde4')}</g>` + `<g transform="translate(54 24) scale(.82)">${line('M222 148c-18-20 20-36 24-10 4 24-44 30-46-4-2-36 62-40 66 2 2 42-76 46-82 2', 7, '#e4432f')}</g>`,
  // 流れる温泉
  () => plain(0, 0, 320, 200, '#f3a25e') + shape('M-10 82q82-34 170-8t170-12v148H-10Z', '#62b6c4') + line('M10 120q34-14 66 0t66 0M170 176q34-14 66 0t66 0M196 112q30-10 58 0', 4, '#fff')
    + [[7, 14, 90], [17, 112, 72], [2, 212, 88]].map(([i, x, y], n) => kid(i, x, y, 84, n === 1 ? 'liar' : 'like') + shape(`M${x + 20} ${y + 16}q22-18 46 0l-4 10H${x + 24}Z`, '#fff') + `<path d="M${x - 4} ${y + 66}q24-10 46 0t48 0v22H${x - 4}Z" fill="#62b6c4"/>` + line(`M${x - 2} ${y + 66}q24-10 46 0t46 0`, 4, '#fff')).join('') + [40, 146, 246, 292].map((x, i) => steam(x, 50 + (i % 2) * 12)).join(''),
  // 全員、同じ向き
  () => plain(0, 0, 320, 200, '#fbe6b8') + [[20], [128], [236]].map(([x]) => box(x, 12, 66, 52, '#9ad3ef')).join('') + plain(0, 140, 320, 60, '#c98b52') + shape('M84 158h104v-12l40 24-40 24v-12H84Z', '#fff')
    + [[1, -24], [8, 52], [12, 128], [20, 204]].map(([i, x], n) => `<g transform="rotate(9 ${x + 44} 110)">${kid(i, x, 50 + (n % 2) * 8, 90)}</g>` + line(`M${x + 34} ${140 + (n % 2) * 6}l-20 12M${x + 54} ${140 + (n % 2) * 6}l16 8-4 14`, 8) + line(`M${x - 2} ${84 + (n % 2) * 8}h-14`, 4)).join(''),
  // ハミングのラップ
  () => plain(0, 0, 320, 200, '#2d2440') + [34, 286].map((x) => box(x - 30, 74, 60, 130, '#4a4356') + dot(x, 108, 18, '#857b95') + dot(x, 164, 24, '#857b95')).join('')
    + `<g transform="translate(160 86)">${head(line('M-14 20h28', 5), shutEyes + shape('M-46-12q4-44 46-44t46 44Z', '#ffc91f') + shape('M38-22h40q6 10-4 12H36Z', '#ffc91f') + line('M-24 56q24 50 48 0', 8, '#ffd23f'))}${line('M70 92L30 44', 9)}${dot(26, 38, 11, '#cfd4da')}</g>` + word('ん〜', 84, 50, 30, '#ffd95a') + word('んっ', 250, 52, 26, '#ffd95a'),
  // メガネさま
  () => plain(0, 0, 320, 200, '#f6c64c') + [...Array(12)].map((_, i) => `<path d="M160 74L${160 + Math.cos(i * 0.5236) * 300} ${74 + Math.sin(i * 0.5236) * 300}L${160 + Math.cos(i * 0.5236 + 0.26) * 300} ${74 + Math.sin(i * 0.5236 + 0.26) * 300}Z" fill="#ffe08a"/>`).join('')
    + shape('M100 200c0-46 20-62 60-62s60 16 60 62Z', '#5d8a66') + dot(160, 92, 46, '#f3c9a5') + shape('M114 84c0-40 24-46 46-46s46 6 46 46c-20-20-66-22-92 0Z', INK) + dot(134, 94, 25, '#dff4ff') + dot(188, 94, 25, '#dff4ff') + line('M158 92q3-4 6 0', 5) + dot(134, 96, 4, INK, false) + dot(188, 96, 4, INK, false) + line('M150 126h22')
    + `<ellipse cx="160" cy="24" rx="34" ry="8" fill="none" stroke="#fff" stroke-width="7"/>` + [[44, 4], [276, 15]].map(([x]) => shape(`M${x - 40} 204q-4-40 40-40t40 40Z`, '#34477a') + dot(x, 162, 22, '#2a2230')).join(''),
  // 3時間が5分
  () => plain(0, 0, 320, 200, '#e7745d') + dot(216, 92, 72, '#fff') + [...Array(12)].map((_, i) => line(`M${216 + Math.cos(i * 0.5236) * 58} ${92 + Math.sin(i * 0.5236) * 58}L${216 + Math.cos(i * 0.5236) * 64} ${92 + Math.sin(i * 0.5236) * 64}`)).join('')
    + [0, 1, 2, 3, 4].map((i) => `<path d="M216 92L${216 + Math.cos(-1.5 + i * 0.32) * 50} ${92 + Math.sin(-1.5 + i * 0.32) * 50}" stroke="${INK}" stroke-opacity="${0.15 + i * 0.2}" stroke-width="6" stroke-linecap="round"/>`).join('') + line('M216 92l32 18', 8) + line('M130 40q24-34 66-34M284 148q-20 30-58 30', 5, '#fff')
    + kid(16, 8, 62, 120, 'none') + box(36, 160, 84, 36, INK, 8) + plain(42, 166, 34, 24, '#fffaf0') + dot(59, 178, 5, '#e4432f', false) + plain(80, 166, 34, 24, '#f0b64a'),
  // 毛布をまいた足
  () => plain(0, 0, 320, 200, '#9ad3c0') + plain(0, 158, 320, 42, '#d9a96d')
    + [26, 166].map((x, n) => shape(`M${x + 34} -10h40v92h-40Z`, '#f3c9a5') + shape(`M${x + 22} 72q32-14 64 0 4 40 34 52 26 12 22 46H${x + 6}q-8-60 16-98Z`, n ? '#7fb2e5' : '#e7745d') + line(`M${x + 20} 96q34 12 70-2M${x + 12} 124q50 16 98-4M${x + 8} 150q60 12 128-2`, 4, '#fff') + [0, 1, 2, 3].map((i) => dot(x + 142 - i * 3, 166 - i * 0 - i * 9, 5, '#f3c9a5')).join('')).join(''),
];
export const picture = (i) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200" width="960" height="600" aria-hidden="true">${DRAW[i]()}</svg>`;
export const PICTURES = DRAW.length;
