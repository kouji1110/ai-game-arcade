/**
 * What passed between the two people of each secret, cut like a woodblock on a sheet of 300×400. The page prints the left
 * half in the colour of one person and the right half in that of the other, so a thing has to reach over the middle (x 150).
 * `kn-f` is the thing, `kn-m` its second tone, `kn-d` what is cut away again (`kn-l…`: as a line). The name says what it is, never what is known about it.
 */
export interface Thing {
  /** Under the small print: at most 7 letters. */
  name: string;
  art: string;
}

const line = (d: string, w = 8, c = 'f') => `<path class="kn-l${c}" d="${d}" stroke-width="${w}"/>`;
const dots = (c: string, r: number, ...at: [number, number][]) => at.map(([x, y]) => `<circle class="kn-${c}" cx="${x}" cy="${y}" r="${r}"/>`).join('');

export const THINGS: Record<string, Thing> = {
  boushi: {
    name: '毛糸の帽子',
    art: `<circle class="kn-m" cx="150" cy="92" r="34"/><path class="kn-f" d="M52 262C48 160 92 114 150 114s102 46 98 148z"/><rect class="kn-m" x="38" y="252" width="224" height="62" rx="20"/>
      ${line('M74 206l19 18 19-18 19 18 19-18 19 18 19-18 19 18 19-18M88 166l16 16 16-16 15 16 15-16 15 16 15-16 16 16 16-16', 9, 'd')}${line('M66 266v34M94 266v34M122 266v34M150 266v34M178 266v34M206 266v34M234 266v34', 6, 'd')}`,
  },
  ehagaki: {
    name: '雪の絵はがき',
    art: `<g transform="rotate(-6 150 200)"><rect class="kn-f" x="26" y="112" width="248" height="176"/><rect class="kn-d" x="38" y="124" width="224" height="152"/><path class="kn-m" d="M38 276v-34l60-10 62 12 102-16v48z"/>
      ${line('M84 236V146h118M84 168l40-22M118 146v28M190 146v52', 8)}<path class="kn-f" d="M112 240h122l-14 24h-94z"/>${dots('f', 5, [62, 150], [58, 196], [150, 176], [226, 160], [240, 198], [166, 212], [110, 206], [214, 222], [140, 138])}</g>`,
  },
  nagai: {
    name: '映画の音',
    art: `<circle class="kn-f" cx="150" cy="180" r="112"/><circle class="kn-d" cx="150" cy="180" r="13"/>${dots('d', 29, [150, 118], [209, 161], [186, 230], [114, 230], [91, 161])}<path class="kn-f" d="M150 292c40 0 50 34 100 28v32c-60 8-80-26-120-28z"/>${dots('d', 4, [176, 309], [196, 322], [216, 331], [236, 335])}`,
  },
  binsen: {
    name: '電話の声',
    art: `<path class="kn-f" d="M40 150c0-70 220-70 220 0v26c0 12-8 18-20 18h-26c-12 0-18-8-18-20v-14c-30-10-62-10-92 0v14c0 12-6 20-18 20H60c-12 0-20-6-20-18z"/><path class="kn-m" d="M92 206h116l38 112c4 14-4 24-18 24H72c-14 0-22-10-18-24z"/><circle class="kn-f" cx="150" cy="266" r="47"/><circle class="kn-d" cx="150" cy="266" r="15"/>${dots('d', 6.5, [150, 233], [173, 243], [183, 266], [173, 289], [127, 243], [117, 266], [127, 289])}`,
  },
  juunikai: {
    name: '交換台のひも',
    art: `${dots('m', 17, [58, 96], [104, 96], [150, 96], [196, 96], [242, 96], [58, 148], [104, 148], [150, 148], [196, 148], [242, 148])}${dots('d', 7, [58, 96], [150, 96], [196, 96], [242, 96], [58, 148], [104, 148], [150, 148], [242, 148])}
      ${line('M104 112c0 150 4 214 46 214s46-60 46-162', 11)}<rect class="kn-f" x="92" y="86" width="24" height="54" rx="7"/><rect class="kn-f" x="184" y="138" width="24" height="54" rx="7"/>`,
  },
  uroko: {
    name: '鱈の絵',
    art: `<path class="kn-f" d="M22 206c40-62 122-78 194-24l58-44c-8 40-8 78 2 124l-60-38c-70 52-154 44-194-18z"/><path class="kn-m" d="M104 156l34-44 46 46zM118 250l26 38 32-44z"/><circle class="kn-d" cx="64" cy="196" r="8"/>${line('M92 168c14 24 14 52 0 78', 7, 'd')}
      ${line('M116 182q12 10 0 22M142 176q12 10 0 22M168 180q12 10 0 22M130 206q12 10 0 22M156 202q12 10 0 22M182 200q12 10 0 22', 5, 'd')}${line('M40 222l-6 26', 6)}`,
  },
  mizu: {
    name: '紙のコップ',
    art: `<path class="kn-f" d="M74 130h152l-22 190H96z"/><ellipse class="kn-f" cx="150" cy="130" rx="82" ry="22"/><ellipse class="kn-m" cx="150" cy="132" rx="66" ry="14"/>${line('M88 214h124', 9, 'd')}${line('M92 236h116', 4, 'd')}${line('M122 88c-12-14 12-22 0-38M150 88c-12-14 12-22 0-38M178 88c-12-14 12-22 0-38', 7, 'm')}`,
  },
  tanpa: {
    name: '短波ラジオ',
    art: `${line('M222 148L262 48', 7)}<circle class="kn-f" cx="263" cy="46" r="8"/><rect class="kn-f" x="34" y="146" width="232" height="152" rx="16"/><rect class="kn-d" x="140" y="166" width="108" height="42" rx="4"/>${line('M150 194h88M160 184v10M176 180v14M192 184v10M208 180v14M224 184v10', 4)}<path class="kn-m" d="M197 162h6v50h-6z"/>
      ${line('M54 176h66M54 194h66M54 212h66M54 230h66M54 248h66M54 266h66', 7, 'd')}<circle class="kn-m" cx="168" cy="252" r="22"/><circle class="kn-m" cx="226" cy="252" r="22"/>${line('M168 252l10-14M226 252l-13-10', 5, 'd')}`,
  },
  teppan: {
    name: '鋼板の船',
    art: `<path class="kn-f" d="M18 238h264l-30 60H54z"/><path class="kn-m" d="M32 266h236l-16 32H54z"/><path class="kn-f" d="M196 238v-92h56v92zM210 146v-34h24v34z"/><path class="kn-d" d="M206 160h36v12h-36zM206 184h36v12h-36z"/>
      <path class="kn-m" d="M56 214h120v10H56zM62 196h108v10H62zM72 178h88v10H72z"/>${line('M110 178V96l58 40', 6)}${line('M14 326q17-14 34 0t34 0 34 0 34 0 34 0 34 0 34 0 34 0', 7)}`,
  },
  sode: {
    name: '革の上着',
    art: `<path class="kn-f" d="M104 92l-52 26-32 168 40 10 22-88v104h136V208l22 74 40-12-32-152-52-26-46 26z"/><path class="kn-m" d="M104 92l46 86 46-86-20-8h-52z"/><path class="kn-d" d="M137 84h26l-13 30z"/>${line('M150 178v132', 6, 'd')}${line('M96 236h32M172 236h32', 6, 'd')}${line('M26 264l38 10', 6, 'd')}`,
  },
  yatai: {
    name: '白いバン',
    art: `<path class="kn-f" d="M24 286V172c0-14 8-22 22-22h150c14 0 24 6 32 18l28 44c14 4 20 12 20 26v48z"/><path class="kn-d" d="M44 170h44v40H44zM100 170h44v40h-44zM156 170h38c8 0 12 4 16 10l18 30h-72z"/><path class="kn-m" d="M24 236h252v14H24z"/><circle class="kn-d" cx="82" cy="288" r="32"/><circle class="kn-d" cx="218" cy="288" r="32"/><circle class="kn-m" cx="82" cy="288" r="21"/><circle class="kn-m" cx="218" cy="288" r="21"/><path class="kn-m" d="M56 146l8-26h104l8 26z"/>`,
  },
  tegami: {
    name: '黒い芋',
    art: `<path class="kn-f" d="M54 208c-18-46 14-92 62-88 30 2 44 18 74 14 50-6 78 34 62 78-14 40-58 38-94 34-42-4-88 8-104-38z"/><path class="kn-m" d="M76 298c-6-32 24-48 54-42 26 6 44 0 66 4 34 6 44 38 20 58-22 18-48 8-74 12-32 4-60-2-66-32z"/>${line('M94 160q12-10 24 0M166 172q12-10 24 0M206 196q10-8 20 0M106 206q12-10 24 0', 7, 'd')}${line('M110 288q10-8 20 0M174 296q10-8 20 0', 6, 'd')}`,
  },
  nettsu: {
    name: '四つめの指',
    art: `<path class="kn-f" d="M84 214V112a16 16 0 0 1 32 0v-26a16 16 0 0 1 32 0v-6a16 16 0 0 1 32 0v20a16 16 0 0 1 32 0v140c0 60-28 96-72 96-40 0-58-24-72-54l-30-62c-6-18 16-28 26-14z"/>${line('M116 110v88M148 86v112M180 100v98', 6, 'd')}<path class="kn-m" d="M100 290c40-24 72-18 106-40-4 50-30 86-66 86-20 0-32-22-40-46z"/>`,
  },
  techou: {
    name: '小さな手帳',
    art: `<rect class="kn-m" x="62" y="74" width="188" height="260" rx="10"/><rect class="kn-f" x="50" y="66" width="188" height="260" rx="10"/>${line('M78 124h132M78 160h108M78 196h132M78 232h72', 7, 'd')}${line('M72 292q14-18 28 0t28 0 28 0 28 0 28 0', 7, 'm')}<g transform="rotate(38 214 250)"><rect class="kn-m" x="204" y="176" width="22" height="120"/><path class="kn-f" d="M204 296h22l-11 28z"/></g>`,
  },
  sebiro: {
    name: 'ネクタイ',
    art: `<path class="kn-f" d="M118 62h64l14 40-28 34h-36l-28-34z"/><path class="kn-f" d="M132 142h36l34 142-52 62-52-62z"/>${line('M112 228l68-56M100 278l92-76M122 312l78-64', 13, 'm')}${line('M134 139h32', 6, 'd')}`,
  },
  hoshi: {
    name: '三つの星',
    art: `<path class="kn-f" d="M78 74l10 32 32 10-32 10-10 32-10-32-32-10 32-10zM150 140l13 42 42 13-42 13-13 42-13-42-42-13 42-13zM232 86l8 26 26 8-26 8-8 26-8-26-26-8 26-8z"/><path class="kn-m" d="M60 312h180c-14 26-40 36-90 36s-76-10-90-36z"/>${line('M150 312v-46', 6, 'm')}${line('M22 336h30M248 336h30', 7)}`,
  },
  hitotsu: {
    name: 'ごまのパン',
    art: `<path class="kn-f" fill-rule="evenodd" d="M150 82a118 118 0 1 0 .1 0zM150 148a52 52 0 1 1-.1 0z"/>${line('M88 118q34 12 42 40M212 118q-34 12-42 40M56 236q36-14 50 2M244 236q-36-14-50 2M120 302q6-36 30-46', 7, 'm')}
      ${dots('d', 5, [100, 104], [150, 100], [196, 108], [62, 170], [84, 156], [66, 212], [92, 196], [86, 266], [110, 280], [150, 296], [168, 276], [204, 280], [222, 250], [240, 200], [216, 190], [236, 160], [140, 124], [170, 128], [88, 236], [214, 226])}`,
  },
  mimi: {
    name: 'くまの耳',
    art: `<circle class="kn-f" cx="76" cy="112" r="38"/><circle class="kn-m" cx="76" cy="112" r="18"/><circle class="kn-f" cx="150" cy="196" r="104"/>${line('M204 106l12 12M216 100l8 18M194 98l10 14', 6, 'm')}<g transform="rotate(24 248 306)"><circle class="kn-f" cx="248" cy="306" r="36"/><circle class="kn-m" cx="248" cy="306" r="17"/></g><circle class="kn-d" cx="112" cy="180" r="11"/><circle class="kn-d" cx="188" cy="180" r="11"/><ellipse class="kn-m" cx="150" cy="230" rx="42" ry="34"/><ellipse class="kn-d" cx="150" cy="214" rx="16" ry="11"/>${line('M150 224v16M134 246q16 12 32 0', 6, 'd')}`,
  },
  ikiteiru: {
    name: '白い背広',
    art: `<path class="kn-f" d="M106 84L38 116 26 330h62l8-128v144h108V202l8 128h62l-12-214-68-32-44 24z"/><path class="kn-m" d="M118 80h64l-32 118z"/><path class="kn-d" d="M150 104l-14 14 8 12-8 52 14 22 14-22-8-52 8-12z"/>${line('M106 86l-10 46 22 8-10 18 42 58 42-58-10-18 22-8-10-46', 6, 'd')}${line('M150 218v126M186 180h22', 6, 'd')}${dots('d', 6, [162, 240], [162, 278])}`,
  },
  maru: {
    name: '帳面の丸',
    art: `<path class="kn-f" d="M24 96c50-18 96-14 126 10 30-24 76-28 126-10v216c-50-16-96-12-126 10-30-22-76-26-126-10z"/>${line('M150 108v212', 6, 'd')}${line('M46 140h76M46 176h58M46 212h76M46 248h50M206 140h48M206 248h48M206 284h40', 7, 'd')}<circle class="kn-lm" cx="152" cy="194" r="48" stroke-width="13"/>`,
  },
  nichiyou: {
    name: '中古の車',
    art: `<path class="kn-f" d="M18 272v-46c0-12 8-20 22-22l36-6 34-50c6-8 12-12 24-12h62c12 0 20 4 28 14l36 48c16 4 24 12 24 28v46z"/><path class="kn-d" d="M100 196l22-34c4-6 8-8 14-8h12v42zM160 154h30c8 0 12 2 18 10l24 32h-72z"/><path class="kn-m" d="M18 236h266v12H18z"/><circle class="kn-d" cx="80" cy="274" r="32"/><circle class="kn-d" cx="222" cy="274" r="32"/><circle class="kn-m" cx="80" cy="274" r="20"/><circle class="kn-m" cx="222" cy="274" r="20"/>${line('M112 134l-10-30h92l-10 30', 6, 'm')}`,
  },
  'gakkou-no-umi': {
    name: '縫った布',
    art: `<path class="kn-f" d="M30 84h240v220q-20 18-40 0t-40 0-40 0-40 0-40 0-40 0z"/>${line('M48 132q17-16 34 0t34 0 34 0 34 0 34 0 34 0M48 186q17-16 34 0t34 0 34 0 34 0 34 0 34 0M48 240q17-16 34 0t34 0 34 0 34 0 34 0 34 0', 8, 'm')}<path class="kn-ld" d="M150 78v244" stroke-width="5"/>${line('M138 100l24 12M138 130l24 12M138 160l24 12M138 190l24 12M138 220l24 12M138 250l24 12M138 280l24 12', 6, 'd')}`,
  },
  haitatsu: {
    name: '海のびん',
    art: `<path class="kn-m" d="M124 52h52v34h-52z"/><path class="kn-f" d="M118 84h64v38c40 14 56 36 56 72v122c0 18-10 28-28 28H90c-18 0-28-10-28-28V194c0-36 16-58 56-72z"/><path class="kn-m" d="M76 226q18-18 37 0t37 0 37 0 37 0v88c0 10-6 16-16 16H92c-10 0-16-6-16-16z"/>${line('M88 262q15-12 31 0t31 0 31 0 31 0M88 294q15-12 31 0t31 0 31 0 31 0', 6)}${line('M118 98h64', 5, 'd')}`,
  },
  enpitsu: {
    name: '短い鉛筆',
    art: `<g transform="rotate(52 150 200)"><path class="kn-f" d="M122 104h56v150h-56z"/><path class="kn-m" d="M140 104h20v150h-20z"/><path class="kn-f" d="M122 262h56l-28 72z"/><path class="kn-m" d="M141 311h18l-9 23z"/><path class="kn-m" d="M122 78h56v20h-56z"/></g>${line('M22 330q40-26 70-4t62-4 70 0 54-6', 7)}`,
  },
  hashi: {
    name: '運搬橋',
    art: `<path class="kn-f" d="M24 84h252v26H24z"/><path class="kn-f" d="M44 60h12l22 250H22zM244 60h12l22 250h-56z"/>${line('M34 130l34 34-38 44 44 44-46 46M266 130l-34 34 38 44-44 44 46 46', 5, 'd')}${line('M40 97l16-12 16 12 16-12 16 12 16-12 16 12 16-12 16 12 16-12 16 12 16-12 16 12', 4, 'd')}
      ${line('M118 110l10 116M182 110l-10 116M150 110v116', 4)}<rect class="kn-m" x="104" y="226" width="92" height="50"/><path class="kn-f" d="M98 216h104v14H98zM98 272h104v12H98z"/><path class="kn-d" d="M116 240h18v20h-18zM141 240h18v20h-18zM166 240h18v20h-18z"/>${line('M8 326q18-14 36 0t36 0 36 0 36 0 36 0 36 0 36 0 36 0', 7, 'm')}`,
  },
  isu: {
    name: '交換室の椅子',
    art: `<path class="kn-f" d="M88 58h124c12 0 18 8 16 20l-14 78H86L72 78c-2-12 4-20 16-20z"/><path class="kn-d" d="M104 78h92l-10 58h-72z"/><path class="kn-m" d="M118 90h64l-6 34h-52z"/><path class="kn-f" d="M138 156h24v38h-24zM62 194h176c10 0 14 8 12 16l-4 14H54l-4-14c-2-8 2-16 12-16z"/><path class="kn-m" d="M136 224h28v60h-28z"/>
      ${line('M150 284L62 322M150 284l88 38M150 284v46', 13)}${dots('m', 11, [60, 332], [240, 332], [150, 340])}`,
  },
  sakkaa: {
    name: 'サッカーの玉',
    art: `<circle class="kn-f" cx="150" cy="200" r="116"/><path class="kn-d" d="M150 152l46 33-18 54h-56l-18-54zM150 88l34 14-34 24-34-24zM258 172l4 40-28 22-14-36zM42 172l-4 40 28 22 14-36zM212 296l-32 14-6-38 32-14zM88 296l32 14 6-38-32-14z"/>
      ${line('M150 126v26M196 185l24 13M178 239l14 22M122 239l-14 22M104 185l-24 13M184 102l44 32 30 38M116 102l-44 32-30 38M262 212l-14 50-36 34M38 212l14 50 36 34M180 310h-60', 5, 'd')}`,
  },
  tsuki: {
    name: '月',
    art: `<circle class="kn-f" cx="150" cy="190" r="118"/>${dots('m', 15, [78, 142], [196, 262])}${dots('m', 9, [116, 112], [236, 226], [232, 160])}<path class="kn-d" d="M62 268c30-24 74-14 70-48-4-26-44-18-40-44 4-22 36-22 56-28v12c-18 6-42 8-42 20 0 16 44 10 44 42 0 42-54 34-76 58z"/>
      <path class="kn-d" d="M168 218l8-74h28l8 74zM172 122h36v16h-36zM178 104h24v14h-24zM190 88l16 14h-32z"/><path class="kn-m" d="M174 162h32l2 16h-36z"/>${line('M214 128l34-12M214 134l38 4M166 128l-14-6', 5, 'd')}`,
  },
  hare: {
    name: 'バスの切符',
    art: `<g transform="rotate(-8 150 200)"><path class="kn-f" d="M66 72h168v36a16 16 0 0 0 0 32v188H66V140a16 16 0 0 0 0-32z"/><path class="kn-d" d="M82 88h136v8H82z"/><circle class="kn-d" cx="150" cy="180" r="38"/><circle class="kn-m" cx="150" cy="180" r="24"/>${line('M150 128v-10M150 242v-10M98 180h-10M212 180h-10M113 143l-7-7M194 224l-7-7M113 217l-7 7M194 136l-7 7', 7, 'd')}
      <path class="kn-m" d="M82 262h136v46H82z"/><path class="kn-d" d="M94 272h112v8H94zM94 288h70v8H94z"/><circle class="kn-d" cx="196" cy="294" r="8"/></g>`,
  },
};
