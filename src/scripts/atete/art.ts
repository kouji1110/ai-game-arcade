/**
 * The things on the table of /tools/atete/: 400×240, seen a little from above, flat colours with one shaded side, light from
 * the upper left. The first of each list is how the question looks; the others are what is left when two people were there.
 */
const p = (d: string, f: string, more = '') => `<path d="${d}" fill="${f}" ${more}/>`;
const l = (d: string, s: string, w: number) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const o = (x: number, y: number, rx: number, ry: number, f: string) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}"/>`;
const r = (x: number, y: number, w: number, h: number, f: string, rx = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}"/>`;
const g = (x: number, y: number, inner: string, turn = 0, s = 1) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})">${inner}</g>`;
const SHADE = 'rgba(0,0,0,.24)';
const [CREAM, INK, RED, YOLK] = ['#fff6e4', '#22202a', '#d8412f', '#ffcf3f'];

/** A plate: the shadow it throws, its rim, its well. */
const plate = (rx = 150, ry = 66, f = CREAM, band = '#4f7fb8') =>
  o(207, 148, rx, ry, SHADE) + o(200, 134, rx, ry, '#d9ccb4') + o(200, 129, rx, ry, f) + `<ellipse cx="200" cy="129" rx="${rx - 9}" ry="${ry - 5}" fill="none" stroke="${band}" stroke-width="3"/>` + o(200, 133, rx * 0.7, ry * 0.66, '#eadfc9') + o(200, 136, rx * 0.68, ry * 0.62, f);

/* ---------- からあげ ---------- */
const lemon = g(292, 128, p('M-26 8Q-22-20 6-20T28 2Q4 18-26 8Z', '#f2c62d') + p('M-20 5Q-15-13 5-14T21 1Q3 11-20 5Z', '#ffec8b') + l('M-19 5 21 1M2-13 1 6M-9-8 0 5M13-9 4 5', '#f2c62d', 2.5));
const crumbs = [[168, 134], [186, 146], [214, 139], [229, 151], [203, 126], [178, 153]].map(([x, y], i) => o(x!, y!, 5 - (i % 3), 3 - (i % 2), '#b06a24')).join('');
const NUGGET = 'M-58 14Q-70-12-45-32Q-33-56-6-48Q20-62 39-42Q66-34 60-8Q70 14 45 26Q26 42-2 35Q-34 44-58 14Z';
const nugget = p(NUGGET, '#a9581c') + p('M-52 8Q-60-12-40-28Q-28-48-5-42Q18-54 34-38Q56-30 51-9Q56 7 38 14Q18 28-4 21Q-34 29-52 8Z', '#d1832f')
  + p('M-40-8Q-38-26-20-32Q-8-41 8-36Q-6-30-14-20Q-28-16-40-8Z', '#efb055') + p('M12-22Q26-30 38-18Q30-8 16-10Z', '#efb055') + p('M-20 6Q-6-4 12 6Q2 16-20 6Z', '#b9671f')
  + l('M-46 0q6 8 14 8M20 14q12-1 18-9M-2-26q8 4 18 2', '#8d4513', 3);
const stand = o(200, 152, 62, 20, SHADE);
const bite = (side: 1 | -1) => g(200 + side * 52, 126, `<g transform="scale(${side} 1)">${p('M-34 26Q-26 8-34-4Q-26-20-32-38Q0-52 26-34Q46-22 40 0Q46 20 22 28Q-6 38-34 26Z', '#a9581c') + p('M-34 26Q-26 8-34-4Q-26-20-32-38L-14-36Q-8-18-15-2Q-8 14-16 28Z', '#ffe3bd') + p('M-12-34Q12-42 26-27Q38-16 33 0Q34 10 18 16Q4 20-9 16Q-3 6-9-3Q-3-18-12-34Z', '#d1832f') + p('M2-28q14-4 22 8-12 6-22-8Z', '#efb055')}</g>`);
const stick = (turn: number, x: number, y: number) => g(x, y, p('M-4 0-9-190H9L4 0Z', '#8e2f22') + r(-8, -178, 16, 9, YOLK) + r(-7, -160, 14, 5, YOLK), turn);
const karaage: Record<string, string> = {
  '': plate() + lemon + stand + g(196, 124, nugget),
  hashi: plate() + lemon + stand + g(196, 130, nugget) + stick(-52, 184, 116) + stick(-44, 176, 100) + stick(52, 208, 114) + stick(44, 216, 98) + l('M196 40v-18M172 48l-12-14M220 48l12-14', CREAM, 6),
  gone: plate() + lemon + crumbs,
  half: plate() + lemon + o(148, 150, 42, 13, SHADE) + o(252, 150, 42, 13, SHADE) + bite(-1) + bite(1),
  none: `<ellipse cx="200" cy="134" rx="146" ry="60" fill="none" stroke="rgba(255,255,255,.3)" stroke-width="5" stroke-dasharray="70 14 120 22"/>` + g(178, 138, r(-60, -9, 120, 7, '#8e2f22', 3), 8) + g(182, 154, r(-60, -9, 120, 7, '#8e2f22', 3), 4) + g(292, 128, p('M-26 8Q-22-20 6-20T28 2Q4 18-26 8Z', '#f2c62d')),
  left: plate() + lemon + stand + g(196, 124, nugget) + g(76, 60, o(0, 0, 38, 38, CREAM) + o(0, 0, 31, 31, '#fff') + l('M0 0V-21M0 0 13-11', INK, 5), 0) + `<path d="M118 120a90 34 0 0 1 60-30" fill="none"/>`,
};

/* ---------- ちがう料理 ---------- */
const slip = g(330, 60, r(-34, -40, 68, 86, SHADE, 2).replace('/>', ' transform="translate(6 7)"/>') + r(-34, -40, 68, 86, '#fff', 2) + r(-34, -40, 68, 15, RED, 2) + `<text y="-2" text-anchor="middle" font-size="15" font-weight="800" fill="${INK}">ラーメン</text>` + l('M-22 14H22M-22 28H8', '#c9ccd4', 4), 7);
const omelet = o(196, 156, 98, 26, SHADE) + p('M100 140Q100 82 196 80T294 140Q292 164 196 166T100 140Z', '#e9a91f') + p('M106 132Q112 90 194 88T282 128Q262 142 196 144T106 132Z', YOLK) + p('M130 112Q148 98 176 97Q160 106 150 118Z', '#ffe88a');
const ketchup = l('M138 122q14-22 28 0t28 0 28 0 26-6', RED, 11) + l('M142 118q9-13 17-3', '#f0705c', 3);
const spoon = g(340, 176, o(-6, 6, 60, 7, SHADE) + r(-20, -5, 84, 8, '#c8ced8', 4) + o(-34, -1, 24, 13, '#e4e8ee') + o(-34, 1, 17, 8, '#c8ced8'), -14);
const ramen = o(206, 172, 108, 28, SHADE) + p('M76 104Q82 186 160 190H240Q318 186 324 104Z', RED) + p('M110 150l14-14 14 14-14 14ZM186 164l14-14 14 14-14 14ZM262 150l14-14 14 14-14 14Z', CREAM) + o(200, 104, 124, 44, CREAM) + o(200, 107, 111, 36, '#b8671f') + o(200, 109, 104, 32, '#d58a35')
  + l('M118 112q18-16 36 0t36 0 36 0 36 0M130 126q16-14 32 0t32 0 32 0 32 0', '#ffe39a', 6) + g(150, 96, o(0, 0, 32, 14, '#e8a48c') + o(3, 1, 18, 7, '#f6cbb8')) + g(246, 92, o(0, 0, 25, 16, '#fff') + o(1, 0, 13, 9, '#ffa51f')) + g(276, 74, p('M-20 30-14-32 26-26 22 32Z', '#1f3b34')) + l('M196 84l10 3M208 94l9-4M186 96l9 5', '#4fa04a', 6);
const steam = l('M160 52q-12-14 0-26M202 46q-12-14 0-26M242 52q-12-14 0-26', 'rgba(255,255,255,.6)', 7);
const smear = l('M136 142q30 12 62 4M222 130q18 4 30-3', '#e27463', 7) + o(176, 126, 5, 3, YOLK) + o(238, 146, 6, 3, YOLK);
const ryouri: Record<string, string> = {
  '': plate(158, 68, CREAM, RED) + omelet + ketchup + slip + spoon,
  right: ramen + steam + slip,
  empty: plate(158, 68, CREAM, RED) + smear + slip + g(250, 128, r(-52, -4, 84, 8, '#c8ced8', 4) + o(40, -1, 24, 13, '#e4e8ee'), 158),
  half: plate(158, 68, CREAM, RED) + smear + `<g clip-path="url(#at-half)">${omelet + ketchup}</g><clipPath id="at-half"><path d="M60 40H216Q196 122 212 190H60Z"/></clipPath>` + p('M206 82Q240 122 204 166Q190 122 206 82Z', '#ee8a4c') + o(210, 108, 4, 3, '#4fa04a') + o(214, 128, 4, 3, CREAM) + o(208, 146, 4, 3, '#4fa04a') + slip + spoon,
  cold: plate(158, 68, CREAM, RED) + omelet + ketchup + slip + spoon + l('M120 60v22M109 65l22 12M131 65l-22 12M196 40v18M187 44l18 10M205 44l-18 10', '#cfe4ff', 4),
};

/* ---------- 虫 ---------- */
const mats = p('M0 176 400 150V157L0 183Z', '#5b6a45') + p('M232 0 252 166 259 165 240 0Z', '#5b6a45') + l('M0 40 236 26M0 78 240 60M0 116 245 96M0 150 249 131M262 28 400 20M266 64 400 54M271 100 400 88M276 134 400 122', 'rgba(90,96,50,.2)', 2);
const bug = (x: number, y: number, s = 1) => g(x, y, o(4, 12, 25, 7, SHADE) + l('M-14 2-27-7M-15 7-29 9M-12 11-23 20M10 1 20-9M12 7 27 9M9 11 19 20', INK, 3.4) + o(-2, 3, 19, 12, '#3d3340') + p('M-20 1Q-15-10-1-9T17 2Q0-3-20 1Z', '#6c5d72') + o(18, 2, 9, 8, INK) + l('M23-3q6-11 13-10M25 0q9-6 14-2', INK, 2.4) + o(21, -1, 2.6, 2.6, '#fff'), 0, s);
const glass = (x: number, y: number) => g(x, y, o(8, 38, 58, 17, SHADE) + p('M-52 36-40-62H40L52 36Q0 62-52 36Z', 'rgba(255,255,255,.4)') + o(0, -62, 40, 12, 'rgba(255,255,255,.72)') + `<ellipse cx="0" cy="36" rx="52" ry="15" fill="none" stroke="#fff" stroke-width="4"/>` + l('M-32-44-39 20', '#fff', 6));
const mushi: Record<string, string> = {
  '': mats + bug(188, 116, 1.3),
  none: mats + glass(118, 104) + glass(312, 84),
  cup: mats + bug(196, 136, 1) + glass(196, 108),
  near: mats + bug(196, 134, 2),
  bug: mats + bug(188, 116, 1.3) + l('M150 74q-12-14-4-28M182 66v-28M214 72q12-14 4-28', 'rgba(34,32,42,.4)', 4),
  home: mats + o(200, 158, 96, 27, SHADE) + p('M106 136Q104 112 130 114Q200 102 272 114Q298 112 294 136Q300 162 270 160Q200 172 130 160Q100 162 106 136Z', RED) + p('M118 134Q118 120 136 121Q200 111 266 121Q282 120 282 134Q284 146 264 145Q200 154 136 145Q116 146 118 134Z', '#ea6552') + o(200, 134, 5, 3, YOLK) + bug(196, 112, 1.3) + g(318, 122, o(3, 22, 24, 7, SHADE) + p('M-20-8Q-18 20-8 22H8Q18 20 20-8Z', CREAM) + o(0, -8, 20, 7, '#fff') + o(0, -7, 15, 4.5, '#8bb04c')),
};

/* ---------- スマホ ---------- */
const mat = o(206, 156, 164, 58, SHADE) + p('M66 92 334 92 372 196 28 196Z', '#8d5a3a') + p('M78 100 322 100 354 188 46 188Z', '#b57a4d') + l('M74 118H327M68 136H333M61 154H340M55 172H346', '#9c6640', 3);
const phone = g(206, 138, p('M-36-32 34-36 48 40-28 46Z', SHADE, 'transform="translate(8 8)"') + p('M-38-34 32-38 46 38-30 44Z', INK) + p('M-32-28 28-31 40 32-25 37Z', '#7cc4f0') + `<text x="2" y="4" text-anchor="middle" font-size="20" font-weight="800" fill="#fff" transform="rotate(-4)">9:03</text>` + p('M-22 14 30 10 33 25-19 29Z', '#fff') + l('M-13 18l22-2', '#9aa0ad', 3), 0, 1.12);
const tag = (x: number, y: number, turn: number, f: string) => g(x, y, f, turn);
const spill = p('M96 44Q96 4 134 4T172 44', 'none', `stroke="${INK}" stroke-width="9"`) + o(140, 130, 92, 22, SHADE) + p('M52 44H216L226 122Q138 142 40 122Z', '#c9743b') + p('M52 44H216L218 64Q136 78 49 64Z', '#e0935a') + o(134, 46, 82, 14, '#6b3a1d')
  + tag(286, 60, 12, r(-30, -20, 60, 40, '#3f7d5c', 5) + r(-30, -4, 60, 8, YOLK)) + tag(336, 118, -20, r(-9, -34, 18, 68, '#5b8fd0', 9) + r(-9, -34, 18, 20, CREAM, 8)) + tag(256, 124, 0, l('M-16 0a11 11 0 1 0 22 0 11 11 0 1 0-22 0M6 0H34V11M22 0V9', YOLK, 6)) + tag(296, 172, -8, p('M-36-16 32-18 36 16-32 18Z', '#fff') + l('M-24-5 24-7M-23 6 10 5', '#b9bdc8', 4))
  + tag(92, 184, 14, r(-34, -12, 68, 24, '#e6e9f0', 12) + o(-22, 0, 7, 7, RED) + o(0, 0, 7, 7, RED) + o(22, 0, 7, 7, RED)) + tag(186, 190, -6, p('M-28 6Q-22-18 0-18T28 6Q0 18-28 6Z', '#f39a2b') + o(0, -16, 5, 3, '#3f7d5c')) + tag(362, 196, 24, r(-12, -24, 24, 48, RED, 5) + r(-7, -34, 14, 14, CREAM, 2));
const sumaho: Record<string, string> = {
  '': mat + phone,
  gone: mat + p('M168 104 238 100 254 178 176 184Z', 'rgba(60,34,18,.24)'),
  wallet: mat + g(204, 142, o(6, 20, 62, 14, SHADE) + p('M-56-26Q0-34 56-26L60 22Q0 32-60 22Z', '#3f7d5c') + p('M-56-26Q0-34 56-26L57-8Q0-16-57-8Z', '#569974') + o(38, 0, 7, 6, YOLK) + p('M-38-29-34-46 28-48 32-29Z', '#cfe3d0')),
  bag: spill,
  tea: mat + phone + g(96, 74, o(6, 34, 44, 12, SHADE) + p('M-38-18Q-36 32-16 36H16Q36 32 38-18Z', CREAM) + o(0, -18, 38, 12, '#fff') + o(0, -16, 31, 8, '#8bb04c') + l('M-12-40q-9-11 0-21M12-40q-9-11 0-21', 'rgba(255,255,255,.7)', 5)) + g(310, 76, o(4, 22, 42, 11, SHADE) + o(0, 14, 42, 12, '#d9ccb4') + o(0, 10, 42, 12, CREAM) + o(-11, 3, 15, 9, '#c98a4a') + o(13, 5, 15, 9, '#a9682f')),
  left: mat + phone + g(296, 82, o(0, 0, 32, 28, '#fff') + p('M-20 18-34 40-4 27Z', '#fff') + `<text y="9" text-anchor="middle" font-size="26" font-weight="800" fill="${INK}">…</text>`),
};

/* ---------- 荷物 ---------- */
const lid = p('M76 28Q76 12 92 12H308Q324 12 324 28L330 98H70Z', '#22566b') + p('M88 32Q88 24 96 24H304Q312 24 312 32L316 92H84Z', '#ead9b6') + l('M88 70 200 38 312 70', '#c8412f', 6);
const base = o(206, 206, 168, 20, SHADE) + p('M70 98H330L348 186Q350 204 332 204H68Q50 204 52 186Z', '#2f7390') + p('M82 104H318L332 178H68Z', '#ead9b6') + p('M52 186Q50 204 68 204H332Q350 204 348 186L346 178H54Z', '#22566b') + r(182, 190, 36, 11, '#17394a', 5);
const roll = (x: number, y: number, f: string, d: string) => r(x, y, 58, 27, f, 12) + o(x + 12, y + 13, 8, 9, d);
const sock = (f: string, band: string) => p('M-14-40H14V0Q15 10 34 14Q48 18 44 30H-2Q-18 28-16 8Z', f) + r(-14, -40, 28, 11, band) + p('M34 14Q48 18 44 30H26Q28 20 34 14Z', band);
const nimotsu: Record<string, string> = {
  '': lid + base + g(262, 140, sock(RED, CREAM), 14, 0.9) + g(130, 136, r(-30, -22, 60, 40, '#fff', 4) + l('M-8-22 0-12 8-22', '#9aa0ad', 4)),
  neat: lid + base + roll(88, 110, RED, '#a32a1d') + roll(150, 110, YOLK, '#d49a14') + roll(212, 110, '#5b8fd0', '#38649c') + r(276, 110, 38, 60, '#3f7d5c', 5) + r(82, 144, 62, 28, '#fff', 5) + roll(150, 145, '#e58a9a', '#b75a6d') + roll(212, 145, CREAM, '#cdbf9f') + l('M282 124h26M282 136h26M282 148h16', '#a8cdb6', 4),
  full: base + p('M58 142Q40 88 96 74Q200 44 306 74Q360 88 342 142Q200 168 58 142Z', '#22566b') + p('M74 128Q66 98 104 88Q200 62 298 88Q334 98 326 128Q200 148 74 128Z', '#2f7390') + l('M58 143Q200 168 342 143', YOLK, 5) + g(96, 146, sock(RED, CREAM), 30, 0.8) + g(302, 158, p('M-22-10Q0-26 22-10L30 32H-30Z', '#fff'), -14) + g(214, 158, r(-9, -8, 18, 46, YOLK, 5), 6) + l('M150 98q50-16 104 0', '#5da3bf', 7),
  sock: lid + base + g(204, 142, sock(RED, CREAM), 8, 0.92),
};

/* ---------- お菓子の箱 ---------- */
const box = o(206, 204, 160, 20, SHADE) + p('M58 56H342L362 186Q200 206 38 186Z', '#e9c98a') + p('M68 64H332L349 176H51Z', '#8a5a33') + p('M38 186Q200 206 362 186L360 200Q200 220 40 200Z', '#c79c55');
const spot = (i: number) => { const row = Math.floor(i / 5); const col = i % 5; const wide = 50 + row * 4; return [200 + (col - 2) * wide, 84 + row * 34] as const; };
const cup = (i: number) => { const [x, y] = spot(i); return o(x, y + 5, 23, 13, '#4d2f1a') + o(x, y + 2, 21, 11, '#f7ead0') + o(x, y + 4, 15, 7, '#d8c39b'); };
const BEST = [1, 7, 13];
const sweet = (i: number) => {
  const [x, y] = spot(i);
  if (BEST.includes(i)) return cup(i) + p(`M${x - 17} ${y + 1}q0-20 17-20t17 20q-17 9-34 0Z`, '#e2546c') + p(`M${x - 11} ${y - 7}q4-9 13-9-6 4-8 11Z`, '#ffa9b6') + l(`M${x} ${y - 19}q2-7 8-8`, '#7fae4a', 3.5);
  const [f, top] = [['#5b3320', '#8a5636'], ['#f0dcae', '#fff4d6'], ['#8fa554', '#b6cb78']][i % 3]!;
  return cup(i) + p(`M${x - 17} ${y + 2}V${y - 9}q17-9 34 0V${y + 2}q-17 9-34 0Z`, f!) + o(x, y - 10, 17, 6, top!);
};
const fill = (has: (i: number) => boolean) => box + Array.from({ length: 15 }, (_, i) => (has(i) ? sweet(i) : cup(i))).join('');
const okashi: Record<string, string> = {
  '': fill(() => true),
  plain: fill((i) => !BEST.includes(i)),
  row: fill((i) => i > 6),
  kept: fill((i) => BEST.includes(i)),
  one: fill((i) => i === 7),
  empty: fill(() => false),
};

/* ---------- 店の人を呼ぶ ---------- */
const water = (x: number, y: number, full: boolean, s = 1) => g(x, y, o(6, 42, 30, 9, SHADE) + p('M-28-44-22 40Q0 50 22 40L28-44Z', 'rgba(255,255,255,.34)') + (full ? p('M-26-20-22 38Q0 47 22 38L26-20Z', '#9fd4f2') + o(0, -20, 26, 7, '#d2efff') : l('M-20 34q20 9 40 0', '#9fd4f2', 5)) + `<ellipse cx="0" cy="-44" rx="28" ry="8" fill="none" stroke="#fff" stroke-width="4"/>` + l('M-18-30-15 26', '#fff', 4), 0, s);
const menu = g(196, 132, p('M-92-46 0-54 92-46 104 52 0 44-104 52Z', SHADE, 'transform="translate(8 10)"') + p('M-92-46 0-54V44L-104 52Z', CREAM) + p('M92-46 0-54V44L104 52Z', '#eadfc9') + p('M-78-34-20-39V-10L-82-5Z', '#e58a4a') + o(-50, -22, 19, 9, '#fff3d6') + l('M-82 12-20 8M-84 27-34 24M18-38 74-33M18-22 60-18M18-4 80 1M18 12 66 16M18 28 82 33', '#9a8f7c', 5));
const bell = g(316, 150, o(5, 20, 38, 11, SHADE) + o(0, 14, 38, 11, '#8b8f9a') + p('M-32 12Q-30-26 0-26T32 12Q0 24-32 12Z', '#d9dde5') + p('M-22 2Q-19-17-4-19-14-8-14 7Z', '#fff') + r(-5, -36, 10, 11, INK, 3));
const tenin: Record<string, string> = {
  '': menu + water(74, 100, true),
  came: menu + water(74, 100, true) + g(300, 104, p('M-30-60 32-54 24 62-38 56Z', SHADE, 'transform="translate(7 8)"') + p('M-30-60 32-54 24 62-38 56Z', '#fff') + p('M-30-60 32-54 30.5-38-31.5-44Z', RED) + l('M-18-22 18-19M-20-4 16-1M-21 14 4 16M12 14l6 7 12-15', INK, 5) + g(26, 60, r(-5, -70, 10, 66, YOLK, 2) + p('M-5-4H5L0 8Z', INK), 34)),
  water: [[70, 86], [140, 74], [212, 72], [284, 78], [350, 92], [104, 156], [178, 150], [254, 152], [322, 162]].map(([x, y], i) => water(x!, y!, i === 4, 0.92)).join(''),
  still: menu + water(74, 100, false) + bell + l('M316 92v-20M292 98l-12-16M340 98l12-16', 'rgba(255,255,255,.25)', 5),
};

/* ---------- 集合写真 ---------- */
const head = (x: number, y: number, skin: string, hair: string, shirt: string, shut: boolean, long: boolean) => g(x, y, p('M-52 88Q-52 38 0 38T52 88Z', shirt) + (long ? p('M-38-6Q-42-44 0-44T38-6L42 46H-42Z', hair) : '') + r(-11, 22, 22, 24, skin) + o(0, 0, 32, 34, skin) + p(long ? 'M-34 2Q-36-40 0-40T34 2Q24-18-4-22-20-16-34 2Z' : 'M-34-2Q-38-42 2-42T34-4Q28-22 12-24-14-20-22-22-32-18-34-2Z', hair)
  + (shut ? l('M-20 1q7 6 14 0M6 1q7 6 14 0', INK, 4) : o(-13, 1, 4.5, 5.5, INK) + o(13, 1, 4.5, 5.5, INK)) + l(shut ? 'M-6 17h12' : 'M-10 14q10 10 20 0', INK, 3.5));
const print = (inner: string, sky = '#a9dcef', land = '#7fb069') => g(200, 116, r(-150, -100, 300, 206, SHADE, 2).replace('/>', ' transform="translate(9 10)"/>') + r(-150, -100, 300, 206, '#fffdf6', 2) + `<clipPath id="at-ph"><path d="M-138-88H138V78H-138Z"/></clipPath><g clip-path="url(#at-ph)">${p('M-138-88H138V78H-138Z', sky) + p('M-138 20Q-60-14 10 14T138 4V78H-138Z', land) + inner}</g>`, -3);
const two = (a: boolean, b: boolean) => head(-54, 4, '#f0c8a0', '#3a2a24', RED, a, true) + head(56, 0, '#d9a47a', INK, '#2f5f9e', b, false);
const shashin: Record<string, string> = {
  '': print(two(false, true)),
  good: print(two(false, false)),
  oneshut: print(two(false, true)) + '',
  shut: print(two(true, true)),
  dark: print(p('M-138-88H138V78H-138Z', '#141a33') + o(98, -58, 13, 13, '#fff3c4') + p('M-138 20Q-60-14 10 14T138 4V78H-138Z', '#0d1226') + g(-54, 4, p('M-52 88Q-52 38 0 38T52 88Z', '#080b18') + o(0, 0, 36, 40, '#080b18')) + g(56, 0, p('M-52 88Q-52 38 0 38T52 88Z', '#080b18') + o(0, 0, 32, 36, '#080b18')), '#141a33', '#0d1226'),
  none: `<g transform="translate(200 116) rotate(-3)"><rect x="-150" y="-100" width="300" height="206" rx="4" fill="none" stroke="rgba(255,255,255,.5)" stroke-width="5" stroke-dasharray="16 13"/></g>`,
};

export const ENDS: readonly Record<string, string>[] = [karaage, ryouri, mushi, sumaho, nimotsu, okashi, tenin, shashin];
export const thing = (q: number, end = ''): string => ENDS[q]?.[end] ?? ENDS[q]?.[''] ?? '';

/** A lacquer bowl standing on its mouth, 200×130. */
export const bowl = (f: string, side: string, line: string) =>
  o(104, 116, 92, 13, SHADE) + p('M70 22 74 6Q100 0 126 6L130 22Z', side) + p('M10 108Q14 44 62 22Q100 12 138 22Q186 44 190 108Q100 134 10 108Z', f) + p('M138 22Q186 44 190 108Q166 116 138 119Q160 74 138 22Z', side) + l('M13 96Q100 122 187 96', line, 4) + l('M36 82Q42 52 66 38', 'rgba(255,255,255,.5)', 7);
export const BOWL_RED = bowl('#cf3a2a', '#a3281c', YOLK);
export const BOWL_BLACK = bowl('#2b2933', '#17161d', RED);
