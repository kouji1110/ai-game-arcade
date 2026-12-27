/** The paper bag and the useless things, as SVG text: the page is built with one, the script changes it. */
import { DUDS, PAPERS } from './bag';

const DARK = '#241f1c';
const CREAM = '#fff3dc';

/** The printed pattern of a paper, on a tile. */
function tile(paper: number, id: string): string {
  const c = PAPERS[paper]!.print;
  return [
    `<pattern id="${id}-print" width="52" height="52" patternUnits="userSpaceOnUse"><circle cx="13" cy="13" r="8" fill="${c}"/><circle cx="39" cy="39" r="8" fill="${c}"/></pattern>`,
    `<pattern id="${id}-print" width="60" height="60" patternUnits="userSpaceOnUse"><path d="M0 0h30v30H0zM30 30h30v30H30z" fill="${c}" opacity=".9"/></pattern>`,
    `<pattern id="${id}-print" width="64" height="32" patternUnits="userSpaceOnUse"><g fill="none" stroke="${c}" stroke-width="4"><path d="M2 32a30 30 0 0 1 60 0M14 32a18 18 0 0 1 36 0M26 32a6 6 0 0 1 12 0M-30 16a30 30 0 0 1 60 0M-18 16a18 18 0 0 1 36 0M34 16a30 30 0 0 1 60 0M46 16a18 18 0 0 1 36 0"/></g></pattern>`,
    `<pattern id="${id}-print" width="44" height="44" patternUnits="userSpaceOnUse" patternTransform="rotate(24)"><path d="M0 0h20v44H0z" fill="${c}"/></pattern>`,
  ][paper]!;
}

/** `full` 0–4: how round its belly is. `shut`: folded over and stapled. `id`: two bags on a page need two, or the hidden one hides the pattern of the other. */
export function bagArt(paper: number, full: number, shut: boolean, id = 'fk'): string {
  const p = PAPERS[paper]!;
  const b = full * 5;
  const body = `M52 128L348 128Q${362 + b} 300 ${340 + b / 2} 470L${60 - b / 2} 470Q${38 - b} 300 52 128z`;
  return `<svg viewBox="0 0 400 500" aria-hidden="true"><defs>${tile(paper, id)}<clipPath id="${id}-body"><path d="${body}"/></clipPath></defs>
<ellipse cx="200" cy="474" rx="${176 + b}" ry="16" fill="#000" opacity=".16"/>
<path d="M138 132C132 18 268 18 262 132" fill="none" stroke="${p.side}" stroke-width="11" stroke-linecap="round"/>
${shut ? '' : `<path d="M52 128L82 96H318L348 128z" fill="${DARK}"/>`}
<path d="${body}" fill="${p.paper}"/>
<g clip-path="url(#${id}-body)"><path d="M0 100h400v400H0z" fill="url(#${id}-print)" opacity=".34"/><path d="M0 100h${58 - b / 2}L${84 - b / 2} 300 ${70 - b / 2} 500H0zM400 100h-${58 - b / 2}L${316 + b / 2} 300 ${330 + b / 2} 500H400z" fill="${p.side}" opacity=".55"/></g>
${shut ? `<path d="M44 112H356L350 172H50z" fill="${p.side}"/><g stroke="#e9e6df" stroke-width="6" stroke-linecap="round"><path d="M96 142h32M184 142h32M272 142h32"/></g>` : `<path d="M52 128H348V146H52z" fill="${p.side}"/><circle cx="138" cy="137" r="6" fill="${CREAM}"/><circle cx="262" cy="137" r="6" fill="${CREAM}"/>`}
<path d="M138 218H262V404H138z" fill="${CREAM}"/><path d="M147 227H253V395H147z" fill="none" stroke="${p.paper}" stroke-width="3"/>
<text x="200" y="300" text-anchor="middle" font-size="84" font-weight="800" font-family="var(--display)" fill="${DARK}">福</text><text x="200" y="382" text-anchor="middle" font-size="84" font-weight="800" font-family="var(--display)" fill="${DARK}">袋</text></svg>`;
}

/** Each thing on a field of 300×260, standing on y=230. */
const THINGS: readonly string[] = [
  // glove, the right one
  `<path d="M104 226V150Q70 132 72 104 84 88 106 118V54q0-16 14-16t14 16V28q0-16 15-16t15 16v24q2-14 15-14t15 15v26q3-10 14-10t13 13v84q0 34-20 58z" fill="#3f7fb0"/><path d="M98 196H200V230H98z" fill="${CREAM}"/><path d="M112 196v34M130 196v34M148 196v34M166 196v34M184 196v34" stroke="#3f7fb0" stroke-width="4"/><path d="M128 108h54M128 128h54" stroke="${CREAM}" stroke-width="8"/>`,
  // key with a blank tag
  `<g transform="rotate(-18 150 130)"><circle cx="86" cy="130" r="42" fill="none" stroke="#b8862b" stroke-width="20"/><path d="M126 120H254V142H126z" fill="#b8862b"/><path d="M206 142h16v26h-16zM234 142h18v36h-18z" fill="#b8862b"/></g><path d="M70 176Q60 206 84 214" fill="none" stroke="${DARK}" stroke-width="3"/><path d="M84 200l64 8-4 34-64-8z" fill="${CREAM}"/><text x="112" y="230" text-anchor="middle" font-size="24" font-weight="700" fill="${DARK}" transform="rotate(7 112 224)">？</text>`,
  // ladle with a hole
  `<path d="M206 20q18-6 22 12l-52 142-22-8z" fill="#8f9aa3"/><path d="M52 148H188Q184 222 120 222T52 148z" fill="#aeb8c0"/><ellipse cx="120" cy="148" rx="68" ry="16" fill="#7d8891"/><circle cx="120" cy="196" r="17" fill="${CREAM}"/><circle cx="120" cy="196" r="17" fill="none" stroke="#7d8891" stroke-width="4"/><path d="M120 218v8M120 236v6" stroke="#6fa8cf" stroke-width="7" stroke-linecap="round"/>`,
  // stone, a little warm
  `<path d="M58 228Q36 172 88 132T206 122T250 228z" fill="#8b867c"/><path d="M88 132Q140 94 206 122L170 158 108 162z" fill="#a8a297"/><g fill="none" stroke="#d9694a" stroke-width="7" stroke-linecap="round"><path d="M112 96q-14-16 0-32t0-32M152 88q-14-16 0-32t0-32M192 96q-14-16 0-32t0-32"/></g>`,
  // the end of an extension cord
  `<path d="M176 160Q250 160 246 208T170 226 60 214" fill="none" stroke="#e9e1cf" stroke-width="16" stroke-linecap="round"/><path d="M60 206l-18-10M58 214H36M60 222l-16 12" stroke="#c77b2d" stroke-width="5" stroke-linecap="round"/><rect x="64" y="104" width="118" height="84" rx="16" fill="#f6efdf"/><rect x="64" y="172" width="118" height="16" rx="8" fill="#d8ceb6"/><g fill="${DARK}"><rect x="84" y="126" width="8" height="28" rx="3"/><rect x="104" y="126" width="8" height="28" rx="3"/><rect x="138" y="126" width="8" height="28" rx="3"/><rect x="158" y="126" width="8" height="28" rx="3"/></g>`,
  // umbrella handle
  `<path d="M176 20V170Q176 226 126 226T76 174" fill="none" stroke="#8a4f28" stroke-width="28" stroke-linecap="round"/><path d="M160 12h32v44h-32z" fill="#c9ccd0"/><path d="M160 12l10 10 8-12 14 8" fill="none" stroke="#8d9298" stroke-width="5"/><path d="M188 60V166" stroke="#b9764a" stroke-width="5"/>`,
  // clock stopped at three
  `<path d="M92 220l-16 14M208 220l16 14" stroke="${DARK}" stroke-width="14" stroke-linecap="round"/><circle cx="150" cy="138" r="92" fill="#2b6a63"/><circle cx="150" cy="138" r="74" fill="${CREAM}"/><path d="M150 138V84M150 138H194" stroke="${DARK}" stroke-width="10" stroke-linecap="round"/><g fill="${DARK}"><circle cx="150" cy="74" r="5"/><circle cx="214" cy="138" r="5"/><circle cx="150" cy="202" r="5"/><circle cx="86" cy="138" r="5"/></g><path d="M212 40q18-6 20-24M232 58q16 0 24-12" stroke="#b9b2a4" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  // eraser crumbs rolled into a ball
  `<path d="M150 116Q222 112 224 174T150 230 78 178 150 116z" fill="#6d6a72"/><g stroke="#8f8c95" stroke-width="7" stroke-linecap="round" fill="none"><path d="M112 150q18-14 36-6M170 150q22 6 28 24M104 184q20 14 44 6M164 200q18 2 34-10M138 170q12 6 24-2"/></g><rect x="196" y="196" width="62" height="34" rx="6" fill="${CREAM}"/><rect x="222" y="196" width="36" height="34" fill="#3f7fb0"/><g fill="#8f8c95"><circle cx="54" cy="224" r="6"/><circle cx="70" cy="214" r="4"/></g>`,
  // carved bear, probably
  `<path d="M52 228V176Q48 118 104 116L128 82q-4-24 14-26l14 14h22l14-14q16 4 12 26 12 22 0 46 34 34 28 100h-38l-8-46h-62l-8 46z" fill="#6b3f22"/><path d="M52 176Q56 128 104 116M110 150l20 30M150 146l10 32M186 140l12 40" stroke="#4a2a15" stroke-width="5" fill="none"/><circle cx="146" cy="98" r="5" fill="${CREAM}"/><circle cx="184" cy="98" r="5" fill="${CREAM}"/><path d="M148 122h38" stroke="${CREAM}" stroke-width="7"/><path d="M165 104v8" stroke="#2c180b" stroke-width="12" stroke-linecap="round"/>`,
  // soy sauce fish
  `<path d="M54 158Q92 96 170 118L214 92 236 116 212 158 238 200 214 224 170 196Q92 220 54 158z" fill="#f6efdf" opacity=".95"/><path d="M62 166Q130 172 206 166L212 158 238 200 214 224 170 196Q98 216 62 166z" fill="#4a2415"/><rect x="26" y="142" width="34" height="32" rx="6" fill="#cf3f2b"/><circle cx="98" cy="146" r="7" fill="${DARK}"/><path d="M128 130q14 28 0 56" stroke="#d8ceb6" stroke-width="5" fill="none"/>`,
  // a photograph of nobody one knows
  `<g transform="rotate(-5 150 130)"><path d="M34 42H266V222H34z" fill="${CREAM}"/><path d="M48 56H252V192H48z" fill="#a9c6d6"/><path d="M48 150H252V192H48z" fill="#6f9a63"/><g><path d="M66 192v-34q18-18 36 0v34zM110 192v-50q18-18 36 0v50zM154 192v-28q18-18 36 0v28zM198 192v-44q18-18 36 0v44z" fill="#3d4d7c"/><path d="M110 192v-50q18-18 36 0v50z" fill="#b8472f"/><path d="M198 192v-44q18-18 36 0v44z" fill="#c99632"/><g fill="#e8b791"><circle cx="84" cy="136" r="15"/><circle cx="128" cy="120" r="15"/><circle cx="172" cy="142" r="15"/><circle cx="216" cy="126" r="15"/></g><g fill="none" stroke="${DARK}" stroke-width="3" stroke-linecap="round"><path d="M77 138q7 8 14 0M121 122q7 8 14 0M165 144q7 8 14 0M209 128q7 8 14 0"/></g></g></g>`,
  // left rubber boot
  `<path d="M176 24V196Q176 228 144 228H62Q34 228 40 200 48 172 92 164V24z" fill="#e0b021"/><path d="M92 24H176V46H92z" fill="#b98a10"/><path d="M40 208H176V228H40z" fill="#8f6a0b"/><text x="134" y="128" text-anchor="middle" font-size="42" font-weight="700" fill="${DARK}">左</text>`,
  // one screw left over, and the shelf it came from, leaning
  `<path d="M196 36L286 50 258 228 168 214z" fill="none" stroke="#b9764a" stroke-width="13" stroke-linejoin="round"/><path d="M184 112l88 14M176 160l88 14" stroke="#b9764a" stroke-width="11"/><path d="M196 104l6-34 20 3-5 34zM226 109l5-26 18 3-4 26z" fill="#3f7fb0"/><path d="M46 60q48-34 96 0v16H46z" fill="#aeb8c0"/><path d="M80 38l28 22M108 38L80 60" stroke="${DARK}" stroke-width="7" stroke-linecap="round"/><path d="M78 76h32v118l-16 34-16-34z" fill="#8f9aa3"/><path d="M72 104l44-14M72 130l44-14M72 156l44-14M72 182l44-14" stroke="#5f6a73" stroke-width="8" stroke-linecap="round"/>`,
  // a lid without its box
  `<path d="M36 176L84 74H254L276 176z" fill="#3a8f86"/><path d="M36 176H276V200Q276 214 262 214H50Q36 214 36 200z" fill="#2a6b64"/><path d="M66 164L98 88H242L254 164z" fill="none" stroke="#8fd0c6" stroke-width="6"/><path d="M130 110h70M122 134h84" stroke="#8fd0c6" stroke-width="6" stroke-linecap="round"/><path d="M8 178h28v26H22q-14 0-14-14zM276 178h18v12q0 14-14 14h-4z" fill="#e4573d"/>`,
  // one piece of sky
  `<path d="M70 66H124Q108 24 146 22T170 66H226V120Q272 104 272 142T226 166V222H170Q184 184 148 184T124 222H70V166Q28 180 28 144T70 120z" fill="#4f9fd6"/><path d="M96 128q4-18 22-14 10-20 30-8 22-8 26 12 18 0 14 16H98q-6 0-2-6z" fill="${CREAM}"/>`,
  // a coupon long past its day
  `<g transform="rotate(-6 150 140)"><path d="M26 82H274V122a18 18 0 0 0 0 36V200H26V158a18 18 0 0 0 0-36z" fill="#f2c0ab"/><path d="M196 88V194" stroke="${DARK}" stroke-width="4" stroke-dasharray="7 9"/><text x="112" y="152" text-anchor="middle" font-size="50" font-weight="800" fill="#b3271a">10円</text><text x="112" y="186" text-anchor="middle" font-size="24" font-weight="700" fill="${DARK}">引き</text><text x="230" y="134" text-anchor="middle" font-size="16.5" font-weight="700" fill="${DARK}">平成9年</text><text x="230" y="160" text-anchor="middle" font-size="16.5" font-weight="700" fill="${DARK}">まで</text><path d="M26 200l34-6-20 24z" fill="#cf957f"/></g>`,
];

/** The useless thing, kept the better the more hands it went through. */
export function dudArt(id: number, care: number): string {
  const label = care >= 1 ? `<g transform="translate(214 58)"><path d="M0 0L-34 26" stroke="${DARK}" stroke-width="3"/><path d="M0-16h58v36H0l-12-18z" fill="#f2b84b"/><circle cx="2" cy="2" r="4" fill="${DARK}"/><path d="M16-4h32M16 6h22" stroke="${DARK}" stroke-width="4"/></g>` : '';
  const bow = care >= 2 ? `<g transform="translate(150 196)" fill="#cf3f2b"><path d="M0 0C-50-40-74-20-66 4S-30 20 0 0zM0 0C50-40 74-20 66 4S30 20 0 0z"/><path d="M-6 2l-26 44 22-4 12-34zM6 2l26 44-22-4-12-34z"/><circle r="12" fill="#a83020"/></g>` : '';
  const box = care >= 3 ? `<path d="M20 214H280V262H20z" fill="#d9b27c"/><path d="M20 214H280V226H20z" fill="#efd2a2"/><path d="M34 244h70M190 250h60" stroke="#c0965c" stroke-width="3"/>` : '';
  const sign = care >= 4 ? `<g transform="translate(246 150)"><path d="M10 40V100" stroke="#8a4f28" stroke-width="9"/><path d="M-26-34H46V46H-26z" fill="${CREAM}" stroke="#8a4f28" stroke-width="6"/><text x="10" y="-2" text-anchor="middle" font-size="30" font-weight="700" fill="${DARK}">家</text><text x="10" y="34" text-anchor="middle" font-size="30" font-weight="700" fill="${DARK}">宝</text></g>` : '';
  return `<svg viewBox="0 0 300 264" role="img" aria-label="${DUDS[id]!.name}"><ellipse cx="150" cy="232" rx="120" ry="10" fill="#000" opacity=".14"/>${THINGS[id]}${bow}${label}${box}${sign}</svg>`;
}
