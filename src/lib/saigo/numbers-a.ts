/** 60 to 31. What can be counted in a picture is drawn that many times: the windows of 57, the steps of 54, the fields of 38. */
import type { Second } from './index';
import { INK, PAPER, circ, line, move, num, oval, path, rect, seg, times, turn } from './pen';

const sock = (x: number, y: number, s: number, f: string, band: string, inside = '') =>
  move(x, y, path('M-34 0h68v96q0 14 12 24l34 26q14 14 2 30-14 16-34 6l-64-42q-18-12-18-34Z', f) + rect(-34, 0, 68, 20, band) + inside, s);

/** 5 × 3 figures in lit windows. */
const FIVE = ['111', '100', '111', '001', '111'];
const SIX = ['111', '100', '111', '101', '111'];
const lit = (col: number, row: number) => (row > 0 && row < 6 && col < 3 && FIVE[row - 1]![col] === '1') || (row > 0 && row < 6 && col > 3 && col < 7 && SIX[row - 1]![col - 4] === '1');

const eggplant = (x: number, y: number) => move(x, y, path('M0-14q13 2 13 24 0 18-13 18t-13-18q0-22 13-24Z', '#4b2a6b') + path('M-10-10Q0-22 10-10L4-6 0-1-4-6Z', '#5f8f4a'));

/** The strokes of 正, one after another: five people. */
const TALLY = ['M4 6H44', 'M24 6V46', 'M24 25H40', 'M11 25V46', 'M0 46H48'];

export const FIRST_HALF: readonly Second[] = [
  { n: 60, wall: '#b8452c', say: 'くつ下をかわかす客、60人', at: 'lives/olafur-bjarnason',
    art: line('M-900 74H-60Q200 130 460 60H1300', '#5e2016', 7) + sock(62, 92, 0.72, '#f0c04c', PAPER) + sock(338, 88, 0.72, '#7fb2c4', INK) + sock(182, 100, 1.45, PAPER, '#2f6b57', num(1, 82, 58, INK, 60)) },
  { n: 59, wall: '#1d2b53', say: '1日のさいごの1分の名前', at: 'gallery/machi-1440',
    art: rect(6, 96, 388, 208, '#0c1329', 26) + seg(34, 164, 36, '2', '#5b6ca8') + seg(90, 164, 36, '3', '#5b6ca8') + circ(148, 180, 6, '#5b6ca8') + circ(148, 218, 6, '#5b6ca8') + seg(178, 128, 72, '5', '#ffd45c') + seg(290, 128, 72, '9', '#ffd45c') + rect(60, 304, 50, 14, '#0c1329') + rect(290, 304, 50, 14, '#0c1329') },
  { n: 58, wall: '#d9cdb4', say: 'せりふのない場面、1分58秒', at: 'stories/kikoeru-eiga',
    art: turn(-7, 200, 200, rect(-900, 66, 2200, 268, '#22242b') + times(54, (i) => rect(-880 + i * 40, 78, 22, 20, '#d9cdb4', 4) + rect(-880 + i * 40, 302, 22, 20, '#d9cdb4', 4)).join('') + rect(44, 112, 312, 176, '#8fa7ad', 6) + rect(-300, 112, 330, 176, '#6d8086', 6) + rect(370, 112, 300, 176, '#6d8086', 6) + num(92, 226, 74, PAPER, '1:') + num(234, 250, 170, PAPER, 58)) },
  { n: 57, wall: '#e8efe9', say: '図書館の天井の丸い窓', at: 'lives/siiri-lahtinen',
    art: ([[12, 118, 0], [20, 152, 0.1], [25, 186, 0]] as const).map(([many, r, off]) => times(many, (i) => circ(200 + Math.cos((i / many + off) * Math.PI * 2) * r, 200 + Math.sin((i / many + off) * Math.PI * 2) * r, 14, i % 7 === 3 ? '#ffd45c' : '#6fa8c9')).join('')).join('') + num(200, 246, 130, '#24453f', 57) },
  { n: 56, wall: '#2f6b57', say: '夜の会社に残っている人', at: 'gallery/osaki-ni',
    art: rect(28, 22, 344, 400, '#16332a') + times(56, (i) => rect(46 + (i % 8) * 39.5, 40 + Math.floor(i / 8) * 48, 31, 36, lit(i % 8, Math.floor(i / 8)) ? '#ffe07a' : '#28594a')).join('') + rect(172, 382, 56, 40, '#0d211b') },
  { n: 55, wall: '#c9b8e0', say: '掃除機がこの家を見た日数', at: 'stories/ashi-ga-ugokanai',
    art: line('M-900 340H330Q380 340 380 290T330 240H300', '#e9e0f4', 74) + circ(196, 190, 150, '#2b2d36') + circ(196, 190, 134, '#3a3d49') + path('M62 190a134 134 0 0 1 268 0q-134-52-268 0Z', '#2b2d36') + circ(196, 84, 12, '#7fe0a8') + num(196, 262, 140, PAPER, 55) },
  { n: 54, wall: '#e9a13b', say: '3階の部屋までの階段', at: 'lives/lucia-berti',
    art: path(`M-20 392${times(54, (i) => `L${-20 + i * 8} ${392 - (i + 1) * 6.8}h8`).join('')}V500H-20Z`, '#8a3b22') + line('M-20 330L412-40', '#5e2514', 9) + num(268, 366, 170, '#ffe3a8', 54) },
  { n: 53, wall: '#7fae86', say: 'ここまで歩いて53km', at: 'stories/san-jikan-oki',
    art: path('M150 400Q250 300 190 262T236 210L250 210Q236 246 262 272T300 400Z', '#e6d9b0') + rect(188, 120, 18, 250, '#6b4a2c') + path('M36 62H322L376 122 322 182H36Z', PAPER) + num(152, 162, 112, INK, 53) + num(262, 160, 46, INK, 'km') + oval(197, 372, 40, 9, '#4f7a58') },
  { n: 52, wall: '#f4c6c0', say: '「迷子のおしらせです」', at: 'stories/maigo-gojuunisai',
    art: path('M120 40H372Q392 40 392 60V250Q392 270 372 270H200L140 326 150 270H120Q100 270 100 250V60Q100 40 120 40Z', PAPER) + num(226, 208, 150, '#c8352a', 52) + num(350, 208, 40, INK, '歳') + move(66, 330, path('M-40-16H-10L40-52V52L-10 16H-40Z', INK) + line('M-24 18l8 46', INK, 14)) },
  { n: 51, wall: '#1f6d78', say: '51人にききました', at: 'stories/kojin-no-kansou',
    art: rect(14, 20, 372, 360, PAPER, 10) + times(51, (i) => move(38 + (Math.floor(i / 5) % 6) * 56, 46 + Math.floor(i / 30) * 66, line(TALLY[i % 5]!, INK, 5), 0.92)).join('') + num(200, 350, 176, '#c8352a', 51) },
  { n: 50, wall: '#ffcf33', say: 'うち50人が「満足」', at: 'stories/kojin-no-kansou',
    art: path(`M${times(36, (i) => { const r = i % 2 ? 160 : 190; const a = (i / 36) * Math.PI * 2; return `${(200 + Math.cos(a) * r).toFixed(0)} ${(200 + Math.sin(a) * r).toFixed(0)}`; }).join('L')}Z`, '#c8352a') + num(200, 128, 38, '#ffe9a0', 'ご満足') + num(200, 262, 164, PAPER, 50) + num(200, 312, 38, '#ffe9a0', '人！') },
  { n: 49, wall: '#3c3f8f', say: '「じゃあね」が49回め', at: 'stories/jaane-kara-saki',
    art: line('M320 330c30 30 60-20 30-34s-50 40-14 50 70-40 40-60 M376 286q60 10 90 60', '#8f93e0', 8) + turn(-24, 200, 200, path('M20 150Q20 96 80 96H320Q380 96 380 150V190Q380 206 362 206H310Q292 206 292 190V170H108V190Q108 206 90 206H38Q20 206 20 190Z', '#f2a0a8')) + num(200, 336, 180, PAPER, 49) },
  { n: 48, wall: '#dfe6c4', say: '言葉を変えて歩く動物たち', at: 'games/tanuki-ga-tooru',
    art: path('M70 70l20-50 44 40ZM330 70l-20-50-44 40Z', '#6b4a33') + oval(200, 282, 170, 150, '#8a6242') + oval(200, 104, 122, 92, '#8a6242') + oval(146, 100, 40, 30, '#3a2a20') + oval(254, 100, 40, 30, '#3a2a20') + circ(152, 98, 9, PAPER) + circ(248, 98, 9, PAPER) + oval(200, 134, 17, 12, INK) + oval(200, 294, 128, 112, '#f3e3c3') + num(200, 346, 144, INK, 48) },
  { n: 47, wall: '#071a33', say: '深海の長すぎる生きもの', at: 'zukan/umi/kudakurage',
    art: line(`M${times(170, (i) => { const a = i / 13.5; const r = 186 - i * 0.42; return `${(200 + Math.cos(a) * r).toFixed(0)} ${(200 + Math.sin(a) * r * 0.82).toFixed(0)}`; }).join('L')}`, '#2f7fa8', 9) + times(60, (i) => { const a = (i / 60) * Math.PI * 2; return line(`M${(200 + Math.cos(a) * 184).toFixed(0)} ${(200 + Math.sin(a) * 151).toFixed(0)}v${22 + (i * 7) % 26}`, '#9fe3e6', 2); }).join('') + num(178, 238, 120, '#d9fbff', 47) + num(272, 236, 44, '#d9fbff', 'm') },
  { n: 46, wall: '#f08a5c', say: 'これより短いとからまない', at: 'zukan/musubi/iyahon',
    art: line('M36 92Q120 30 200 92T364 92', '#7a1f2b', 16) + line('M36 92Q120 30 200 92T364 92', '#e85d6b', 8) + rect(24, 150, 352, 200, '#fbe6a2', 8) + times(47, (i) => line(`M${36 + i * 7.13} 150v${i % 10 === 0 ? 34 : i % 5 === 0 ? 25 : 15}`, INK, 2)).join('') + num(168, 322, 140, INK, 46) + num(300, 320, 48, INK, 'cm') },
  { n: 45, wall: '#e6e0d2', say: '45度で3秒。謝る仕事', at: 'stories/kawari-ni-ayamarimasu-01',
    art: line('M20 360H380', '#a89d86', 6) + path('M300 356V190A166 166 0 0 0 183 239Z', '#f2b53a') + line('M300 190A166 166 0 0 0 183 239', INK, 4) + line('M296 356L306 232', '#22304f', 40) + line('M306 226L204 124', '#22304f', 54) + circ(166, 88, 34, '#e4b48c') + path('M190 64a34 34 0 0 0-54 36q-2-20 20-30t34-6Z', INK) + line('M226 150L216 236', '#2f4270', 20) + num(96, 336, 130, INK, 45) + num(182, 270, 60, INK, '°') },
  { n: 44, wall: '#54606e', say: '棒で窓をたたいて起こす家', at: 'lives/harold-clegg',
    art: rect(70, -40, 260, 480, '#8f4a3a') + times(9, (r) => line(`M70 ${r * 52 - 20}H330`, '#7a3c2e', 3)).join('') + rect(120, 28, 160, 130, PAPER) + rect(130, 38, 66, 110, '#2c3a5c') + rect(204, 38, 66, 110, '#ffd98a') + rect(112, 200, 176, 220, '#1f4b45', 4) + rect(136, 222, 128, 88, '#e2b23c', 8) + num(200, 294, 80, INK, 44) + circ(266, 344, 8, '#e2b23c') + line('M-30 420L196 92', '#e6d2a6', 7) },
  { n: 43, wall: '#cfe3ee', say: '地面の下の43番', at: 'gallery/jimen-no-danmen',
    art: path('M-900 96H1300V460H-900Z', '#8a5f3c') + path('M-900 150H-100Q0 130 200 158T500 150H1300V460H-900Z', '#a8794c') + path('M-900 296H-100Q60 270 220 304T520 290H1300V460H-900Z', '#5f3f2b') + rect(-900, 90, 2200, 12, '#6f9a4a') + rect(58, 34, 60, 58, '#e8553d') + path('M46 36L88 4 130 36Z', '#3a3c47') + line('M88 100V190H-900', '#9fb4bf', 13) + num(224, 288, 170, '#ffe9c4', 43) + times(9, (i) => circ(30 + i * 46, 336 + (i * 17) % 34, 7 + (i % 3) * 3, '#8a6a52')).join('') },
  { n: 42, wall: '#f2b8a0', say: '熱すぎる温泉', at: 'machi',
    art: line('M110 120q-26-30 0-56t0-56M200 104q-26-30 0-56t0-56M290 120q-26-30 0-56t0-56', PAPER, 14) + oval(200, 268, 196, 118, '#6b5a50') + oval(200, 256, 172, 96, '#8fd0c8') + oval(200, 252, 150, 80, '#a9e0d8') + num(172, 306, 134, '#c8352a', 42) + num(288, 302, 56, '#c8352a', '℃') + times(8, (i) => circ(200 + Math.cos(i * 0.785 + 0.4) * 184, 268 + Math.sin(i * 0.785 + 0.4) * 108, 21, i % 2 ? '#7d6b60' : '#94827a')).join('') },
  { n: 41, wall: '#5b7f3f', say: 'こっそりつけたレジの点', at: 'stories/tantou-fujiwara',
    art: turn(-5, 200, 200, rect(60, 14, 280, 372, PAPER) + times(5, (i) => rect(88, 44 + i * 26, 150 - (i * 23) % 50, 8, '#c9c4b4') + rect(270, 44 + i * 26, 42, 8, '#c9c4b4')).join('') + line('M52 300Q40 190 190 186T346 262 210 366 60 312', '#d4322a', 7) + num(180, 326, 142, '#d4322a', 41) + num(294, 324, 44, '#d4322a', '点')) },
  { n: 40, wall: '#ecdfa8', say: '40年ぶりに会う2人', at: 'gallery/ekimae-machiawase',
    art: rect(168, -40, 64, 420, '#b9a875') + circ(200, 60, 44, PAPER) + line('M200 60V32M200 60L220 70', INK, 6) + [1, -1].map((s) => `<g transform="translate(200 0) scale(${s} 1)">${line('M136 372V270', s > 0 ? '#7a2f45' : '#2d4a6b', 34)}${line('M136 262L78 232', s > 0 ? '#7a2f45' : '#2d4a6b', 44)}${circ(44, 218, 24, '#e4b48c')}${path('M62 200a24 24 0 0 0-40 14q14-10 40-14Z', '#e9e6df')}</g>`).join('') + line('M-900 376H1300', '#a5945f', 6) + num(200, 188, 96, INK, 40) },
  { n: 39, wall: '#2b2550', say: '寝ている人に見せる夢', at: 'games/hatsuyume',
    art: circ(112, 290, 10, '#c9c2f0') + circ(136, 258, 16, '#c9c2f0') + [[120, 130, 66], [190, 92, 76], [276, 110, 72], [312, 164, 56], [228, 180, 74], [142, 178, 58]].map(([x, y, r]) => circ(x!, y!, r!, '#c9c2f0')).join('') + num(216, 194, 150, '#2b2550', 39) + rect(-900, 340, 2200, 120, '#5a4fa0', 30) + rect(24, 316, 150, 56, PAPER, 24) + circ(92, 312, 32, '#e4b48c') + path('M60 312a32 32 0 0 1 60-14q-34-4-60 14Z', INK) + line('M80 318h10M100 318h10', INK, 3) },
  { n: 38, wall: '#cfe0b0', say: '村の畑は、38枚', at: 'lives/marisol-cruz',
    art: times(38, (i) => { const row = i < 7 ? 0 : i < 15 ? 1 : i < 23 ? 2 : i < 31 ? 3 : 4; const col = i - [0, 7, 15, 23, 31][row]!; const wide = 400 / [7, 8, 8, 8, 7][row]!; return `<g transform="skewX(-14)">${rect(+(56 + col * wide).toFixed(1), 214 + row * 38, +(wide - 4).toFixed(1), 34, ['#5f8f3f', '#d8b04a', '#8a5f34', '#86ad4c', '#b98a4a'][(i * 3 + row) % 5]!, 3)}</g>`; }).join('') + num(200, 176, 200, '#3f5a24', 38) },
  { n: 37, wall: '#a9c4d6', say: '生後37日で国がなくなる', at: 'lives/edna-piercey',
    art: rect(70, -10, 13, 420, '#5b4636') + circ(76, -12, 13, '#e2a92c') + path('M83 118Q150 86 218 122T360 116V282Q292 252 220 286T83 282Z', PAPER) + num(218, 254, 140, '#22426b', 37) + line('M83 118L76 20', '#5b4636', 3) + path('M-900 380H-60Q80 352 200 380T460 372H1300V460H-900Z', '#4f7690') },
  { n: 36, wall: '#d6b98c', say: 'お盆を通す穴のはば', at: 'stories/rokujou-wo-hanbun',
    art: rect(28, 70, 344, 170, '#8a6338', 6) + rect(48, 90, 304, 130, '#3a2817') + rect(20, 188, 320, 18, '#c8352a', 9) + path('M92 188q-14-62 30-66h18q42 4 30 66Z', '#eef0ea') + line('M170 142q26 0 20 28', '#eef0ea', 8) + rect(122, 112, 18, 12, '#22426b', 4) + path('M214 188l-8-46h56l-8 46Z', '#eef0ea') + line('M34 274H366M34 260V288M366 260V288', INK, 5) + num(178, 386, 110, INK, 36) + num(286, 384, 44, INK, 'cm') },
  { n: 35, wall: '#e9e6df', say: '右足は35', at: 'lives/hanna-kowalska#77',
    art: turn(8, 200, 200, path('M176-6Q286-16 306 96 316 158 284 214 268 244 280 300 288 396 206 398 126 396 132 300 138 244 120 190 88 10 176-6Z', '#2f62a8') + path('M182 16Q268 12 284 100 292 152 262 200H142Q112 30 182 16Z', '#4a80c8') + times(5, (i) => line(`M150 ${36 + i * 30}H${262 - Math.abs(2 - i) * 6}`, '#2f62a8', 7)).join('') + num(206, 356, 104, PAPER, 35)) },
  { n: 34, wall: '#c9ccd2', say: '左足は34のくつの中', at: 'lives/hanna-kowalska#77',
    art: turn(-8, 200, 200, path('M224 14Q122 4 104 108 96 164 124 216 138 244 128 296 122 386 196 388 268 386 262 296 258 244 274 194 304 28 224 14Z', '#5a606b') + path('M218 36Q140 32 126 112 120 156 146 202H254Q282 50 218 36Z', '#7d8592') + times(5, (i) => line(`M${140 + Math.abs(2 - i) * 6} ${54 + i * 29}H246`, '#5a606b', 7)).join('') + num(196, 350, 98, PAPER, 34)) },
  { n: 33, wall: '#f3efe2', say: 'なす3本を33本と打つ', at: 'stories/tantou-fujiwara',
    art: times(33, (i) => eggplant(20 + (i % 11) * 36, 40 + Math.floor(i / 11) * 58)).join('') + num(200, 376, 210, '#4b2a6b', 33) },
  { n: 32, wall: '#8c1f2d', say: 'ぜんぶ「か」で始まるかるた', at: 'games/zenbu-ka',
    art: [-20, -9, 4].map((d, i) => turn(d, 200, 420, rect(84, 10, 232, 330, ['#d9a441', '#e9c274', PAPER][i]!, 12))).join('') + turn(4, 200, 420, rect(98, 24, 204, 302, '#f6efd9', 6) + circ(252, 74, 40, '#c8352a') + num(252, 93, 52, PAPER, 'か') + num(196, 268, 158, INK, 32)) },
  { n: 31, wall: '#c8352a', say: 'みかんが1つ足りない', at: 'stories/mikan-ga-hitotsu',
    art: rect(56, 20, 288, 350, '#7a1a14') + rect(56, 30, 288, 346, PAPER) + rect(56, 30, 288, 60, INK) + num(200, 76, 40, PAPER, '十二月') + num(200, 274, 206, '#c8352a', 31) + num(200, 342, 38, INK, '木曜日') + path('M344 376v-54q-10 40-54 54Z', '#d9d2bf') },
];
