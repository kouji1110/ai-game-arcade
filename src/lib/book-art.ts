/**
 * The pictures on the covers of /stories/: one flat drawing per book, from a thing in the story, in
 * the site's own ink, paper, grey and yellow. Drawn on a 200×300 cover; the title runs down the
 * right (x 150–190, from the top to about y 215), so pictures keep to the left and the bottom.
 */
export interface BookArt {
  ground: 'ink' | 'hi' | 'grey' | 'mist';
  /** What is on the cover, for people who edit this file. */
  what: string;
  svg: string;
}

const INK = '#0f1014';
const PAPER = '#fbfbfc';
const GREY = '#b9bcc8';
const DARK = '#3a3d48';
const HI = '#ffe500';

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/** Keyed by the story, or by the first episode of a serial. */
export const BOOK_ART: Readonly<Record<string, BookArt>> = {
  'kawari-ni-ayamarimasu-01': {
    ground: 'ink',
    what: '四十五度のおじぎ',
    svg: `<path d="M118 306V190L58 130" stroke="${PAPER}" stroke-width="42" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M76 142 60 206" stroke="${GREY}" stroke-width="15" stroke-linecap="round"/>
      <circle cx="29" cy="101" r="25" fill="${HI}"/>
      <path d="M118 62V136M118 190 82 154" stroke="${HI}" stroke-width="2.5" stroke-dasharray="2 7" stroke-linecap="round"/>
      <path d="M118 92A98 98 0 0 0 70 105" stroke="${HI}" stroke-width="2.5" fill="none"/>`,
  },
  'shuuten-no-wasuremono-01': {
    ground: 'ink',
    what: '左の手袋と、忘れものの札',
    svg: `<g transform="rotate(-9 70 180)">
        <path d="M38 252V172Q22 160 12 142 6 128 17 124 27 121 34 133L43 145V88Q43 77 52 77 61 77 61 88V72Q61 61 70 61 79 61 79 72V80Q79 70 88 70 97 70 97 81V98Q98 90 106 90 114 91 114 101V178Q114 196 106 208V252Z" fill="${PAPER}"/>
        <path d="M61 88V134M79 80V134M97 98V136" stroke="${GREY}" stroke-width="3" stroke-linecap="round"/>
        <path d="M36 226H108M36 239H108" stroke="${GREY}" stroke-width="4"/>
      </g>
      <path d="M112 226Q142 214 142 236" stroke="${PAPER}" stroke-width="2.5" fill="none"/>
      <g transform="rotate(12 146 262)"><path d="M126 244 136 232H156L166 244V312H126Z" fill="${HI}"/><circle cx="146" cy="243" r="4" fill="${INK}"/><path d="M134 262H158M134 273H158M134 284H150" stroke="${INK}" stroke-width="3"/></g>`,
  },
  'fuzaihyou-no-ura': {
    ground: 'grey',
    what: 'ドアの郵便受けにはさまった、不在票',
    svg: `<path d="M0 44H138V300H0Z" fill="${DARK}"/>
      <circle cx="119" cy="178" r="9" fill="${GREY}"/>
      <circle cx="66" cy="84" r="5" fill="${INK}"/>
      <rect x="20" y="142" width="80" height="15" rx="3" fill="${INK}"/>
      <path d="M30 150H90V240L66 262H30Z" fill="${PAPER}"/>
      <path d="M90 240H66V262Z" fill="${HI}"/>
      <path d="M40 172H80M40 186H80M40 200H64" stroke="${GREY}" stroke-width="4"/>`,
  },
  'goban-wo-tobashite': {
    ground: 'hi',
    what: '六つの確認のはんこ。五番だけ、押されていない',
    svg: range(6)
      .map((i) => {
        const [x, y] = [40 + (i % 2) * 60, 108 + Math.floor(i / 2) * 66];
        return i === 4
          ? `<circle cx="${x}" cy="${y}" r="23" fill="none" stroke="${INK}" stroke-width="2.5" stroke-dasharray="5 6"/>`
          : `<circle cx="${x}" cy="${y}" r="25" fill="${INK}"/><path d="${['M-10-4H10M-10 6H10', 'M-10-8V10M0-8V10M10-8V10', 'M0-11V11M-11 0H11', 'M-9-9H9V9H-9ZM-9 0H9', '', 'M0-11-10 9M0-11 10 9M-6 2H6'][i]}" transform="translate(${x} ${y}) rotate(${(i * 37) % 23 - 11})" stroke="${HI}" stroke-width="3.5" fill="none"/>`;
      })
      .join(''),
  },
  'kaitai-mae-no-chouritsu': {
    ground: 'mist',
    what: '壁がピアノの鍵盤になった家',
    svg: `<path d="M-6 170 72 104 150 170Z" fill="${INK}"/>
      <path d="M8 170H136V300H8Z" fill="${PAPER}"/>
      <path d="M72.5 170H90.5V300H72.5Z" fill="${HI}"/>
      ${range(6).map((i) => `<path d="M${26.3 + i * 18.3} 170V300" stroke="${INK}" stroke-width="2"/>`).join('')}
      ${[0, 1, 3, 4, 5].map((i) => `<path d="M${20.8 + i * 18.3} 170h11v72h-11Z" fill="${INK}"/>`).join('')}`,
  },
  'kanpai-no-mae-ni-sanpun': {
    ground: 'mist',
    what: 'グラスの中の、三分',
    svg: `<path d="M72 206V272M36 276H108" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
      <circle cx="72" cy="146" r="58" fill="${PAPER}"/>
      <path d="M14 146A58 58 0 0 0 130 146Z" fill="${HI}"/>
      <circle cx="72" cy="146" r="58" fill="none" stroke="${INK}" stroke-width="7"/>
      <path d="M72 146V104M72 146 87 100" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
      <circle cx="72" cy="146" r="6" fill="${INK}"/>
      <circle cx="48" cy="172" r="4" fill="${PAPER}"/><circle cx="92" cy="182" r="5" fill="${PAPER}"/><circle cx="70" cy="190" r="3" fill="${PAPER}"/>`,
  },
  'keshita-kadouka': {
    ground: 'ink',
    what: '「消」に合わせた、コンロのつまみ',
    svg: `<circle cx="76" cy="206" r="62" fill="${DARK}"/>
      <circle cx="76" cy="206" r="46" fill="${GREY}"/>
      <rect x="65" y="154" width="22" height="104" rx="11" fill="${PAPER}"/>
      <path d="M76 162V196" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
      ${range(6).map((i) => `<circle cx="76" cy="126" r="${i ? 3 : 7}" fill="${i ? GREY : HI}" transform="rotate(${-i * 18} 76 206)"/>`).join('')}`,
  },
  'nijuuyojikan-eigyou': {
    ground: 'grey',
    what: '夜の店で回っている、乾燥機の丸い窓',
    svg: `<rect x="8" y="122" width="132" height="190" rx="10" fill="${PAPER}"/>
      <path d="M8 152H140" stroke="${GREY}" stroke-width="3"/>
      <circle cx="28" cy="137" r="5" fill="${INK}"/><path d="M92 137H124" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
      <circle cx="74" cy="220" r="54" fill="${INK}"/><circle cx="74" cy="220" r="41" fill="${HI}"/>
      <path d="M35 232Q50 208 66 226T98 214 113 230A41 41 0 0 1 35 232Z" fill="${INK}"/>
      <path d="M52 200Q62 184 80 190L88 204 70 212Z" fill="${PAPER}"/>`,
  },
  'yoku-aru-goshitsumon': {
    ground: 'mist',
    what: '頭にボタンのある、見守りスピーカー',
    svg: `<rect x="56" y="122" width="32" height="20" rx="8" fill="${HI}" stroke="${INK}" stroke-width="5"/>
      <path d="M16 262V194A56 56 0 0 1 128 194V262Q128 274 116 274H28Q16 274 16 262Z" fill="${INK}"/>
      ${range(20).map((i) => `<circle cx="${42 + (i % 5) * 15}" cy="${186 + Math.floor(i / 5) * 15}" r="4" fill="${i === 13 ? HI : DARK}"/>`).join('')}
      <path d="M46 104Q72 84 98 104M34 88Q72 58 110 88" stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  },
  'tonari-no-wifi': {
    ground: 'ink',
    what: '電波の印。その下に、となりあう窓',
    svg: `<path d="M20 128Q72 74 124 128" stroke="${HI}" stroke-width="13" fill="none" stroke-linecap="round"/>
      <path d="M41 150Q72 119 103 150" stroke="${HI}" stroke-width="13" fill="none" stroke-linecap="round"/>
      <circle cx="72" cy="174" r="10" fill="${HI}"/>
      <path d="M8 206H136V306H8Z" fill="${GREY}"/>
      ${range(6).map((i) => `<rect x="${20 + (i % 3) * 38}" y="${218 + Math.floor(i / 3) * 42}" width="28" height="28" fill="${i === 1 ? DARK : PAPER}"/>`).join('')}`,
  },
  'jimaku-wa-jidou': {
    ground: 'grey',
    what: '古い引き戸と、その下に出た字幕',
    svg: `<g transform="translate(0 -22)"><path d="M14 116H130V276H14Z" fill="${INK}"/>
      <path d="M22 124H70V268H22Z" fill="${PAPER}"/><path d="M76 124H122V268H76Z" fill="${PAPER}" transform="rotate(2.5 99 196)"/>
      <path d="M22 160H70M22 196H70M22 232H70M46 124V268" stroke="${INK}" stroke-width="3"/>
      <path d="M76 160H122M76 196H122M76 232H122M99 124V268" stroke="${INK}" stroke-width="3" transform="rotate(2.5 99 196)"/>
      <rect x="8" y="284" width="128" height="30" rx="6" fill="${INK}"/>
      <path d="M24 299H56M70 299H120" stroke="${HI}" stroke-width="8" stroke-linecap="round"/></g>`,
  },
  'douzo-goyukkuri': {
    ground: 'ink',
    what: '暗い居間で、二本の懐中電灯が照らす、にせもののりんご',
    svg: `<path d="M-10 60 96 168 60 236-10 190Z" fill="${DARK}"/><path d="M-10 306 60 236 104 214 60 320Z" fill="${DARK}"/>
      <path d="M150 300 112 236 60 232 70 320Z" fill="${DARK}"/>
      <circle cx="78" cy="204" r="50" fill="${HI}"/>
      <path d="M78 176Q58 160 46 180 36 204 54 230 64 242 78 236 92 242 102 230 120 204 110 180 98 160 78 176Z" fill="${PAPER}"/>
      <path d="M78 176Q76 162 84 154" stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M100 176 124 158" stroke="${GREY}" stroke-width="2.5"/><g transform="rotate(20 130 160)"><path d="M118 150H146V172H118L112 161Z" fill="${GREY}"/><circle cx="118" cy="161" r="2.5" fill="${INK}"/></g>`,
  },
  'hoshi-hitotsu': {
    ground: 'mist',
    what: 'ぐらぐらのいすの上の、星が1つ',
    svg: `<path d="M72 60 87 96 126 99 96 124 106 162 72 141 38 162 48 124 18 99 57 96Z" fill="${HI}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
      <g transform="rotate(-7 72 240)"><path d="M20 182H124V200H20Z" fill="${INK}"/><path d="M34 200 26 290M110 200 118 278M52 200V262M92 200V262" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M30 244H114" stroke="${INK}" stroke-width="6"/></g>
      <path d="M6 296H140" stroke="${GREY}" stroke-width="6" stroke-linecap="round"/><path d="M8 262Q2 274 8 286M132 254Q140 266 134 280" stroke="${INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`,
  },
  'matsutake-no-basho': {
    ground: 'ink',
    what: 'シダの上に、松茸が五本。一本だけ黄色い',
    svg: `${range(3).map((i) => `<path d="M${10 + i * 6} ${288 - i * 34}Q74 ${262 - i * 40} 140 ${280 - i * 30}" stroke="${GREY}" stroke-width="4" fill="none"/>${range(9).map((k) => `<path d="M${22 + i * 5 + k * 13} ${279 - i * 36 - Math.round(Math.sin((k / 8) * 3.14) * 12)}l-9 -20M${22 + i * 5 + k * 13} ${279 - i * 36 - Math.round(Math.sin((k / 8) * 3.14) * 12)}l-6 19" stroke="${GREY}" stroke-width="5" stroke-linecap="round"/>`).join('')}`).join('')}
      ${[[36, 118, -14, PAPER], [74, 98, 4, PAPER], [108, 126, 16, PAPER], [46, 196, -8, PAPER], [94, 206, 10, HI]].map(([x, y, turn, f]) => `<g transform="translate(${x} ${y}) rotate(${turn})"><path d="M-11 8Q-15 46 -9 66 0 74 9 66 15 46 11 8Z" fill="${f}" stroke="${INK}" stroke-width="4"/><path d="M-27 10Q-28 -26 0 -28 28 -26 27 10 0 22 -27 10Z" fill="${f}" stroke="${INK}" stroke-width="4"/><path d="M-15 -8l8 3M2 -17l8 4M7 0l9 -3M-6 6l8 -1M-7 32l5 2M2 46l6 -2" stroke="${INK}" stroke-width="3" stroke-linecap="round"/></g>`).join('')}`,
  },
  'negiri-jizo': {
    ground: 'grey',
    what: '手を合わせるお地蔵さんと、その前の五百円玉',
    svg: `<path d="M22 262V176Q22 138 72 138T122 176V262Z" fill="${PAPER}" stroke="${INK}" stroke-width="5"/><circle cx="72" cy="104" r="40" fill="${PAPER}" stroke="${INK}" stroke-width="5"/>
      <path d="M36 134Q72 160 108 134L116 168Q72 194 28 168Z" fill="${INK}"/>
      <path d="M50 102Q57 108 64 102M80 102Q87 108 94 102M62 122Q72 114 82 122" stroke="${INK}" stroke-width="4.5" fill="none" stroke-linecap="round"/><path d="M105 78Q116 90 108 98Q99 96 105 78Z" fill="${INK}"/>
      <path d="M63 238V196Q72 182 81 196V238Z" fill="${PAPER}" stroke="${INK}" stroke-width="4.5"/><path d="M72 192V238" stroke="${INK}" stroke-width="3"/>
      <path d="M0 262H200V300H0Z" fill="${INK}"/><circle cx="112" cy="262" r="25" fill="${HI}" stroke="${INK}" stroke-width="5"/><circle cx="112" cy="262" r="16" fill="none" stroke="${INK}" stroke-width="2.5"/>`,
  },
  'sanpun-dake-rainen': {
    ground: 'ink',
    what: '0時3分前と0時を、いっしょに指す駅の時計',
    svg: `<path d="M64 196H80V330H64Z" fill="${GREY}"/><circle cx="72" cy="142" r="62" fill="${PAPER}"/>
      <path d="M72 142 72 80A62 62 0 0 0 52.8 83Z" fill="${HI}"/>
      ${range(12).map((i) => `<path d="M72 88V96" stroke="${INK}" stroke-width="4" transform="rotate(${i * 30} 72 142)"/>`).join('')}
      <path d="M72 142V104" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M72 142 57 94" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
      <circle cx="72" cy="142" r="6" fill="${INK}"/>`,
  },
  'mikan-ga-hitotsu': {
    ground: 'mist',
    what: '空の木箱の前に、みかんが一つ',
    svg: `<path d="M12 128H132V214H12Z" fill="${INK}"/><path d="M22 138H122V204H22Z" fill="${DARK}"/>
      <path d="M8 206H136V262H8Z" fill="${GREY}"/><path d="M8 234H136" stroke="${INK}" stroke-width="3"/>
      <ellipse cx="86" cy="276" rx="31" ry="27" fill="${HI}" stroke="${INK}" stroke-width="5"/>
      <path d="M86 256 78 247M86 256 96 248M86 256V244" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
      ${range(3).map((i) => `<circle cx="${72 + i * 13}" cy="${282 + (i % 2) * 7}" r="2" fill="${INK}"/>`).join('')}`,
  },
  'tantou-fujiwara': {
    ground: 'mist',
    what: '長いレシートと、なす',
    svg: `<path d="M34 48H112V262L105 254 98 262 91 254 84 262 77 254 70 262 63 254 56 262 49 254 41 262 34 254Z" fill="${PAPER}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
      <path d="M46 68H100" stroke="${INK}" stroke-width="7"/>${range(7).map((i) => `<path d="M46 ${90 + i * 18}H${68 + ((i * 7) % 14)}M88 ${90 + i * 18}H100" stroke="${GREY}" stroke-width="5"/>`).join('')}<path d="M46 224H100" stroke="${INK}" stroke-width="5"/>
      <path d="M88 226Q74 262 92 284 116 304 134 276 144 250 122 214Z" fill="${INK}"/><path d="M86 230Q92 206 108 208 124 206 126 222 114 218 108 228 98 222 86 230Z" fill="${HI}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M108 208 112 192" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`,
  },
};
