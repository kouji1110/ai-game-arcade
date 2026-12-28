/** 30 to 0. */
import type { Second } from './index';
import { INK, PAPER, circ, line, move, num, oval, path, rect, times, turn } from './pen';

const flower = (x: number, y: number, f: string) => times(5, (i) => circ(x + Math.cos(i * 1.257) * 10, y + Math.sin(i * 1.257) * 10, 8, f)).join('') + circ(x, y, 6, '#ffd45c');
/** A sandglass 200 × 320 about the middle, `left` of its sand still above. */
const sandglass = (frame: string, sand: string, left: number) => rect(-104, -164, 208, 26, frame, 8) + rect(-104, 138, 208, 26, frame, 8)
  + path('M-82-138H82Q82-46 12 0 82 46 82 138H-82Q-82 46-12 0-82-46-82-138Z', '#f4fbfc')
  + path(`M${-70 * left} ${-6 - 104 * left}H${70 * left}Q${46 * left} -20 0 4 ${-46 * left} -20 ${-70 * left} ${-6 - 104 * left}Z`, sand)
  + path(`M-82 138Q-80 ${128 - (1 - left) * 60} 0 ${112 - (1 - left) * 92} 80 ${128 - (1 - left) * 60} 82 138Z`, sand) + line('M0 0V130', sand, 4);
const singer = (x: number, y: number, coat: string) => path(`M${x - 24} ${y + 62}q0-36 24-36t24 36Z`, coat) + circ(x, y, 21, '#e9bd96') + path(`M${x - 21} ${y}a21 21 0 0 1 42 0q-20-13-42 0Z`, x % 3 ? INK : '#7a4a2a') + oval(x, y + 9, 6, 8, '#7a1a1a');

export const LAST_HALF: readonly Second[] = [
  { n: 30, wall: '#9cc3dd', say: '洗濯物で分かる30軒', at: 'gallery/danchi-monohoshi',
    art: rect(-900, 58, 2200, 10, '#e9e2d2') + [[40, 3, PAPER, '#e8553d'], [212, 0, '#f6d873', '#22426b']].map(([x, d, f, c], i) => path(`M${x} 64H${Number(x) + 148}V300Q${Number(x) + 110} ${286 + i * 14} ${Number(x) + 74} 304T${x} ${298 + i * 8}Z`, String(f)) + num(Number(x) + 74, 248, 200, String(c), String(d)) + rect(Number(x) + 18, 46, 10, 34, '#e8553d', 3) + rect(Number(x) + 120, 46, 10, 34, '#e8553d', 3)).join('') + rect(-900, 336, 2200, 200, '#d9d3c4') + times(52, (i) => rect(-880 + i * 42, 346, 12, 100, '#bfb8a6')).join('') },
  { n: 29, wall: '#f6d5dc', say: '送別会に来た人', at: 'stories/ii-soubetsukai',
    art: times(29, (i) => { const row = i < 6 ? 0 : i < 13 ? 1 : i < 21 ? 2 : 3; const col = i - [0, 6, 13, 21][row]!; const many = [6, 7, 8, 8][row]!; return flower(200 + (col - (many - 1) / 2) * 41, 40 + row * 40 + Math.abs(col - (many - 1) / 2) * 5, ['#e8553d', '#c94f7c', '#8a56c2', '#f08a2c'][(i * 5) % 4]!); }).join('') + path('M46 172L200 210 354 172 262 392H138Z', PAPER) + num(200, 330, 128, INK, 29) + line('M150 356H250', '#c94f7c', 12) },
  { n: 28, wall: '#f2c14e', say: '12月28日、倒れはじめた', at: 'gallery/domino',
    art: rect(-900, 330, 2200, 200, '#c98a2a') + turn(58, 60, 330, rect(20, 90, 34, 240, '#d8392b', 5)) + turn(34, 178, 330, rect(88, 96, 90, 234, '#2d5d8a', 8) + num(133, 268, 130, PAPER, 2)) + turn(8, 330, 330, rect(236, 96, 94, 234, '#2f7a56', 8) + num(283, 268, 130, PAPER, 8)) },
  { n: 27, wall: '#5a2d3f', say: '誕生日のろうそく', at: 'stories/tonari-no-wifi',
    art: rect(70, 250, 260, 110, '#fbe4d5', 12) + path('M70 262q0-14 14-14H316q14 0 14 14v34q-16 26-33 0-16 26-33 0-16 26-32 0-16 26-32 0-16 26-33 0-16 26-32 0-16 26-32 0-16 26-33 0Z', '#e85d6b') + rect(36, 356, 328, 16, PAPER, 8) + num(136, 252, 172, '#ffd45c', 2) + num(262, 252, 172, '#8fd0c8', 7) + [140, 252].map((x) => path(`M${x} 60q34 38 0 58-34-20 0-58Z`, '#ffb03a') + path(`M${x} 84q15 18 0 30-15-12 0-30Z`, PAPER)).join('') },
  { n: 26, wall: '#e7f0ee', say: 'まちがえずに切る、26個', at: 'games/kitta-hito',
    art: circ(200, 200, 190, '#c5d6d2') + circ(200, 200, 164, '#fffaf0') + path('M200 200L364 200A164 164 0 0 0 282 58Z', '#c5d6d2') + times(12, (i) => (i === 10 || i === 11 ? '' : circ(200 + Math.cos((i * Math.PI) / 6 + 0.26) * 132, 200 + Math.sin((i * Math.PI) / 6 + 0.26) * 132, 15, '#d8392b'))).join('') + rect(70, 196, 170, 112, '#5b2f1e', 14) + num(155, 288, 104, '#fbe4c5', 26) + line('M200 200L364 200M200 200L282 58', '#e2c9a0', 6) },
  { n: 25, wall: '#3f7d6f', say: 'テレビを切ると、休む', at: 'games/terebi',
    art: line('M200 74L130 0M200 74L278-10', INK, 7) + rect(18, 70, 364, 268, '#8a5a34', 24) + rect(40, 92, 262, 224, '#0f1c22', 34) + times(5, (i) => line(`M58 ${116 + i * 44}H284`, '#1c3238', 3)).join('') + num(171, 264, 170, '#8ff0d0', 25) + circ(342, 132, 20, '#3d2413') + circ(342, 190, 20, '#3d2413') + times(4, (i) => line(`M324 ${240 + i * 18}h36`, '#3d2413', 5)).join('') + line('M70 338L56 382M330 338L344 382', INK, 11) },
  { n: 24, wall: '#101a2c', say: 'ずっと開いている洗濯屋', at: 'stories/nijuuyojikan-eigyou',
    art: rect(188, 312, 24, 160, '#2b3a55') + rect(10, 40, 380, 276, '#1b2a47', 26) + `<rect x="28" y="58" width="344" height="240" rx="16" fill="none" stroke="#ff6b7f" stroke-width="7"/>` + num(200, 214, 176, '#7ff0e0', 24) + num(200, 276, 52, '#ffd45c', '時間営業') },
  { n: 23, wall: '#d9684a', say: '風への願いごと', at: 'games/kami-no-kaze',
    art: line('M200-60V66M146 104L200 60 254 104', '#f6d873', 9) + path('M30 134L200 56 370 134V346H30Z', '#e8bf86') + line('M20 136L200 54 380 136', '#8a4f26', 16) + num(200, 306, 184, INK, 23) + circ(200, 92, 8, '#8a4f26') },
  { n: 22, wall: '#14203a', say: '雨あがりの22時', at: 'gallery/ameagari-nijuniji',
    art: rect(-900, 214, 2200, 260, '#0b1428') + num(200, 200, 230, '#ff8f5c', 22) + `<g transform="translate(0 432) scale(1 -1)" opacity=".5">${num(200, 200, 230, '#ff8f5c', 22)}</g>` + times(9, (i) => line(`M${-40 + i * 56} ${236 + (i * 37) % 130}h${50 + (i * 23) % 60}`, '#0b1428', 7)).join('') + rect(-900, 208, 2200, 8, '#4a5f8f') },
  { n: 21, wall: '#f7e7d3', say: '引き出物のタオル、21種類', at: 'stories/kido-san-no-seki',
    art: times(21, (i) => rect(14 + ((i * 7) % 5) * 2, 368 - i * 16.6, 172, 14.6, ['#e8a0a8', '#8fc0c4', PAPER, '#f0c04c', '#7f93c0', '#b8cf8f', '#d98a5c'][(i * 3) % 7]!, 7)).join('') + rect(-900, 384, 2200, 10, '#c9a77a') + num(292, 368, 176, '#8a4f3a', 21) },
  { n: 20, wall: '#5aa7d6', say: '二十日まで凧あげ', at: 'games/takoage',
    art: line('M150 300Q190 380 120 480M250 290Q300 360 250 480', PAPER, 13) + line('M200 200Q330 330 480 470', PAPER, 3) + turn(-9, 200, 170, rect(62, 4, 276, 306, PAPER) + rect(62, 4, 276, 44, '#c8352a') + rect(62, 266, 276, 44, '#c8352a') + num(200, 230, 200, INK, 20)) },
  { n: 19, wall: '#e2d6b5', say: 'すみません、と通る廊下', at: 'games/sumimasen',
    art: path('M-900-300H1300L262 150H138Z', '#f3ead0') + path('M-900 620H1300L262 262H138Z', '#b99a62') + rect(138, 150, 124, 112, '#8fae9f') + rect(170, 176, 60, 86, '#4f7a68') + rect(40, 172, 320, 172, '#22426b', 16) + num(200, 318, 170, PAPER, 19) + line('M100 172V60M300 172V60', '#8a7a52', 7) },
  { n: 18, wall: '#7a2f45', say: '指揮者を待つ18人', at: 'games/shikisha-kame',
    art: times(18, (i) => singer(42 + (i % 6) * 63, 214 + Math.floor(i / 6) * 62, ['#f6d873', '#fbe4d5', '#e8a08a'][Math.floor(i / 6)]!)).join('') + num(200, 178, 196, '#ffe3a8', 18) },
  { n: 17, wall: '#b9c6cf', say: '忘れられた黒い傘', at: 'stories/shuuten-no-wasuremono-02',
    art: times(17, (i) => { const x = 40 + i * 20; const up = (i * 29) % 46; return line(`M${x} 300V${88 + up}q0-26-${i % 2 ? 16 : 14}-26t-14 24`, i % 5 === 2 ? '#8a5a34' : INK, 8); }).join('') + rect(22, 208, 356, 180, '#5f6e78', 12) + rect(22, 208, 356, 18, '#46535c', 9) + num(200, 364, 146, PAPER, 17) },
  { n: 16, wall: '#f4efe4', say: '1回切るだけの16の紋', at: 'games/monkiri-gata',
    art: times(16, (i) => turn(i * 22.5, 200, 200, path('M200 14Q232 44 220 96L200 120 180 96Q168 44 200 14Z', '#b3262c'))).join('') + circ(200, 200, 112, '#b3262c') + times(16, (i) => turn(i * 22.5 + 11.25, 200, 200, circ(200, 82, 7, '#f4efe4'))).join('') + num(200, 248, 136, '#f4efe4', 16) },
  { n: 15, wall: '#4f7ea8', say: '読みかたのある手紙', at: 'games/tateyomi',
    art: turn(-6, 200, 200, rect(20, 84, 360, 244, PAPER, 6) + times(10, (i) => path(`M${20 + i * 36} 84h18l-10 12h-18Z`, i % 2 ? '#c8352a' : '#22426b')).join('') + rect(296, 112, 60, 72, '#e8a03c') + circ(326, 146, 18, PAPER) + line('M270 140q14-8 28 0t28 0M270 156q14-8 28 0t28 0', INK, 3) + num(168, 286, 178, INK, 15)) },
  { n: 14, wall: '#2f8f5a', say: 'となり町FCの14人', at: 'games/ore-kantoku',
    art: path('M130 20L30 74 0 186 74 210 92 160V384H308V160L326 210 400 186 370 74 270 20Q200 76 130 20Z', '#f6d32d') + path('M130 20Q200 76 270 20L252 12Q200 48 148 12Z', INK) + num(200, 142, 38, INK, 'TONARI') + num(200, 316, 168, INK, 14) },
  { n: 13, wall: '#e6c9a0', say: 'こたつの足と、大みそか', at: 'games/kono-ashi',
    art: path('M56 116L-20 340H420L344 116Z', '#b8452c') + times(6, (i) => line(`M${80 + i * 48} 118L${20 + i * 72} 338`, '#d97a4f', 9)).join('') + rect(30, 82, 340, 40, '#7a4a2a', 10) + num(200, 306, 176, PAPER, 13) + [[60, '#3f7fb5'], [330, '#6f9a4a']].map(([x, f]) => oval(Number(x), 366, 22, 28, String(f)) + oval(Number(x) + 40, 366, 22, 28, String(f))).join('') },
  { n: 12, wall: '#37505c', say: 'もうない国の切手', at: 'gallery/nakunatta-kuni',
    art: rect(60, 20, 280, 360, PAPER) + times(13, (i) => circ(60, 20 + i * 30, 9, '#37505c') + circ(340, 20 + i * 30, 9, '#37505c')).join('') + times(10, (i) => circ(65 + i * 30, 20, 9, '#37505c') + circ(65 + i * 30, 380, 9, '#37505c')).join('') + rect(88, 48, 224, 304, '#e7b7a0') + path('M88 260L150 180 200 230 256 150 312 240V352H88Z', '#8f5a6b') + circ(264, 104, 24, '#fff0bd') + num(200, 334, 170, PAPER, 12) },
  { n: 11, wall: '#f28c28', say: '駅前から南極まで中継', at: 'games/genba-no-mori',
    art: circ(200, 66, 62, '#22242b') + times(4, (i) => line(`M${152 + i * 6} ${40 + i * 18}H${248 - i * 6}`, '#4a4d59', 4)).join('') + path('M172 124H228L216 420H184Z', '#22242b') + path('M84 146L108 126H336V286L312 310Z', '#d9cfb6') + rect(84, 146, 228, 164, PAPER) + num(198, 282, 150, '#c8352a', 11) },
  { n: 10, wall: '#f0f1f3', say: 'だまってて、10秒', at: 'games/juubyou-damatte',
    art: oval(200, 292, 190, 92, '#3a3d49') + path('M34 214V262A166 78 0 0 0 366 262V214Z', '#8f1d18') + oval(200, 212, 166, 80, '#dd3a30') + `<g transform="translate(200 250) scale(1 .62)">${num(0, 6, 180, PAPER, 10)}</g>` },
  { n: 9, wall: '#8fb8b0', say: 'わたしにだけ開かないドア', at: 'games/jidou-door',
    art: rect(-900, 360, 2200, 100, '#5f8a82') + rect(20, 10, 360, 350, '#2f4a46') + rect(36, 44, 328, 316, '#f6d873') + rect(168, 16, 64, 18, '#e8553d', 9)
      + `<svg x="36" y="44" width="144" height="316" viewBox="16 44 144 316">${rect(16, 44, 144, 316, '#d3ebea')}${num(160, 318, 330, '#1f5a63', 9)}</svg><svg x="220" y="44" width="144" height="316" viewBox="160 44 144 316">${rect(160, 44, 144, 316, '#d3ebea')}${num(160, 318, 330, '#1f5a63', 9)}</svg>` },
  { n: 8, wall: '#2a4a7f', say: '店主のたこの足', at: 'games/ichijiya',
    art: times(8, (i) => { const x = 200 + (i - 3.5) * 34; const out = (i - 3.5) * 32; return line(`M${x} 240Q${x + out * 0.4} 320 ${x + out} ${330 + (i % 2) * 14}t${out * 0.35} -26`, '#e0533f', 27); }).join('') + path('M66 168Q66 10 200 10T334 168Q334 268 200 272T66 168Z', '#e0533f') + num(200, 206, 200, PAPER, 8) + circ(160, 238, 9, INK) + circ(240, 238, 9, INK) + oval(200, 250, 15, 10, '#8f2a1d') },
  { n: 7, wall: '#f3d8a2', say: '7分の砂時計', at: 'games/sanpun-hakarenai',
    art: move(200, 200, sandglass('#8a4b2a', '#d98a3c', 0.8), 1.12) + num(200, 158, 112, INK, 7) },
  { n: 6, wall: '#3d6b58', say: '6人の席替え', at: 'games/sekigae',
    art: rect(14, 6, 372, 214, '#c99a63') + rect(28, 20, 344, 186, '#1f4538') + num(200, 180, 200, '#f4f7ee', 6) + rect(300, 206, 34, 9, PAPER) + times(6, (i) => { const x = 40 + (i % 3) * 116; const y = 250 + Math.floor(i / 3) * 72; return rect(x, y, 88, 32, '#e2b878', 5) + circ(x + 44, y + 48, 15, INK) + path(`M${x + 20} ${y + 72}q0-16 24-16t24 16Z`, i % 2 ? '#e8553d' : '#8fc0dd'); }).join('') },
  { n: 5, wall: '#3a3f78', say: '毛布の取り合いは、朝5時まで', at: 'games/mofu-no-toriai',
    art: line('M110 96L64 44M290 96L336 44', '#ffd45c', 20) + line('M130 344L104 388M270 344L296 388', '#ffd45c', 16) + circ(200, 212, 162, '#ffd45c') + circ(200, 212, 136, PAPER) + times(12, (i) => turn(i * 30, 200, 212, rect(196, 84, 8, i % 3 ? 14 : 24, INK, 3))).join('') + num(200, 288, 212, INK, 5) },
  { n: 4, wall: '#a5cfe0', say: '4分の砂時計', at: 'games/sanpun-hakarenai',
    art: move(200, 200, sandglass('#22426b', '#e8a0a8', 0.45), 1.12) + num(200, 332, 124, INK, 4) },
  { n: 3, wall: '#e8553d', say: '町を1周する3番バス', at: 'machi/bus',
    art: rect(-900, 336, 2200, 160, '#7a2a1e') + rect(20, 40, 360, 270, PAPER, 34) + rect(20, 210, 360, 60, '#2f7a56') + rect(44, 118, 312, 84, '#9fd0e0', 12) + rect(100, 54, 200, 54, INK, 10) + num(200, 96, 42, '#ffd45c', 'となり町') + circ(200, 226, 78, '#2f7a56') + num(200, 288, 176, PAPER, 3) + circ(64, 286, 15, '#ffd45c') + circ(336, 286, 15, '#ffd45c') + rect(58, 308, 56, 44, INK, 12) + rect(286, 308, 56, 44, INK, 12) },
  { n: 2, wall: '#f7f4ea', say: '線を2本で歩きだす', at: 'games/rakugaki-aruku',
    art: num(200, 268, 330, INK, 2) + line('M150 266Q120 320 84 336L62 326', INK, 13) + line('M252 266Q288 312 276 370L300 374', INK, 13) + line('M30 386H370', '#b9b3a0', 4, ' stroke-dasharray="2 14"') },
  { n: 1, wall: '#5d7f3a', say: '茶柱が立った', at: 'games/ichihaime',
    art: oval(200, 316, 200, 74, '#46612b') + path('M22 190Q22 372 200 374T378 190Z', '#eef0ea') + oval(200, 190, 178, 92, '#eef0ea') + oval(200, 194, 156, 74, '#b9b84a') + oval(200, 238, 40, 11, '#8f8f30') + num(200, 238, 290, '#4a3216', 1) + line('M58 276q22 54 84 74', '#2d5d8a', 9) },
  { n: 0, wall: '#ff6a3d', say: '', at: '',
    art: `<circle cx="200" cy="200" r="150" fill="none" stroke="#ffe07a" stroke-width="66"/>` },
];
