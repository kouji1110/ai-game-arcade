/* The signs, drawn with kit.js. `[…]` goes out at night. The list with names and words is src/lib/kanban.ts. */
const steel = 'linear-gradient(90deg,#5d636d,#b9c0c9 40%,#747a85)';
const SIGNS = {
  /* ---- the title: birds sit on と and り ---- */
  title: () => {
    const W = innerWidth, H = innerHeight, tall = H > W;
    const s = tall ? 190 : 196;
    const bird = (x, y, f = 1, c = DAY ? '#3b3430' : '#0b0c16') => `<g transform="translate(${x} ${y}) scale(${f * 1.5} 1.5)" fill="${c}"><path d="M-20-10C-16-26 4-30 12-20c6-8 18-8 20 2l9 4-9 3C30 2 18 8 4 8-6 8-12 4-16-1L-40 4z"/><path d="M4 7l-2 9M10 7l1 9" stroke="${c}" stroke-width="2.4"/><circle cx="25" cy="-15" r="1.7" fill="${DAY ? '#fff' : '#8f9bd0'}"/></g>`;
    let truss = ''; const c = DAY ? '#6d5a52' : '#12142a';
    const top = tall ? 250 : 190, foot = H;
    const base = tall ? 720 : 520;
    for (let x = 60; x < W; x += 130) truss += `<path d="M${x} ${top + 40}V${foot}M${x} ${base}L${x + 130} ${foot - 60}M${x + 130} ${base}L${x} ${foot - 60}" stroke="${c}" stroke-width="9" fill="none"/>`;
    for (const y of tall ? [top + 60, top + 210, top + 330, base - 6, foot - 60] : [top + 70, top + 210, base - 150, base - 6, foot - 60]) truss += `<path d="M0 ${y}H${W}" stroke="${c}" stroke-width="11"/>`;
    const sign = tall
      ? mid(300, box('と[な]り[町]', { size: s, color: '#f04a2a', side: '#7c1d0e', glow: '#ff4a1c' })) + mid(530, box('[の看板]', { size: s, color: '#f04a2a', side: '#7c1d0e', glow: '#ff4a1c' }))
      : mid(230, box('と[な]り[町の看板]', { size: s + 6, color: '#f04a2a', side: '#7c1d0e', glow: '#ff4a1c' }));
    const birds = tall ? svg(W, H, bird(96, 292) + bird(180, 294, -1) + bird(478, 290) + bird(560, 292, -1)) : svg(W, H, bird(160, 224) + bird(246, 226, -1) + bird(590, 222) + bird(672, 224, -1) + bird(1300, 226, -1));
    const cloud = DAY ? svg(W, H, `<g fill="#fff" opacity=".75"><ellipse cx="${W * 0.78}" cy="110" rx="170" ry="30"/><ellipse cx="${W * 0.72}" cy="90" rx="90" ry="34"/><ellipse cx="${W * 0.2}" cy="70" rx="130" ry="20"/></g>`) : '';
    return sky(W, H, { stars: 110 }) + cloud + svg(W, H, truss) + spill(sign, 60, 0.5) + `<div style="position:absolute;inset:0">${sign}</div>` + birds;
  },
  /* ---- a building with a face ---- */
  karaoke: () => {
    const eye = (x) => `<div style="position:absolute;left:${x}px;top:470px;width:230px;height:230px;border-radius:50%;border:16px solid ${DAY ? '#e9ddc4' : '#2c2b3f'};background:${DAY ? 'radial-gradient(circle at 35% 30%,#8fa3b0,#3a4854 70%)' : 'radial-gradient(circle,#fffbe0,#ffd75e 70%)'};${DAY ? 'box-shadow:12px 16px 12px rgba(0,0,0,.3)' : 'box-shadow:0 0 90px #ffcf4d'};overflow:hidden"><i style="position:absolute;left:${LIT ? 92 : 104}px;top:${LIT ? 78 : 0}px;width:${LIT ? 74 : 8}px;height:${LIT ? 98 : 230}px;border-radius:${LIT ? '50% 50% 20% 20%' : 0};background:${LIT ? '#1b1524' : '#d8ccb2'}"></i></div>`;
    const mouth = `<div style="position:absolute;left:330px;top:850px;width:540px;height:350px;border-radius:270px 270px 0 0;border:18px solid ${DAY ? '#e9ddc4' : '#2c2b3f'};border-bottom:0;background:${DAY ? 'linear-gradient(#2d2a33,#5a4a48)' : 'radial-gradient(circle at 50% 90%,#ff8d5c,#b81f3e 70%)'};${LIT ? 'box-shadow:0 0 110px #ff3c5c' : ''}"><i style="position:absolute;left:248px;top:0;width:8px;height:100%;background:rgba(0,0,0,.35)"></i><i style="position:absolute;left:90px;top:150px;width:330px;height:190px;border-radius:50% 50% 0 0;background:${DAY ? '#4b3d42' : '#ff8f9c'}"></i></div>`;
    const sign = mid(120, neon('カ[ラ]オ[ケ]', { size: 268, color: '#19c8ff', font: 'Mochiy Pop One', weight: 400 }));
    const lights = `<div style="position:absolute;inset:0">${eye(180)}${eye(790)}${mouth}</div>`;
    return behind(WALL.plaster(1200, 1200, '#e58f7b') + rect(0, 0, 1200, 60, 'background:#b9604f') + rect(0, 60, 1200, 10, 'background:rgba(0,0,0,.3)')) + spill(sign + lights, 70, 0.65) + lights + `<div style="position:absolute;inset:0">${sign}</div>`;
  },
  /* ---- a head office ---- */
  anshin: () => {
    let win = ''; const r = dice(8);
    for (let x = 30; x < 1200; x += 96) for (let y = 404; y < 600; y += 78) win += `<rect x="${x}" y="${y}" width="76" height="52" fill="${DAY ? '#7fa3b8' : r() > 0.8 ? '#ffe7a0' : '#1d2440'}"/><path d="M${x} ${y + 52}L${x + 40} ${y}" stroke="#fff" stroke-width="7" opacity="${DAY ? 0.3 : 0.04}"/>`;
    const sign = mid(188, box('[安]心ホ[ールディン]グス', { size: 104, color: '#2c63c9', side: '#122f68', glow: '#4f9bff', gap: 1 }));
    const mark = at(556, 40, `<div style="width:92px;height:92px;border-radius:50%;border:16px solid ${DAY ? '#2c63c9' : '#3b7ee8'};${LIT ? 'box-shadow:0 0 40px #4f9bff,inset 0 0 24px #4f9bff' : 'box-shadow:6px 8px 4px rgba(0,0,0,.25)'}"></div>`);
    let posts = ''; for (let x = 70; x < 1200; x += 118) posts += `<path d="M${x} 170V350M${x} 350l60-90" stroke="${DAY ? '#8a93a0' : '#1c2138'}" stroke-width="7"/>`;
    return sky(1200, 600, { seed: 21 }) + svg(1200, 600, `${posts}<path d="M0 300H1200" stroke="${DAY ? '#8a93a0' : '#1c2138'}" stroke-width="8"/><rect y="348" width="1200" height="260" fill="${DAY ? '#dfe5ea' : '#141a33'}"/><rect y="348" width="1200" height="12" fill="${DAY ? '#fff' : '#26305a'}"/>${win}`) + spill(sign + mark, 50, 0.7) + sign + mark;
  },
  /* ---- 焼肉 ---- */
  yakiniku: () => {
    const sign = at(150, 70, panes('[焼]肉まん[ぷく]', { size: 176, up: true, paint: '#d3200f', pane: '#ffe27a', glow: '#ffb01f', w: 264, h: 206, font: 'Reggae One', frame: '#7a1a10' }));
    const arm = rect(410, 150, 190, 22, `background:${DAY ? '#4b4e56' : '#14151f'}`) + rect(410, 960, 190, 22, `background:${DAY ? '#4b4e56' : '#14151f'}`);
    let grid = ''; for (let y = 40; y < 1200; y += 190) grid += `<rect x="26" y="${y}" width="96" height="120" fill="#39424c"/><rect x="26" y="${y}" width="96" height="120" fill="none" stroke="#cfc4ae" stroke-width="7"/>`;
    return scene(WALL.brick(600, 1200, '#b99a80', 30) + svg(600, 1200, grid) + rect(540, 0, 60, 1200, 'background:#7e6654'), arm + sign, { blur: 54 });
  },
  /* ---- soba, written by hand ---- */
  osoba: () => {
    const lamp = (y) => rect(176, y, 248, 10, 'background:#2a1c14');
    const sign = at(170, 56, `<div style="padding:20px 14px;border:14px solid ${DAY ? '#3b2417' : '#150d0a'};background:${DAY ? '#3b2417' : '#150d0a'};${DAY ? 'box-shadow:18px 24px 18px rgba(0,0,0,.35)' : ''}">${panes('お[そ]ば[屋]さん', { size: 148, up: true, paint: '#17110d', pane: '#f7edd2', glow: '#ffdc8d', w: 204, h: 160, gap: 2, round: 1, font: 'Yuji Syuku', frame: '#3b2417' })}</div>`);
    const noren = Array.from({ length: 5 }, (_, i) => rect(i * 122 - 4, 1100, 114, 110, `background:#23406b;border-radius:0 0 3px 3px`)).join('');
    return scene(WALL.plaster(600, 1200, '#d9c7a0') + rect(0, 0, 64, 1200, 'background:#54382a') + rect(536, 0, 64, 1200, 'background:#54382a') + rect(0, 1066, 600, 26, 'background:#3f291d') + noren, lamp(40) + sign, { blur: 50, k: 0.8 });
  },
  /* ---- a parking lot under the stars ---- */
  sora: () => {
    const cars = `<path d="M0 520H1200V600H0z" fill="${DAY ? '#8b8f94' : '#0d1122'}"/><g stroke="${DAY ? '#fff' : '#39406a'}" stroke-width="7">${[80, 300, 520, 740, 960, 1160].map((x) => `<path d="M${x} 600l26-72"/>`).join('')}</g>`;
    const board = at(388, 120, `<div style="width:424px;padding:22px 0 26px;text-align:center;background:${DAY ? '#1c5fb5' : '#0c1a3c'};border:10px solid ${DAY ? '#f5f7fa' : '#4a5578'};border-radius:18px;${DAY ? 'box-shadow:10px 14px 0 rgba(0,0,0,.18)' : ''}"><div style="font:400 74px/1 'Dela Gothic One';color:${DAY ? '#fff' : '#3d4d80'};margin-bottom:18px">駐車場</div>${neon('空[き]あり', { size: 92, color: '#58ff9a', font: 'Zen Maru Gothic', weight: 900 })}</div>`);
    return sky(1200, 600, { stars: 420, seed: 77, day: ['#4d97d4', '#d9ecf2'], night: ['#03061a', '#1d2456'] }) + (DAY ? '' : svg(1200, 600, `<filter id="mw"><feGaussianBlur stdDeviation="34"/></filter><path d="M-60 420C300 300 700 260 1260 20" stroke="#8d9cf0" stroke-width="90" opacity=".28" fill="none" filter="url(#mw)"/><path d="M930 70l120 34" stroke="#fff" stroke-width="3" opacity=".9"/>`)) + svg(1200, 600, `${cars}<rect x="586" y="380" width="28" height="160" fill="${DAY ? '#c6ccd3' : '#262d4d'}"/>`) + spill(board, 40, 0.3) + board;
  },
  /* ---- dentist ---- */
  haisha: () => {
    const tooth = `<svg width="150" height="150" viewBox="-75 -75 150 150"><path d="M-46-50C-24-68-12-48 0-48S24-68 46-50C68-28 44 6 38 34 34 60 18 62 14 36 10 12-10 12-14 36-18 62-34 60-38 34-44 6-68-28-46-50z" fill="${DAY ? '#fff' : '#eafcff'}" stroke="${DAY ? '#2a8fb0' : '#7be3ff'}" stroke-width="7"/>${MODE === 'night' ? '<path d="M-24-14l14 8M24-14l-14 8M-14 14C-6 4 6 4 14 14" stroke="#17506a" stroke-width="7" fill="none" stroke-linecap="round"/>' : '<path d="M-20-10h.1M20-10h.1M-14 6C-6 14 6 14 14 6" stroke="#17506a" stroke-width="9" fill="none" stroke-linecap="round"/>'}</svg>`;
    const sign = mid(48, tooth) + mid(216, panes('いた[くな]い', { size: 88, paint: '#157a9c', pane: '#eefcff', glow: '#a8efff', gap: 2, w: 100, h: 128, font: 'Mochiy Pop One', frame: '#6f8791' })) + mid(384, panes('歯医者', { size: 110, paint: '#157a9c', pane: '#eefcff', glow: '#a8efff', gap: 2, w: 168, h: 140, frame: '#6f8791' }));
    return scene(WALL.tile(600, 600, '#a9d3cf', 50), sign, { blur: 40, k: 0.6 });
  },
  /* ---- animal hospital ---- */
  doubutsu: () => {
    const sign = mid(66, panes('[どう]ぶつ病院', { size: 128, paint: '#2d7a3d', pane: '#fffdf0', glow: '#d8ffbd', gap: 0, round: 2, w: 172, h: 210, font: 'Potta One', frame: '#efe7d2' }));
    const dog = `<g transform="translate(860 470)" fill="${DAY ? '#6d4a34' : '#05060d'}"><path d="M-70 130C-76 60-60 10-24-16-34-30-30-70 4-80c30-8 56 10 66 26l34 8c10 4 8 22-6 26l-40 8C60 40 70 80 72 130z"/><path d="M-8-70c-26 0-36 34-22 60 14-8 24-30 22-60z" fill="${DAY ? '#4c3222' : '#000'}"/></g>`;
    const room = `<rect x="80" y="340" width="1040" height="260" fill="${DAY ? '#5d7684' : '#f8e6b0'}"/><path d="M80 340h1040v260H80zM600 340v260" fill="none" stroke="${DAY ? '#f3efe2' : '#2a2430'}" stroke-width="18"/>${DAY ? '<path d="M120 580L330 350M180 590L400 350" stroke="#fff" stroke-width="16" opacity=".2"/>' : ''}`;
    const needle = LIT ? `<g transform="translate(330 470) rotate(-14)" fill="#05060d"><rect x="-60" y="-22" width="150" height="44" rx="6"/><rect x="-116" y="-7" width="60" height="14"/><rect x="-126" y="-26" width="12" height="52"/><rect x="90" y="-4" width="86" height="7"/></g>` : '';
    return behind(WALL.plaster(1200, 600, '#e9b970')) + spill(sign + svg(1200, 600, LIT ? '<rect x="80" y="340" width="1040" height="260" fill="#ffdf9a"/>' : ''), 50, 0.55) + svg(1200, 600, room + dog + needle) + sign;
  },
  /* ---- petrol ---- */
  gasorin: () => {
    const sign = at(196, 40, panes('[ガソ]リ[ン]ス[タンド]', { size: 112, up: true, paint: '#fff', pane: '#e63c22', glow: '#ff6a2e', w: 208, h: 126, gap: 0, round: 0, font: 'Dela Gothic One', frame: '#f4f4f0' }).replaceAll('radial-gradient(circle at 50% 50%,#fff,', 'radial-gradient(circle at 50% 50%,#ff8a4a,').replaceAll('linear-gradient(160deg,#fff 0,', 'linear-gradient(160deg,#ff7a55 0,'));
    const c = DAY ? '#8a5a34' : '#d98f52';
    const squirrel = svg(600, 1200, `<g transform="translate(438 1090) scale(1.35)" fill="${c}"><path d="M-34 66C-70 60-86 20-70-14-60-38-30-44-20-24c8 18-12 26-20 14 2 24 26 30 28 60z" fill="${DAY ? '#a87242' : '#f0ac6c'}"/><path d="M-24 66C-30 30-8 8 6-4 2-26 14-44 32-42l4-12 8 14c14 6 18 20 26 24-2 14-18 18-30 18 10 20 8 46 2 64z"/><path d="M28 14l24 10-6 10-24-8z"/><circle cx="46" cy="-24" r="3.4" fill="#1a0f08"/><ellipse cx="56" cy="26" rx="10" ry="13" fill="${DAY ? '#6a4020' : '#a86a34'}"/></g>`);
    return sky(600, 1200, { seed: 31, stars: 90 }) + svg(600, 1200, `<rect x="286" y="960" width="52" height="260" fill="${DAY ? '#c9ced4' : '#20253f'}"/><rect x="0" y="1184" width="600" height="20" fill="${DAY ? '#8b8f94' : '#0d1122'}"/>`) + spill(sign, 56, 0.6) + sign + squirrel;
  },
  /* ---- the corner shop ---- */
  tabako: () => {
    const sign = mid(70, panes('た[ば]こ', { size: 150, paint: '#fff', pane: '#d8281c', glow: '#ff4b2a', w: 172, h: 196, gap: 0, round: 4, font: 'Kaisei Tokumin', weight: 800, frame: '#f1ead8' }).replaceAll('radial-gradient(circle at 50% 50%,#fff,', 'radial-gradient(circle at 50% 50%,#ff7a4d,').replaceAll('linear-gradient(160deg,#fff 0,', 'linear-gradient(160deg,#ec5a48 0,'));
    const win = `<rect x="110" y="330" width="380" height="210" fill="${DAY ? '#53483e' : '#ffd98c'}"/><rect x="110" y="330" width="380" height="210" fill="none" stroke="#6b4a2e" stroke-width="16"/><rect x="80" y="536" width="440" height="26" fill="${DAY ? '#8a6240' : '#3a2818'}"/>`;
    const arm = (x, d) => `<path d="M${x} 500q${d * 10} 40 ${d * 4} 74q${-d * 4} 22 ${d * 18} 18" fill="none" stroke="#c8341f" stroke-width="24" stroke-linecap="round"/><g fill="#ffb7a0"><circle cx="${x + d * 6}" cy="548" r="5"/><circle cx="${x + d * 5}" cy="568" r="4.4"/></g>`;
    const octo = MODE === 'night' ? `<g transform="translate(300 452)"><path d="M-92 100C-60 60-84 20-84-16-84-72-40-92 0-92S84-72 84-16C84 20 60 60 92 100z" fill="#c8341f"/><path d="M-60-40q14-30 44-36" stroke="#fff" stroke-width="9" opacity=".35" fill="none" stroke-linecap="round"/><g fill="#fff"><circle cx="-28" cy="-4" r="17"/><circle cx="28" cy="-4" r="17"/></g><g fill="#180805"><circle cx="-25" cy="-2" r="8"/><circle cx="31" cy="-2" r="8"/></g><ellipse cy="36" rx="15" ry="17" fill="#8a1d10"/><ellipse cy="36" rx="7" ry="8" fill="#180805"/></g>`
      : [0, 1, 2, 3, 4, 5, 6].flatMap((i) => [0, 1].map((k) => `<rect x="${128 + i * 50}" y="${356 + k * 92}" width="40" height="66" fill="${['#e9dcc0', '#c43a2b', '#2d6aa8', '#e2b23a', '#3f8a5a'][(i * 3 + k) % 5]}"/><rect x="${134 + i * 50}" y="${374 + k * 92}" width="28" height="13" fill="#fff" opacity=".75"/>`)).join('');
    const arms = MODE === 'night' ? arm(170, -1) + arm(232, -1) + arm(368, 1) + arm(430, 1) : '';
    return behind(WALL.wood(600, 600, '#a9794c', 48)) + spill(sign + svg(600, 600, LIT ? '<rect x="110" y="330" width="380" height="210" fill="#ffc96a"/>' : ''), 44, 0.6) + svg(600, 600, `<defs><clipPath id="tw"><rect x="118" y="338" width="364" height="196"/></clipPath></defs>${win}<g clip-path="url(#tw)">${octo}</g>${arms}`) + sign;
  },
  /* ---- the arch over the shopping street ---- */
  kuma: () => {
    const cols = ['#ffcf3d', '#ff6a4d', '#63e08a', '#5cc4ff'];
    const text = 'ク[リス]マ[ス大売り]出[し]中';
    let i = -1; const n = 11; const s = 104;
    const all = bulbs(text, { size: s, step: 8.6, r: 2.9, colors: cols, gap: 0, board: '#a82a22', edge: '#f0dfae' });
    const holder = document.createElement('div'); holder.innerHTML = all;
    const sign = [...holder.querySelectorAll('b')].map((b) => { i++; const q = (i - (n - 1) / 2) / ((n - 1) / 2); b.style.position = 'absolute'; b.style.left = `${600 + q * 536 - s / 2}px`; b.style.top = `${64 + q * q * 116}px`; b.style.transform = `rotate(${q * 13}deg)`; return b.outerHTML; }).join('');
    const pole = DAY ? '#a33a2c' : '#23101a';
    const shops = `<g fill="${DAY ? '#d9c8a8' : '#171a30'}"><path d="M0 250H210V600H0zM1200 250H990V600h210z"/><path d="M210 300l150 60v240H210zM990 300l-150 60v240h150z" fill="${DAY ? '#bfae90' : '#111428'}"/></g><g fill="${DAY ? '#6e8796' : '#2b3054'}"><rect x="40" y="290" width="110" height="90"/><rect x="1050" y="290" width="110" height="90"/></g><path d="M360 600V430h480v170z" fill="${DAY ? '#d7e3e6' : '#1a2146'}"/><path d="M200 600L520 440h160l320 160z" fill="${DAY ? '#a39d92' : '#0c0f20'}"/>`;
    const bear = MODE === 'night' ? `<g transform="translate(600 486)" fill="#04050b"><path d="M-62 114C-70 40-52-6 0-6S70 40 62 114z"/><circle cy="-30" r="40"/><circle cx="-31" cy="-61" r="14"/><circle cx="31" cy="-61" r="14"/></g><g fill="#ffd34d"><circle cx="586" cy="452" r="4.6"/><circle cx="614" cy="452" r="4.6"/></g>` : '';
    return sky(1200, 600, { seed: 13, stars: 70 }) + svg(1200, 600, `${shops}${bear}<path d="M40 600V250Q600 10 1160 250V600" fill="none" stroke="${pole}" stroke-width="26"/><path d="M40 330Q600 96 1160 330" fill="none" stroke="${pole}" stroke-width="12"/>`) + spill(sign, 44, 0.5) + sign;
  },
  /* ---- cram school ---- */
  juku: () => {
    const sign = at(150, 60, `<div style="background:${DAY ? '#173f8a' : '#0a1a3c'};padding:26px 20px;border:8px solid ${DAY ? '#fff' : '#2b3a66'};${DAY ? 'box-shadow:16px 22px 14px rgba(0,0,0,.35)' : ''}">${box('ねむ[らな]い塾', { size: 146, up: true, color: '#ffe14a', side: '#8a6a00', glow: '#ffc61a', deep: 0.05, font: 'Dela Gothic One' })}</div>`);
    const w = (y, on) => `<rect x="410" y="${y}" width="160" height="130" fill="${DAY ? '#6e8ca0' : on ? '#fff2b8' : '#1a2140'}"/><path d="M410 ${y}h160v130h-160zM490 ${y}v130" fill="none" stroke="${DAY ? '#e8e8e4' : '#30385c'}" stroke-width="9"/>`;
    const sleeper = LIT ? '<g fill="#201a26"><path d="M418 1010c10-34 50-40 64-18l80 6v24H418z"/><circle cx="454" cy="976" r="23"/></g>' : '';
    const z = MODE === 'night' ? '<g fill="#fff" font-family="Rubik Mono One" opacity=".95"><text x="452" y="876" font-size="44">Z</text><text x="492" y="820" font-size="62">Z</text><text x="540" y="744" font-size="40">Z</text></g>' : '';
    return behind(WALL.tile(600, 1200, '#c5ccd2', 60)) + spill(sign + svg(600, 1200, LIT ? '<rect x="410" y="890" width="160" height="130" fill="#ffe89a"/>' : ''), 50, 0.6) + svg(600, 1200, [110, 370, 630, 890].map((y) => w(y, y === 890)).join('') + sleeper + z) + sign;
  },
  /* ---- a bar, perhaps ---- */
  bar: () => {
    const gull = `<svg width="330" height="130" viewBox="-165 -70 330 130"><path d="M-150 6C-110-56-50-54 0 8 50-54 110-56 150 6" fill="none" stroke="${DAY ? '#b9d9e6' : MODE === 'night' ? '#34384c' : '#eafaff'}" stroke-width="10" stroke-linecap="round" style="${MODE === 'lit' ? 'filter:drop-shadow(0 0 10px #4fd2ff) drop-shadow(0 0 24px #4fd2ff)' : DAY ? 'filter:drop-shadow(6px 10px 3px rgba(0,0,0,.5))' : ''}"/></svg>`;
    const sign = mid(76, gull) + mid(230, neon('バー', { size: 116, color: '#ffb03a', gap: 6 })) + mid(372, neon('かも[め]', { size: 158, color: '#4fd2ff', gap: 2 }));
    return scene(WALL.brick(600, 600, '#7c4336', 40), sign, { dim: 0.3, blur: 44 });
  },
  /* ---- clocks ---- */
  tokei: () => {
    let ticks = ''; for (let i = 0; i < 12; i++) ticks += `<rect x="-5" y="-128" width="10" height="${i % 3 ? 16 : 30}" transform="rotate(${i * 30})" fill="#2a2320"/>`;
    const ring = LIT ? '<path d="M-176-60q-26 60 0 120M-206-84q-40 84 0 168M176-60q26 60 0 120M206-84q40 84 0 168" fill="none" stroke="#fff1c0" stroke-width="9" stroke-linecap="round"/>' : '';
    const clock = svg(1200, 600, `<g transform="translate(250 326)">${DAY ? '<ellipse cx="22" cy="30" rx="160" ry="160" fill="#000" opacity=".3"/>' : ''}<circle r="156" fill="${DAY ? '#b98a3a' : '#7d5a24'}"/><circle r="136" fill="${DAY ? '#fbf6e6' : '#fff4cf'}"/>${ticks}<path d="M0 0L-52-46" stroke="#2a2320" stroke-width="13" stroke-linecap="round"/><path d="M0 0L64-78" stroke="#2a2320" stroke-width="8" stroke-linecap="round"/><circle r="11" fill="#2a2320"/>${MODE === 'night' ? ring : ''}</g>`);
    const sign = at(486, 156, box('かならず', { size: 142, color: '#f3e7c4', side: '#5b4016', glow: '#ffb84a', font: 'Kaisei Tokumin', weight: 800 })) + at(486, 316, box('な[お]る', { size: 142, color: '#f3e7c4', side: '#5b4016', glow: '#ffb84a', font: 'Kaisei Tokumin', weight: 800 })) + at(958, 358, box('時計店', { size: 74, color: '#f3e7c4', side: '#5b4016', glow: '#ffb84a', font: 'Kaisei Tokumin', weight: 800 }));
    return scene(WALL.wood(1200, 600, '#2f5d50', 100), clock + sign, { dim: 0.34, blur: 50, k: 0.6 });
  },
  /* ---- a snack bar ---- */
  snack: () => {
    const lip = MODE === 'night' ? '<path d="M0 0q9 22 0 32a10 10 0 0 1-0-32z" fill="#8fe6ff"/>' : '';
    const sign = mid(96, neon('[ス]ナ[ッ]ク', { size: 124, color: '#c77dff', gap: 2, font: 'Mochiy Pop One', weight: 400 })) + mid(270, neon('笑子', { size: 206, color: '#ff4fa0', gap: 8, font: 'Yusei Magic', weight: 400 }));
    const tear = svg(600, 600, `<g transform="translate(196 486) scale(1.5)">${lip}</g><g transform="translate(246 500) scale(1.15)">${lip}</g>`);
    const frame = `<div style="position:absolute;inset:44px;border:9px solid ${DAY ? '#e8c6da' : '#ffd1ec'};border-radius:60px;${LIT ? 'box-shadow:0 0 20px #ff6fc0,inset 0 0 20px #ff6fc0' : 'box-shadow:6px 9px 4px rgba(0,0,0,.4)'}"></div>`;
    return scene(WALL.tile(600, 600, '#5a2f4e', 46), frame + sign + tear, { dim: 0.42, blur: 40, k: 0.7 });
  },
  /* ---- 止まれ ---- */
  tomare: () => {
    const w = (c, dead) => `<span style="${MODE === 'night' ? (dead ? 'opacity:.07' : 'text-shadow:0 0 26px #fff') : MODE === 'lit' ? 'text-shadow:0 0 22px #fff' : ''}">${c}</span>`;
    const plate = svg(600, 600, `<defs><radialGradient id="hl" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="${LIT ? '#ff5a44' : '#dd2a1c'}"/><stop offset="1" stop-color="${LIT ? '#b01208' : '#c4200f'}"/></radialGradient></defs><rect x="288" y="380" width="26" height="230" fill="${DAY ? '#c9ced4' : '#6d738c'}"/><path d="M300 480Q278 492 262 470L60 128Q48 98 82 92H518Q552 98 540 128L338 470Q322 492 300 480z" fill="${DAY ? '#fff' : '#f4f4ff'}" ${DAY ? 'style="filter:drop-shadow(10px 14px 8px rgba(0,0,0,.35))"' : ''}/><path d="M300 456Q286 464 276 448L88 132Q82 116 100 114H500Q518 116 512 132L324 448Q314 464 300 456z" fill="url(#hl)"/>`) + mid(140, `<b style="font:900 100px/1 'M PLUS 1';color:#fff;letter-spacing:-.02em">${w('止', true)}${w('ま')}${w('れ')}</b>`);
    const hedge = `<path d="M0 420C60 380 120 410 170 396S300 420 380 392 520 410 600 384V600H0z" fill="${DAY ? '#5f8a4a' : '#0c1a1c'}"/><path d="M0 560H600V600H0z" fill="${DAY ? '#9b9a92' : '#0b0d18'}"/>`;
    return sky(600, 600, { seed: 41, stars: 40 }) + svg(600, 600, hedge) + (DAY ? '' : `<div style="position:absolute;inset:-60px;background:radial-gradient(circle at 50% 48%,rgba(255,250,220,.5),rgba(255,250,220,.12) 45%,transparent 68%)"></div>`) + plate;
  },
  /* ---- the tortoise is crossing ---- */
  kame: () => {
    const x = MODE === 'night' ? 348 : 214;
    const body = `<g transform="translate(${x} 316) scale(1)" fill="#16130c"><path d="M-74 22C-74-34-38-58 0-58S74-34 74 22z"/><path d="M-60 26h30v26h-26zM30 26h30l-4 26H30z"/><path d="M70 14c10-10 14-34 34-34 18 0 26 12 24 22s-20 14-30 18-18 12-28 6z"/><path d="M-72 14l-22 12 24 4z"/><g stroke="${DAY ? '#ffc91f' : '#ffd84d'}" stroke-width="6" fill="none"><path d="M-30-46L-20-14-40 20M30-46L20-14 40 20M-20-14h40"/></g></g>`;
    const plate = svg(600, 600, `<rect x="288" y="500" width="26" height="110" fill="${DAY ? '#c9ced4' : '#6d738c'}"/><g transform="translate(300 292)"><rect x="-186" y="-186" width="372" height="372" rx="26" transform="rotate(45)" fill="${DAY ? '#ffc91f' : '#ffd84d'}" ${DAY ? 'style="filter:drop-shadow(10px 14px 8px rgba(0,0,0,.35))"' : ''}/><rect x="-168" y="-168" width="336" height="336" rx="18" transform="rotate(45)" fill="none" stroke="#16130c" stroke-width="10"/></g>${body}`) + mid(408, `<b style="font:900 42px/1 'M PLUS 1';color:#16130c">横断中</b>`);
    return sky(600, 600, { seed: 51, stars: 50, day: ['#8fb8c9', '#e9e6d2'] }) + svg(600, 600, `<path d="M0 470L160 400 330 452 470 388 600 440V600H0z" fill="${DAY ? '#7f9b6a' : '#0c1522'}"/>`) + (DAY ? '' : `<div style="position:absolute;inset:-60px;background:radial-gradient(circle at 50% 48%,rgba(255,240,190,.5),rgba(255,250,220,.1) 48%,transparent 68%)"></div>`) + plate;
  },
  /* ---- how far it is ---- */
  kyori: () => {
    const row = (name, km, lit) => `<div style="display:flex;justify-content:space-between;align-items:baseline;padding:20px 26px 24px;color:${DAY || lit ? '#fff' : '#2c6b52'};${LIT && lit ? 'text-shadow:0 0 16px rgba(255,255,255,.8)' : ''}"><b style="font:900 ${name.length > 6 ? 42 : km.length > 3 ? 45 : 52}px/1.1 'M PLUS 1'">${name}</b><b style="font:900 44px/1 'Bricolage Grotesque','M PLUS 1'">${km}<small style="font-size:.55em"> km</small></b></div>`;
    const lit = (k) => MODE === 'lit' || k;
    const board = at(34, 120, `<div style="width:532px;border-radius:22px;background:${DAY ? '#0f7a4f' : '#0a4a32'};border:9px solid ${DAY ? '#fff' : '#c9d6e0'};${DAY ? 'box-shadow:14px 18px 14px rgba(0,0,0,.35)' : ''}">${row('となり町', '0', lit(0))}${row('となりの町', '6', lit(0))}${row('そのまたとなり', '13', lit(0))}${row('もとの場所', '40,000', lit(1))}</div>`);
    const road = `<path d="M0 900C160 860 420 860 600 890V1200H0z" fill="${DAY ? '#87a566' : '#0a1420'}"/><path d="M180 1200C230 1040 330 950 330 876h30C390 950 470 1040 520 1200z" fill="${DAY ? '#93949a' : '#12172b'}"/><path d="M346 890l4 40M350 970l4 60M356 1080l6 90" stroke="${DAY ? '#fff' : '#5b648c'}" stroke-width="9"/>`;
    return sky(600, 1200, { seed: 61, stars: 160 }) + svg(600, 1200, `<path d="M0 900L130 780 260 860 400 740 600 850V960H0z" fill="${DAY ? '#6f94a8' : '#0f1836'}"/>${road}<rect x="110" y="560" width="26" height="560" fill="${DAY ? '#c9ced4' : '#4a5270'}"/><rect x="462" y="560" width="26" height="560" fill="${DAY ? '#c9ced4' : '#4a5270'}"/>`) + (DAY ? '' : `<div style="position:absolute;inset:0;background:radial-gradient(ellipse at 50% 44%,rgba(255,250,220,.34),transparent 46%)"></div>`) + board;
  },
  /* ---- lottery booth ---- */
  kuji: () => {
    const sign = mid(40, bulbs('[た]からくじ', { size: 112, step: 10, r: 3.5, color: '#ffd23a', board: '#e22f6a', edge: '#fff3c4', gap: -2 }), '');
    let awn = ''; for (let i = 0; i < 10; i++) awn += `<path d="M${i * 60} 190h60v50a30 30 0 0 1-60 0z" fill="${i % 2 ? '#fff6e0' : '#e22f6a'}"/>`;
    const paper = Array.from({ length: 6 }, (_, i) => `<rect x="${70 + i * 78}" y="${330 + (i % 2) * 8}" width="64" height="96" rx="3" fill="#fffbe8" transform="rotate(${(i - 2.5) * 2} ${100 + i * 78} 380)"/><path d="M${80 + i * 78} 356h44M${80 + i * 78} 374h44" stroke="#e22f6a" stroke-width="6"/>`).join('');
    const open = `<rect x="150" y="460" width="300" height="150" fill="${DAY ? '#4a3a3e' : MODE === 'lit' ? '#ffd890' : '#0c0c18'}" stroke="#fff3c4" stroke-width="12"/>`;
    const note = MODE === 'night' ? '' : `<circle cx="300" cy="546" r="34" fill="${DAY ? '#c99a7a' : '#7a4a34'}"/><path d="M240 612c0-44 30-54 60-54s60 10 60 54z" fill="${DAY ? '#6a86a8' : '#38486a'}"/>`;
    return behind(`<div style="position:absolute;inset:0;background:#f2c94a"></div>${svg(600, 600, awn + paper)}${grain(600, 600, { f: 0.03, fy: 0.005, a: 0.16 })}`, 0.26) + spill(sign, 40, 0.7) + svg(600, 600, open + note) + sign;
  },
  /* ---- fortune teller: a house that is not there ---- */
  yakata: () => {
    const h = DAY || MODE === 'lit';
    const wall = DAY ? '#6b4a8a' : '#2c2148';
    const house = h ? `<path d="M330 600V260L600 90l270 170v340z" fill="${wall}"/><path d="M290 276L600 66l310 210-22 30L600 112 312 306z" fill="${DAY ? '#3a2652' : '#170f2c'}"/><path d="M520 600V470a80 80 0 0 1 160 0v130z" fill="${DAY ? '#2b1c3c' : '#ffb85c'}"/><circle cx="600" cy="214" r="36" fill="${DAY ? '#c9b7e6' : '#ffe3a0'}"/><g fill="${DAY ? '#c9b7e6' : '#ffe3a0'}"><rect x="376" y="452" width="80" height="96" rx="40"/><rect x="744" y="452" width="80" height="96" rx="40"/></g><path d="M150 600V400l90-80 90 80v200zM870 600V400l90-80 90 80v200z" fill="${DAY ? '#59407a' : '#221a3c'}"/>` : `<g fill="none" stroke="#46507e" stroke-width="3" stroke-dasharray="4 13"><path d="M330 600V260L600 90l270 170v340"/></g>`;
    const sign = mid(300, neon('[うら]ない[の]館', { size: 118, color: '#ffcf5a', font: 'Potta One', weight: 400, gap: 6 }));
    return sky(1200, 600, { seed: 71, stars: 240, day: ['#7d8fc4', '#e8d3cf'], night: ['#0b0a28', '#3a2f66'] }) + (LIT ? svg(1200, 600, '<circle cx="190" cy="130" r="54" fill="#fff3c4"/><circle cx="214" cy="116" r="50" fill="#16143a"/>') : '') + svg(1200, 600, house + `<rect y="586" width="1200" height="14" fill="${DAY ? '#6f7a52' : '#0a0a1a'}"/>`) + spill(sign, 44, 0.6) + sign;
  },
  /* ---- laundry ---- */
  kuri: () => {
    const sign = mid(60, box('クリ[ー]', { size: 150, color: '#1f8f7a', side: '#0c4438', glow: '#4affd0', font: 'Mochiy Pop One' })) + mid(226, box('[ニング]', { size: 150, color: '#1f8f7a', side: '#0c4438', glow: '#4affd0', font: 'Mochiy Pop One' }));
    const chest = (x, y, s, r) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M0-52C22-40 58-16 54 18 50 46 22 50 0 50S-50 46-54 18C-58-16-22-40 0-52z" fill="${DAY ? '#7a3f1c' : '#a85a26'}"/><path d="M-53 22C-30 12 30 12 53 22 48 46 22 50 0 50S-48 46-53 22z" fill="#d9ad74"/><path d="M-24-22C-14-34-6-38 0-42" stroke="#fff" stroke-width="7" opacity=".4" fill="none" stroke-linecap="round"/></g>`;
    const shirt = (x, c) => `<g transform="translate(${x} 420)"><path d="M0-22v14" stroke="#999" stroke-width="5"/><path d="M-20-8L-66 16-52 56-36 48V150H36V48l16 8 14-40L20-8Q0 12-20-8z" fill="${c}"/><path d="M0 4V148" stroke="rgba(0,0,0,.14)" stroke-width="4"/></g>`;
    const win = svg(600, 600, `<rect x="0" y="392" width="600" height="208" fill="${DAY ? '#5a7680' : MODE === 'lit' ? '#d7fff2' : '#0e1420'}"/><path d="M0 408H600" stroke="${DAY ? '#dfe6e6' : '#6b7a80'}" stroke-width="7"/>${MODE === 'night' ? chest(140, 520, 1, -12) + chest(300, 506, 1.24, 6) + chest(462, 522, 0.96, 16) : shirt(110, '#fff') + shirt(236, '#cfe3f2') + shirt(362, '#fff') + shirt(488, '#f6d9d9')}`);
    return behind(WALL.plaster(600, 600, '#f0ead8')) + spill(sign, 46, 0.6) + win + sign;
  },
  /* ---- piano ---- */
  piano: () => {
    const keys = Array.from({ length: 12 }, (_, i) => `<rect x="${i * 50}" y="450" width="48" height="150" rx="4" fill="${DAY ? '#fffdf4' : '#3a3f5c'}"/>`).join('') + [0, 1, 3, 4, 5, 7, 8, 10, 11].map((i) => `<rect x="${i * 50 + 34}" y="450" width="32" height="92" rx="3" fill="${DAY ? '#17151a' : '#05060c'}"/>`).join('');
    const sign = mid(76, panes('[ピ]アノ', { size: 134, paint: '#17151a', pane: '#fffdf4', glow: '#ffe7a8', gap: 0, w: 162, h: 176, round: 2, font: 'Shippori Mincho B1', weight: 800, frame: '#17151a' })) + mid(286, neon('教室', { size: 116, color: '#ffd98a', gap: 14, font: 'Kaisei Tokumin', weight: 700 }));
    const eyes = MODE === 'night' ? '<g fill="#fff3c0"><circle cx="336" cy="574" r="5"/><circle cx="352" cy="574" r="5"/></g>' : '';
    return behind(WALL.plaster(600, 600, '#7d2f38'), 0.3) + spill(sign, 40, 0.55) + svg(600, 600, keys + eyes) + sign;
  },
  /* ---- glasses ---- */
  megane: () => {
    const lens = (x, t) => `<div style="position:absolute;left:${x}px;top:120px;width:252px;height:252px;border-radius:50%;display:grid;place-items:center;border:22px solid ${DAY ? '#2b2320' : MODE === 'lit' ? '#ffb347' : '#ffb347'};background:${DAY ? 'linear-gradient(135deg,#fdfaf0,#cfe3e6)' : 'radial-gradient(circle,#fffef0,#ffe9ae)'};${LIT ? 'box-shadow:0 0 50px #ff9c2e' : 'box-shadow:12px 16px 10px rgba(0,0,0,.35)'}"><span style="display:flex;font:400 128px/1 'Mochiy Pop One';color:#2b2320">${t}</span></div>`;
    const l = (c, on) => `<i style="font-style:normal;${MODE === 'night' && !on ? 'opacity:.05' : ''}">${c}</i>`;
    const sign = lens(34, l('め', 1)) + lens(314, l('が', 1)) + rect(272, 214, 56, 20, `border-radius:10px;background:${DAY ? '#2b2320' : '#ffb347'}`) + mid(430, box('[ねの]みえる[堂]', { size: 86, color: '#e8a02a', side: '#6b430a', glow: '#ffa62e', font: 'Mochiy Pop One' }));
    return scene(WALL.tile(600, 600, '#3d7f8c', 60), sign, { dim: 0.32, blur: 44, k: 0.6 });
  },
};
document.body.innerHTML = SIGNS[document.documentElement.dataset.sign]();
