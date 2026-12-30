/* 上の絵: 用事の物と、それをおさえている2つの手。360×150。t = 待たせた段（0〜4）で、手がずれていく */
const K = '#17142b';
const P = (d, f, w = 4) => `<path d="${d}" fill="${f}" stroke="${w ? K : 'none'}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const L = (d, c = K, w = 4) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const T = (x, y, s, size, c = K) => `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" fill="${c}">${s}</text>`;
const ITEMS = {
  koyomi: () => `${P('M112 14H250V170H112Z', '#fffaf0')}${P('M112 14H250V40H112Z', '#e5352b')}${T(181, 34, '1月', 20, '#fffaf0')}${Array.from({ length: 21 }, (_, i) => `<rect x="${124 + (i % 7) * 17}" y="${92 + Math.floor(i / 7) * 18}" width="10" height="8" fill="${i % 7 ? '#9aa3c4' : '#e5352b'}"/>`).join('')}`,
  hako: (t) => `${P('M96 60H264V170H96Z', '#d9a066')}${P(`M96 60L112 ${30 - t * 3}H181V62ZM264 60L248 ${30 - t * 3}H181V62Z`, '#e8b67c')}${L('M181 62V170', '#b57f48', 3)}${t > 1 ? `${P('M166 58a15 14 0 0 1 30 0Z', '#f28a1c')}${L('M176 50h.1M186 50h.1', K, 4)}` : ''}`,
  hon: () => `${P('M66 34Q124 16 181 36Q238 16 296 34V170H66Z', '#fffaf0')}${L('M181 36V170')}${L('M84 58H164M84 74H158M84 90H164M84 106H150M84 122H160M198 58H278M198 122H270', '#9aa3c4', 4)}${L('M141 86l12 6 8-10 12 12 10-10 14 10 10-8 14 6', '#e5352b', 4)}`,
  tsutsumi: (t) => `${P('M90 34H270V170H90Z', '#d8405f')}${[0, 1, 2, 3].map((i) => L(`M${112 + i * 44} 36V170`, '#f7a7b4', 6)).join('')}${P(`M90 34L181 ${84 + t * 2}L270 34Z`, '#e8627c')}${P('M181 84m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0', '#f6c244')}`,
  rajio: (t) => `${L('M250 44L292 4', '#8a8fa8', 5)}${P('M82 40H278V170H82Z', '#7a4a2c')}${P('M98 56H176V130H98Z', '#3b2418', 3)}${L('M108 68H166M108 80H166M108 92H166M108 104H166M108 116H166', '#a8713d', 4)}${`<g transform="rotate(${t * 3} 190 130)">${P('M190 58H264V128H190Z', '#c98a4a', 3)}</g>`}${P('M214 146a8 8 0 1 0 16 0a8 8 0 1 0-16 0', '#f6c244', 3)}`,
  danboru: (t) => `${P('M80 46H282V170H80Z', '#c98f55')}${L('M80 84H282', '#a06d38', 3)}${T(181, 74, 'ほん', 22)}${L('M168 96L181 110L172 126L186 150', K, 4)}${t > 1 ? `<g transform="rotate(-14 150 150)">${P('M130 132h44v26h-44Z', '#2f7a53', 3)}</g>` : ''}`,
  fukuro: (t) => `${P('M126 14H236V170H126Z', '#fffaf0')}${P(`M126 14L181 ${52 + t * 3}L236 14Z`, '#e5352b')}${T(181, 128, 'お年玉', 25)}${P('M168 146h26v10h-26Z', '#f6c244', 3)}`,
  shime: (t) => `${P('M84 -20H278V170H84Z', '#8a5a3a')}<g transform="rotate(${t * 4} 181 40)">${L('M126 40Q181 70 236 40', '#d9b65c', 15)}${L('M146 58l-6 24M181 66v26M216 58l6 24', '#d9b65c', 6)}${P('M181 40m-17 0a17 15 0 1 0 34 0a17 15 0 1 0-34 0', '#f28a1c')}${P('M181 25q12-14 22-4q-10 12-22 4Z', '#2f7a53', 3)}</g>${P('M250 120a9 9 0 1 0 18 0a9 9 0 1 0-18 0', '#f6c244', 3)}`,
  hari: () => `${P('M104 12H258V170H104Z', '#f6e27a')}${T(181, 44, 'おしらせ', 25)}${L('M122 64H240M122 80H232M122 126H240', K, 4)}`,
};
/** おさえている手。左の手を描いて、右は裏がえす */
const hand = (skin, sleeve) => `${P('M-900 56L-8 66L-6 100L-900 116Z', sleeve)}${P('M-10 66Q8 58 26 64L62 62Q74 64 72 72Q70 78 60 77L64 78Q74 82 70 89Q66 94 58 92Q66 97 61 103Q56 107 47 104Q50 110 43 112Q20 114 -8 102Z', skin)}${L('M60 77L36 76M58 92L36 90M47 104L32 101', K, 3)}`;
const fin = () => `${P('M-900 50Q20 52 56 74Q70 88 52 98Q10 112 -900 116Z', '#58a55c')}${L('M40 74l-6 8M26 72l-6 9M44 92l-8 2', '#2f6b3a', 4)}`;
const paw = () => `${P('M-900 58H30Q66 58 66 82Q66 106 30 106H-900Z', '#f3a55a')}${L('M-30 58v18M-56 58v18', '#b5662a', 5)}${L('M64 74H50M66 84H50M63 94H50', K, 3)}`;
/** 物の左と右のはし。手は、そこをおさえる */
const EDGE = { fukuro: [126, 236], shime: [126, 236], koyomi: [112, 250], hako: [96, 264], hon: [66, 296], tsutsumi: [90, 270], rajio: [82, 278], danboru: [80, 282], hari: [104, 258] };
const WHO = {
  ねこ: ['#f3a55a', '#f3a55a'],
  父: ['#f0bd94', '#2f7a53'], ばあちゃん: ['#f3cdb0', '#8a63b5'], 弟: ['#f7c9a0', '#f28a1c'], 母: ['#f5c6a5', '#fffaf0'], じいちゃん: ['#dda27a', '#6b6f86'], 兄: ['#eab088', '#17142b'], 郵便屋さん: ['#f0bd94', '#d23a2a'], おじさん: ['#e2a47c', '#4a6fb5'], 大家さん: ['#eab088', '#5a4a7a'],
};
export function scene(job, t = 0, done = false) {
  const who = WHO[job.who];
  const h = job.who === 'ねこ' ? paw() : who ? hand(...who) : fin();
  const wall = job.night ? '#232a63' : { koyomi: '#f2d3b0', hako: '#bfe0c9', hon: '#cfd8f2', tsutsumi: '#f7e2a8', fukuro: '#c9e4d6', shime: '#d5dbe8', rajio: '#d7c3e6', danboru: '#f3c1b4', hari: '#a9dce3' }[job.item];
  const y = Math.min(t, 4) * 5;
  const len = job.need * 13;
  return `<svg viewBox="0 0 360 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect x="-1200" y="-300" width="2800" height="900" fill="${wall}"/>
${ITEMS[job.item](t)}
${job.who === 'ねこ' ? '' : done ? `<g class="put"><rect x="${181 - len / 2}" y="${job.item === 'koyomi' ? 48 : 84}" width="${len}" height="22" fill="#ffd676" fill-opacity=".86" stroke="#fffdf0" stroke-width="2"/></g>` : `<rect x="${181 - len / 2}" y="${job.item === 'koyomi' ? 48 : 84}" width="${len}" height="22" rx="3" fill="none" stroke="#2446a8" stroke-width="3" stroke-dasharray="7 6"/>`}
<g class="hands" data-t="${Math.min(t, 4)}"><g transform="translate(${EDGE[job.item][0] - 50} ${y - 8})">${h}</g><g transform="translate(${EDGE[job.item][1] + 50} ${y - 2}) scale(-1 1)">${h}</g></g>
${job.night ? '<rect x="-1200" y="-300" width="2800" height="900" fill="#101850" opacity=".5"/>' : ''}</svg>`;
}
