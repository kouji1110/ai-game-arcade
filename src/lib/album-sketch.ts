/**
 * What stands in an empty frame of アルバム (/games/album/): a sketch of the picture that is wanted, one line of one thickness
 * (`currentColor`, the ink of the frame), 160 × 100. `f` is filled with the ink, `p` with the ground of the frame.
 */
type At = readonly [number, number];
const n = (v: number) => Number(v.toFixed(1));

/** A head with a face: `eyes` ・ open, ︶ shut, × none of it. */
const head = ([x, y]: At, r: number, eyes: 'open' | 'shut' | 'back' = 'open', mouth = 'smile') => {
  const e = r * 0.38;
  const face = {
    open: `<path class="f" d="${[-e, e].map((d) => `M${n(x + d - 2)} ${n(y - 1)}a2 2.6 0 1 0 4 0a2 2.6 0 1 0-4 0`).join('')}"/>`,
    shut: `<path d="${[-e, e].map((d) => `M${n(x + d - 2.4)} ${n(y - 1.6)}q2.400 2.600 4.800 0`).join('')}"/>`,
    back: `<path d="M${n(x - r * 0.6)} ${n(y - r * 0.2)}q${n(r * 0.6)} ${n(-r * 0.7)} ${n(r * 1.2)} 0M${n(x - r * 0.5)} ${n(y + r * 0.25)}q${n(r * 0.5)} ${n(-r * 0.5)} ${n(r)} 0"/>`,
  }[eyes];
  const lips = { smile: `<path d="M${n(x - r * 0.35)} ${n(y + r * 0.36)}q${n(r * 0.35)} ${n(r * 0.38)} ${n(r * 0.7)} 0"/>`, flat: `<path d="M${n(x - r * 0.3)} ${n(y + r * 0.45)}h${n(r * 0.6)}"/>`, big: `<ellipse class="f" cx="${x}" cy="${n(y + r * 0.42)}" rx="${n(r * 0.3)}" ry="${n(r * 0.36)}"/>`, none: '' }[mouth] ?? '';
  return `<circle class="p" cx="${x}" cy="${y}" r="${r}"/>${face}${eyes === 'back' ? '' : lips}`;
};
/** Shoulders down to `foot`. */
const body = ([x, y]: At, r: number, foot: number, w = r * 1.35) => `<path class="p" d="M${n(x - w)} ${foot}V${n(y + r + w * 0.75)}q0-${n(w * 0.75)} ${n(w)}-${n(w * 0.75)}t${n(w)} ${n(w * 0.75)}V${foot}"/>`;
const person = (at: At, r: number, foot: number, eyes?: 'open' | 'shut' | 'back', mouth?: string) => body(at, r, foot) + head(at, r, eyes, mouth);

const pigeon = (x: number, y: number, more = '') =>
  `<g transform="translate(${x} ${y})"><path class="p" d="M-15-7Q-9-17 2-15Q3-25 10-25Q17-25 16-17Q17-4 3-3Q-6-2-20-7z"/><circle class="f" cx="11.500" cy="-19.500" r="1.400"/><path d="M16-19l5 2-5 1.500M-1-3v6h4M5-3v6h4M-9-8q6 3 11-2"/>${more}</g>`;
const fish = (x: number, y: number, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r})"><path class="p" d="M-9 0Q-2-7 8 0Q-2 7-9 0l-6-5v10z"/><circle class="f" cx="3.500" cy="-1" r="1"/></g>`;
const legs = (x: number, y: number) => `<path class="p" d="M${x - 9} ${y}q-1-20-8-34q-3-6 3-7q5 0 7 6l7 22l7-22q2-6 7-6q6 1 3 7q-7 14-8 34z"/>`;

export const SKETCHES: Readonly<Record<string, string>> = {
  zenin: `${person([40, 40], 11, 100)}${person([119, 38], 11, 100)}${person([80, 34], 12, 100)}${person([60, 62], 9, 100)}${person([100, 63], 9, 100)}<path d="M70 27q10-8 20 0M30 33q9-9 20 0"/>`,
  yatta: `<path class="f" d="M44 60Q36 10 80 10t36 50q-2 12-6 14l-4-36H54l-4 36q-5-3-6-14z"/><path class="p" d="M52 44q0-10 2-14h52q2 4 2 14v14q-2 32-28 32T52 58z"/><path class="f" d="M53 28l4 9 3-4 5 7 4-9 5 3 4-6 6 10 3-8 6 6 3-7 5 4 6-8V22H53z"/><path d="M60 49q5-5 11-3M89 46q6-2 11 3M72 77q8-6 16 0"/><circle class="f" cx="67" cy="56" r="2.600"/><circle class="f" cx="93" cy="56" r="2.600"/><path d="M121 30l5-6M124 40h8M116 22l1-8"/>`,
  hato: `<path d="M20 90V10h120v80M20 20h120M20 10v80M44 20v70M116 20v70M8 90h144"/><path d="M68 15h24"/>${pigeon(52, 87)}${pigeon(84, 87, '<path d="M-6-9h15l-3 9h-9zM-4-9q5-8 11 0"/>')}${pigeon(113, 87)}`,
  onaji: `<path d="M18 86h124M30 86q0 7 9 7h82q9 0 9-7"/><path class="p" d="M38 86L48 52q2-6 9-4l54 13q7 2 7 9l2 16z"/><path d="M45 64l71 14M50 50q3 12 9 3q3 14 10 3q4 12 11 3q4 12 11 3q4 10 10 3"/><path class="p" d="M132 84q-9-4-8-11 4-6 10-2 7-2 8 4-1 7-10 9z"/><path d="M128 71l-3-5M133 70l2-6M62 38q-4-6 0-12M80 40q-4-6 0-12M98 44q-4-6 0-12"/>`,
  juunen: `<path d="M8 90h144"/>${([[22, 72, 6], [42, 65, 7], [64, 56, 8], [88, 46, 9], [114, 34, 10]] as const).map(([x, y, r]) => person([x, y], r, 90)).join('')}${person([140, 52], 8.5, 90, 'shut')}<path d="M16 58L112 14m-9-2l9 2-4 8"/>`,
  sento: `<path d="M10 62V22Q80-8 150 22v40M10 62h140M48 38q12-22 32-22t32 22M66 38l14-20 14 20"/>${legs(36, 88)}${legs(80, 92)}${legs(122, 88)}<path d="M8 90h14M52 94h14M96 94h12M138 90h14"/><rect class="p" x="94" y="72" width="17" height="10" rx="4"/><circle cx="112" cy="66" r="2.500"/><circle cx="118" cy="60" r="3.500"/><path d="M92 74h-7M92 79h-5"/>`,
  dare: `<path class="p" d="M44 46q0-38 36-38t36 38q0 46-36 46T44 46z"/><path class="f" d="M44 42Q46 6 80 6t36 36Q104 22 80 24T44 42z"/><path d="M52 74q8-7 18 0q-9 7-18 0z"/><circle class="f" cx="61" cy="74" r="3"/><path d="M100 34q8-7 18 0q-9 7-18 0z"/><circle class="f" cx="109" cy="34" r="3"/><path d="M84 81q9-6 16-4M62 40q8 1 14-4"/><path class="p" d="M66 50q12-9 26-2q-4 11-15 11t-11-9zM66 50q12 4 26-2"/><path d="M99 52q9 3 6 10q-3 5-10 3"/>`,
  shichinin: `<path d="M6 88h148"/>${person([20, 36], 9, 88)}${[44, 60, 76, 92, 108, 124, 140].map((x, i) => person([x, 62 + (i % 3) * 3], 6, 88, 'open', i % 2 ? 'big' : 'smile')).join('')}<path d="M30 66l8 10M20 24V10h17l-5 5 5 5H20"/>`,
  yomenai: `<path class="p" d="M34 10h60v54H34z"/><path style="stroke-width:5" d="M46 24q14-9 13 5t-14 14q20-15 23 6t13-6q-22 0-8-16t12 14M45 53q22 6 38-4"/><path d="M94 10L34 64M46 64q-8 14 2 20M82 64q-6 12 4 20M64 40Q120 60 150 96M118 22q5-7 11 0 6-5 9 2M12 30q4-5 8 0 5-4 8 1"/>`,
  kin: `<ellipse class="p" cx="80" cy="52" rx="60" ry="38"/><ellipse cx="80" cy="50" rx="36" ry="21"/><path class="au" d="M58 17l12 16-9 13 17 8-5 17 8 19M70 33l25-4 10-13M78 54l24 5 36-9M61 46L22 58"/>`,
  aruita: `<path d="M8 88h144M136 88V26M136 26h-30v20h30M121 26v20M106 36h30"/><path class="p" d="M36 50q-7-30 20-29t27 13 12 27q-14 11-32 7T36 50z"/><path d="M47 66l-9 11 6 11h-8M62 69l2 10-9 9h9M80 66l11 10-3 12h8M28 39q-9-3-10-12M40 25l-5-11M52 21l1-11"/><circle class="f" cx="72" cy="38" r="2.500"/><circle class="f" cx="86" cy="42" r="2.500"/><path d="M70 53q8 7 17-1"/>`,
  juppiki: `<circle class="p" cx="70" cy="50" r="42"/><circle cx="70" cy="50" r="36"/><path d="M109 66l38 17M106 72l37 17M147 83q5 5-4 6"/>${([[52, 26, 10], [80, 24, -20], [95, 42, 40], [44, 44, -30], [68, 42, 15], [90, 62, 200], [54, 62, 170], [72, 60, -10], [62, 78, 20], [84, 77, -35]] as const).map(([x, y, r]) => fish(x, y, r)).join('')}`,
  neko: `<path class="p" d="M10 80q0-9 16-9h56q16 0 16 9t-16 9H26q-16 0-16-9z"/><path class="p" d="M20 71q0-27 32-27t35 22q-1 9-14 7H28q-8 1-8-2z"/><path class="p" d="M22 66q-6-9-3-24l9 7h9l8-7q5 15-1 24-11 9-22 0z"/><path d="M26 57q2.500 2.500 5 0M35 57q2.500 2.500 5 0M31 62l2 2 2-2M54 34h9l-9 9h9M70 20h12L70 32h12"/><path class="p" d="M116 44q0-13 11-13t11 13v18h-22z"/>${head([127, 21], 9, 'open', 'flat')}<path d="M121 62l-3 24h-7M133 62l6 12 9-3M116 46l-12-7M138 46l12-9"/>`,
  pinto: `<path d="M12 28V10h20M128 10h20v18M148 72v18h-20M32 90H12V72"/><g opacity=".45"><circle cx="38" cy="58" r="16" stroke-dasharray="1 6"/><circle cx="126" cy="44" r="13" stroke-dasharray="1 6"/></g><path class="p" d="M54 60q8-21 27-20 3-14 14-13 10 2 9 12-1 25-23 26-14 0-27-5z"/><circle class="f" cx="96" cy="36" r="1.800"/><path d="M104 35l9 3-9 3M64 57q12 5 20-6M78 65v12h6M88 64v13h6M60 77h44M64 20h-8v8M112 20h8v8M56 76v8h8M120 76v8h-8"/>`,
  nobasu: `${[30, 57, 84].map((x) => person([x, 40], 10, 92, 'shut', 'big')).join('')}${[43, 71].map((x) => person([x, 60], 10, 92, 'shut', 'big')).join('')}<path d="M18 14q26-13 52 0M44 14v.1M98 34q16-8 30 0t24 0"/><path class="p" d="M112 84q2-24 20-24t20 24zM114 74l-9-10q-6-2-8 3 0 6 7 8l8 6M118 84v8h7M141 84v8h7M124 62l8 9 8-9M132 71v12"/><path d="M99 66l-1-14"/><circle class="f" cx="101" cy="69" r="1.200"/>`,
  daremo: `${person([34, 48], 11, 100, 'back')}${person([66, 46], 11, 100, 'shut', 'flat')}<path class="p" d="M84 100V24q0-12 15-12t15 12v76M84 24V0M114 24V0"/><path class="f" d="M95 12h8l-2 8 4 34-6 7-6-7 4-34z"/><path class="p" d="M160 38l-13-3q-9-2-10 5t9 9l14 4M160 74l-22 5-9 13-7-3 7-17 31-10"/><path d="M118 40h9M116 50h12M120 60h9M58 34q8-7 16 0"/>`,
};
