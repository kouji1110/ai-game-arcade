/* 車内と、窓の外。人は people.js */
import { LOOKS, SLEEVES, behind, person, strapHand, tone } from './people.js';
import { SEATS, STOPS, mulberry, telling } from './logic.js';
import { need } from './nap.js';
import { ACT_LONG } from './netafuri.js';

const TAU = Math.PI * 2;
/** 日ごとの空: 上の色、下の色、日の高さ、雨か雪 */
const SKIES = [
  { top: '#8fc3d4', low: '#ffe3b0', sun: 1 },
  { top: '#a9b6bd', low: '#dcdcd2', sun: 0 },
  { top: '#7f929d', low: '#b7c2c4', sun: 0, rain: true },
  { top: '#79b4d6', low: '#ffd9a8', sun: 1 },
  { top: '#b9c4cd', low: '#eef0ee', sun: 0, snow: true },
  { top: '#e79a7c', low: '#ffdf9e', sun: 1 },
];
const stage = { w: 640, h: 900, s: 1, seat: 600, left: 20 };
let bench = null; // もようの布は1回だけかく

/** 頭の上の高さ */
export const headTop = () => stage.seat - 236;
export const at = (i) => stage.left + 50 + i * 100;
export function fit(cssW, cssH, top, bottom) {
  const s = Math.min(cssW / 640, (cssH - top - bottom) / 630);
  stage.s = s;
  stage.w = cssW / s;
  stage.h = cssH / s;
  stage.top = top / s;
  stage.left = (stage.w - SEATS * 100) / 2;
  const room = stage.h - stage.top - bottom / s; // 使える高さ
  stage.seat = stage.top + room - 196 - Math.max(0, room - 640) * 0.24;
  stage.pole = Math.max(stage.top + 26, stage.seat - 420 - Math.max(0, room - 640) * 0.3);
  stage.ring = Math.max(stage.pole + 92, stage.seat - 318);
  stage.floor = stage.seat + 134;
  bench = null;
  return stage;
}

const rect = (g, x, y, w, h, c) => {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
};
/** 駅と駅のあいだに見えるもの。x は 0..1600 をくり返す */
const LAND = Array.from({ length: 9 }, (_, leg) => {
  const r = mulberry(leg * 97 + 5);
  const list = [];
  for (let x = 0; x < 1600; ) {
    const w = 50 + r() * 90;
    list.push({ x, w, h: 40 + r() * (leg === 7 ? 210 : leg === 5 ? 150 : 70), c: Math.floor(r() * 4), k: r(), roof: r() });
    x += w + r() * (leg === 6 ? 160 : 26);
  }
  return list;
});
function outside(g, look, x0, y0, w, h) {
  const sky = SKIES[look.day % SKIES.length];
  const grad = g.createLinearGradient(0, y0, 0, y0 + h);
  grad.addColorStop(0, sky.top);
  grad.addColorStop(0.75, sky.low);
  rect(g, x0, y0, w, h, grad);
  const base = y0 + h;
  const leg = Math.min(8, look.leg);
  if (sky.sun) {
    g.beginPath();
    g.arc(x0 + w * 0.74 - look.far * 0.01, y0 + h * 0.5, 30, 0, TAU);
    g.fillStyle = '#fff6d6';
    g.fill();
  }
  // 遠くの山
  g.beginPath();
  g.moveTo(x0, base);
  for (let x = 0; x <= w; x += 20) {
    const u = (x + look.far * 0.06) / 90;
    g.lineTo(x0 + x, base - h * 0.34 - Math.sin(u) * 18 - Math.sin(u * 2.3 + 1) * 9);
  }
  g.lineTo(x0 + w, base);
  g.fillStyle = sky.sun ? '#8fa9ad' : '#8c9aa1';
  g.fill();
  if (leg === 6 || leg === 7) rect(g, x0, base - h * 0.27, w, h, sky.sun ? '#5f9fb3' : '#7e98a4');
  const tones = sky.sun ? ['#c97f5c', '#e8d3ab', '#6f8797', '#b79f83'] : ['#a08478', '#c9c5b8', '#6d7d88', '#9a948a'];
  const go = look.far * 0.55;
  for (const b of LAND[leg]) {
    for (const turn of [0, 1600]) {
      const x = x0 - 200 + ((((b.x - go) % 1600) + 1600) % 1600) + turn - (turn ? 1600 * 2 : 0);
      if (x > x0 + w || x + b.w < x0) continue;
      const y = base - h * 0.1 - b.h;
      if (leg === 6) {
        // 港のクレーン
        if (b.k < 0.55) {
          rect(g, x, y - 60, 7, b.h + 100, '#c8402f');
          rect(g, x + 34, y - 60, 7, b.h + 100, '#c8402f');
          rect(g, x - 34, y - 66, 120, 8, '#c8402f');
        } else rect(g, x, base - h * 0.1 - 26, b.w, 60, tones[b.c]);
        continue;
      }
      rect(g, x, y, b.w, b.h + h, tones[b.c]);
      if (leg === 3 && b.k < 0.3) {
        rect(g, x + 12, y - 90, 15, 95, '#d9d2c3');
        rect(g, x + 12, y - 80, 15, 12, '#c8402f');
      } else if (leg <= 3 || leg === 4) {
        g.beginPath();
        g.moveTo(x - 7, y);
        g.lineTo(x + b.w * 0.5, y - 20 - b.roof * 16);
        g.lineTo(x + b.w + 7, y);
        g.fillStyle = tone(['#7a4a3a', '#4c5a66', '#57494d', '#3f5a57'][b.c], 1);
        g.fill();
      }
      for (let k = 0; k * 24 + 18 < b.w - 12; k++) for (let j = 0; j * 30 + 14 < b.h - 6; j++) rect(g, x + 12 + k * 24, y + 14 + j * 30, 11, 14, (k * 7 + j * 3 + b.c) % 5 === 0 ? '#ffe28a' : tone(tones[b.c].length === 7 ? tones[b.c] : '#888888', 0.72));
    }
  }
  // 線路ぎわ: 電柱が、すぐに通りすぎる
  const near = look.far * 2.1;
  rect(g, x0, base - h * 0.1, w, h * 0.1, sky.snow ? '#e9edec' : '#7d8468');
  for (let k = -1; k < 4; k++) rect(g, x0 + ((((k * 520 - near) % 1560) + 1560) % 1560) - 120, y0, 11, h, '#55504f');
  if (sky.rain) {
    g.strokeStyle = 'rgb(255 255 255 / 0.5)';
    g.lineWidth = 2;
    g.beginPath();
    for (let k = 0; k < 60; k++) {
      const x = x0 + ((k * 137 + 1e5 - look.clock * 90 * (0.2 + look.speed)) % w);
      const y = y0 + ((k * 71 + look.clock * 260) % h);
      g.moveTo(x, y);
      g.lineTo(x - 5 - look.speed * 26, y + 16);
    }
    g.stroke();
  }
  if (sky.snow) {
    g.fillStyle = '#ffffff';
    for (let k = 0; k < 70; k++) {
      const x = x0 + ((((k * 173 - look.clock * 420 * (0.05 + look.speed)) % w) + w) % w);
      const y = y0 + ((k * 89 + look.clock * 60) % h);
      g.beginPath();
      g.ellipse(x, y, 3.4 + look.speed * 5, 3.4, 0, 0, TAU);
      g.fill();
    }
  }
  // ホーム
  if (look.home !== null) {
    const x = x0 + look.home * (w + 900);
    rect(g, x - 500, y0, w + 1000, h, '#d9d3c4');
    rect(g, x - 500, base - h * 0.2, w + 1000, h * 0.2, '#a8a294');
    rect(g, x - 500, base - h * 0.2, w + 1000, 7, '#f0c419');
    for (let k = -1; k < w / 300 + 2; k++) rect(g, x + k * 330 - 90, y0, 20, h, '#8d9a92');
  }
}

function cloth() {
  const c = document.createElement('canvas');
  const s = stage.s * (window.devicePixelRatio > 1 ? 2 : 1);
  c.width = Math.ceil(620 * s);
  c.height = Math.ceil(210 * s);
  const g = c.getContext('2d');
  g.scale(s, s);
  const r = mulberry(4);
  for (let i = 0; i < SEATS; i++) {
    g.beginPath();
    g.roundRect(10 + i * 100 + 1, 0, 98, 150, [16, 16, 4, 4]);
    g.fillStyle = '#b8352b';
    g.fill();
    g.beginPath();
    g.roundRect(10 + i * 100 + 1, 146, 98, 46, 10);
    g.fillStyle = '#9c2a23';
    g.fill();
  }
  // 毛ばだった布
  for (let k = 0; k < 5200; k++) {
    const x = 11 + r() * 598;
    const y = 4 + r() * 184;
    g.fillStyle = r() < 0.5 ? 'rgb(255 190 150 / 0.13)' : 'rgb(60 0 10 / 0.13)';
    g.fillRect(x, y, 1.6, 3.6);
  }
  return c;
}

/** 駅の名前の板。つり革の輪より上に、手前へつるす（窓の中だと、頭と輪にかくれる） */
function board(g, look) {
  if (look.home === null) return;
  const a = Math.min(1, (0.5 - Math.abs(look.home)) / 0.3);
  if (a <= 0) return;
  const { w, pole, ring, top } = stage;
  const low = ring - 30;
  const high = Math.max(62, Math.min(92, low - Math.max(top + 2, pole - 20)));
  const y = low - high;
  const mid = w / 2;
  g.save();
  g.globalAlpha = a;
  if (y > pole) for (const k of [-110, 104]) rect(g, mid + k, pole, 6, y - pole + 4, '#5b5a60');
  g.beginPath();
  g.roundRect(mid - 130, y, 260, high, 10);
  g.fillStyle = '#ffffff';
  g.fill();
  g.lineWidth = 6;
  g.strokeStyle = '#1d1b22';
  g.stroke();
  rect(g, mid - 127, y + high - 17, 254, 9, '#c8402f');
  g.fillStyle = '#1d1b22';
  g.font = `400 ${Math.round(high * 0.6)}px Eki, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(STOPS[look.stop] ?? '', mid, y + (high - 17) / 2 + 3);
  g.textBaseline = 'alphabetic';
  g.restore();
}
/** 「あなた」の黄色いラベル */
function you(g, x, y) {
  g.beginPath();
  g.roundRect(x - 46, y - 19, 92, 38, 19);
  g.fillStyle = '#ffd91a';
  g.fill();
  g.lineWidth = 3;
  g.strokeStyle = '#1d1b22';
  g.stroke();
  g.fillStyle = '#1d1b22';
  g.font = '800 23px "Hiragino Sans","Noto Sans JP",sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('あなた', x, y + 1);
  g.textBaseline = 'alphabetic';
}

/** look: { day, leg, stop, far, clock, speed, home, sway, pairs 歩いている人, mineLabel, dark } */
export function draw(g, s, look) {
  const { w, h, seat, pole, ring, floor, top } = stage;
  g.save();
  g.scale(stage.s, stage.s);
  // 壁と、窓
  rect(g, 0, 0, w, h, '#d8ddd0');
  const winTop = Math.min(ring - 24, seat - 350);
  const winLow = seat - 96;
  const x0 = stage.left - 34;
  const winW = SEATS * 100 + 68;
  g.save();
  g.beginPath();
  g.roundRect(x0, winTop, winW, winLow - winTop, 26);
  g.clip();
  outside(g, look, x0, winTop, winW, winLow - winTop);
  g.restore();
  g.lineWidth = 12;
  g.strokeStyle = '#a9b3a8';
  g.beginPath();
  g.roundRect(x0, winTop, winW, winLow - winTop, 26);
  g.stroke();
  g.lineWidth = 3;
  g.strokeStyle = '#eef1e8';
  g.stroke();
  // 幅の広い画面では、両はじにドア
  if (stage.left > 150) for (const k of [-1, 1]) {
    const dx = k < 0 ? stage.left - 60 - Math.min(230, stage.left - 60) : stage.left + SEATS * 100 + 60;
    const dw = Math.min(230, stage.left - 60);
    rect(g, dx, winTop - 60, dw, floor - winTop + 60, '#c3cabd');
    g.save();
    g.beginPath();
    g.roundRect(dx + 16, winTop - 20, dw - 32, 250, 18);
    g.clip();
    outside(g, look, dx + 16, winTop - 20, dw - 32, 250);
    g.restore();
    const open = look.door * (dw / 2);
    if (look.door > 0) rect(g, dx + dw / 2 - open, winTop - 50, open * 2, floor - winTop + 50, '#efe9d8');
    rect(g, dx + dw / 2 - 1.5, winTop - 60, 3, floor - winTop + 60, open ? 'transparent' : '#8b958a');
  }
  // 床
  rect(g, 0, floor - 34, w, h - floor + 34, '#8b8478');
  rect(g, 0, floor - 34, w, 5, '#6d675d');
  for (let k = 0; k < 40; k++) rect(g, (k * 211) % w, floor + ((k * 47) % Math.max(20, h - floor)), 22, 2.5, 'rgb(255 255 255 / 0.13)');
  // 座席
  bench ??= cloth();
  rect(g, stage.left - 12, seat + 4, 624, floor - seat - 38, '#5f5a55');
  g.drawImage(bench, stage.left - 10, seat - 146, 620, 210);
  for (const x of [stage.left - 16, stage.left + 604]) {
    g.beginPath();
    g.roundRect(x, seat - 190, 12, floor - seat + 160, 6);
    g.fillStyle = '#eef0ea';
    g.fill();
  }

  // すわっている人
  const sway = look.sway;
  s.seats.forEach((p, i) => {
    if (!p || p.id === 'me') return;
    const rise = look.rise?.[i] ?? 0;
    const enter = look.enter?.[i] ?? 1;
    if (enter <= 0) return;
    g.save();
    g.translate(at(i), seat);
    g.globalAlpha = Math.min(1, enter * 2);
    person(g, p.id === 'new' ? `new${(i * 3 + look.day) % 4}` : LOOKS[p.id] ? p.id : 'new0', p.has, posing(s, p, i, look, rise));
    g.restore();
  });
  if (s.seat >= 0) mine(g, s.seat, look, s.peek);
  // 旅行かばんが、足もとをころがっていく。ねている人は、よけない（立っている人の、うしろを通る）
  s.seats.forEach((p, i) => {
    if (p?.act && p.kind === 'feet') suitcase(g, at(i) - 190 + (p.act.t / ACT_LONG) * 380, seat + 142, p.act.t / ACT_LONG);
  });
  // 降りていく人
  for (const a of look.leaving ?? []) {
    g.save();
    g.globalAlpha = Math.max(0, 1 - Math.max(0, a.k - 0.6) / 0.4);
    g.translate(at(a.seat) + a.dir * a.k * 330, seat + 10 - Math.abs(Math.sin(a.k * 14)) * 5);
    g.scale(1.06, 1.06);
    person(g, LOOKS[a.id] ? a.id : 'new0', a.has, { up: 1, pack: 1, rise: 1, side: a.dir, t: 0 });
    g.restore();
  }
  adverts(g, look);
  // つり革の棒
  if (top > 0) rect(g, 0, 0, w, top, '#c3cabd');
  rect(g, 0, pole - 7, w, 14, '#f2f3ec');
  rect(g, 0, pole + 4, w, 4, '#98a296');
  const live = s.seat >= 0 ? [] : [{ x: s.me.x, mine: true }];
  const hands = [...s.others.map((o) => ({ x: o.x, id: o.id })), ...live];
  for (let i = 0; i < SEATS; i++) {
    const held = hands.find((o) => Math.abs(o.x - i) < 0.12);
    const swing = held ? sway * 0.03 : sway * 0.12 + Math.sin(look.clock * 3 + i) * 0.03 * (0.3 + look.speed);
    strap(g, at(i), pole, ring, swing, held);
  }
  for (const o of hands) {
    g.save();
    g.translate(at(o.x) + sway * 2, 0);
    strapHand(g, o.mine ? LOOKS.me.coat : SLEEVES[o.id] ?? SLEEVES.r1, ring);
    g.translate(sway * 3, seat + 88);
    behind(g, o.mine ? 'me' : o.id, h - seat, o.mine ? 1 : 0.78);
    g.restore();
  }
  if (s.nap) dozers(g, s, look);
  if (look.memo) memo(g, s, look);
  board(g, look);
  if (look.label) {
    if (live.length) you(g, at(s.me.x) + sway * 5, seat + 174);
    else if (s.seat >= 0) you(g, at(s.seat), seat - 34);
  }
  if (look.dark) {
    g.fillStyle = `rgb(18 16 24 / ${look.dark})`;
    g.fillRect(0, 0, w, h);
  }
  g.restore();
}

/** 棒の上があいている画面では、中づり広告と網だな */
const ADS = [
  ['#f3c51d', '#1d1b22', '左だけの', '長ぐつ市'],
  ['#2f6f8f', '#ffffff', '灯台まで', '1日きっぷ'],
  ['#f7f4ea', '#c8402f', 'おしずかに', '1駅ねむる'],
];
function adverts(g, look) {
  const { w, top, pole } = stage;
  const room = pole - 14 - top;
  if (room < 110) return;
  const high = Math.min(170, room - 24);
  const wide = Math.min(190, (Math.min(w, 760) - 60) / 3);
  ADS.forEach(([paper, ink, a, b], i) => {
    g.save();
    g.translate(w / 2 + (i - 1) * (wide + 14), top);
    g.rotate(look.sway * (0.035 + i * 0.006));
    g.fillStyle = '#7d877c';
    g.fillRect(-wide / 2, 0, wide, 7);
    g.fillStyle = paper;
    g.fillRect(-wide / 2, 7, wide, high);
    g.fillStyle = ink;
    g.textAlign = 'center';
    const size = Math.min(wide / 5.4, high / 3.2);
    g.font = `400 ${size}px Eki, sans-serif`;
    g.fillText(a, 0, 7 + high * 0.38);
    g.font = `400 ${size * 1.12}px Eki, sans-serif`;
    g.fillText(b, 0, 7 + high * 0.38 + size * 1.35);
    if (high > 100) {
      g.fillRect(-wide / 2 + 10, 7 + high - 20, wide - 20, 6);
    }
    g.restore();
  });
}

/** 空いているつり革は、白く光る。ほかの人がにぎっているものは、灰色 */
function strap(g, x, pole, ring, swing, held) {
  const mine = held?.mine;
  g.save();
  g.translate(x, pole);
  g.rotate(swing);
  const d = ring - pole;
  rect(g, -5, -10, 10, d - 32, mine ? '#e0b800' : '#5b5a60');
  g.beginPath();
  g.roundRect(-12, -13, 24, 24, 5);
  g.fillStyle = '#5b5a60';
  g.fill();
  g.beginPath();
  g.arc(0, d - 14, 24, 0, TAU);
  if (!held) {
    g.lineWidth = 22;
    g.strokeStyle = 'rgb(255 255 255 / 0.55)';
    g.stroke();
  }
  g.lineWidth = 9;
  g.strokeStyle = '#8f8b80';
  g.stroke();
  g.lineWidth = 6.5;
  g.strokeStyle = mine ? '#ffd91a' : held ? '#a7a499' : '#ffffff';
  g.stroke();
  g.restore();
}

/** したくの見え方。fidget は顔を上げるだけ。本当に降りる人は、かばんも持つ */
function posing(s, p, i, look, rise) {
  const t = look.clock + i * 1.7;
  const tell = telling(s, p);
  const k = tell ? Math.min(1, (look.told?.[i] ?? 0) / 0.35) : 0;
  const leaving = s.phase === 'halt' && s.up?.[i];
  const base = { t, tilt: Math.sin(t * 0.7) * 0.02 + look.sway * 0.03 };
  if (p.state) return dozing(p, i, look, rise, s, base);
  if (p.call) return { ...base, up: 1, side: p.call, tilt: p.call * 0.12 };
  if (leaving) return { ...base, up: 1, pack: 1, rise, side: 0.4 };
  if (p.way === 'sleep') return { ...base, shut: true, up: 0.15, tilt: Math.sin(t * 0.8) * 0.13 + 0.1 * (i % 2 ? 1 : -1) + look.sway * 0.05 };
  if (tell) return { ...base, up: k, pack: tell === 2 ? k : 0, side: Math.sin(t * 2.4) };
  // ふだん: 下を見ている。ときどき、まばたき
  const reads = LOOKS[p.id]?.hold;
  return { ...base, up: reads || /^(new|r\d)/.test(p.id) ? 0 : 0.12, shut: /^(new|r\d)/.test(p.id) && i % 2 === 0, side: Math.sin(t * 0.37) * 0.5 };
}
/** みんなねている電車: となりがいないと、そちらへかたむく */
function dozing(p, i, look, rise, s, base) {
  const { t } = base;
  if (p.state === 'zzz' && p.act && p.kind === 'eye') {
    // 目をあけて、駅の板のほうを見る
    const k = Math.min(1, p.act.t / 0.2, (ACT_LONG - p.act.t) / 0.2);
    return { ...base, up: Math.max(0, k), shut: k < 0.5, side: i < 3 ? 1 : -1, tilt: (i < 3 ? 0.06 : -0.06) * k };
  }
  if (p.state === 'zzz') {
    const empty = i > 0 && !s.seats[i - 1] ? -1 : i < SEATS - 1 && !s.seats[i + 1] ? 1 : 0;
    const side = empty || (i % 2 ? 1 : -1);
    const tuck = p.act && p.kind === 'feet' ? Math.max(0, Math.min(1, (p.act.t - 0.45) / 0.2, (ACT_LONG - p.act.t) / 0.25)) : 0;
    return { ...base, tuck, shut: true, up: 0.1, tilt: side * (empty ? 0.3 : 0.15) + Math.sin(t * (p.deep ? 1.9 : 0.8)) * (p.deep ? 0.1 : 0.06) + look.sway * 0.05 };
  }
  const k = Math.min(1, p.since / 0.25);
  if (p.state === 'huh') return { ...base, up: k, side: Math.sin(t * 1.4) * 0.4, tilt: 0.1 };
  return { ...base, up: k, pack: k, rise, side: rise ? 0.4 : Math.sin(t * (p.state === 'oh' ? 11 : 3)) * 0.8 };
}
/** いびきの人の、はなちょうちん。たたいている音も */
function dozers(g, s, look) {
  s.seats.forEach((p, i) => {
    if (p?.state !== 'zzz') return;
    const small = LOOKS[p.id]?.small ? 34 : 0;
    if (p.deep) {
      const k = 0.5 + 0.5 * Math.sin(look.clock * 1.9 + i);
      const r = 6 + k * 15;
      g.beginPath();
      g.arc(at(i) + 12 + r * 0.8, stage.seat - 180 + small + r * 0.5, r, 0, TAU);
      g.fillStyle = 'rgb(214 240 250 / 0.82)';
      g.fill();
      g.lineWidth = 2.5;
      g.strokeStyle = '#4d83a8';
      g.stroke();
    }
    if (p.act && p.kind === 'eye' && p.act.t > 0.15) word(g, 'ちら', at(i) + (i < 3 ? 40 : -40), stage.seat - 138 + small, i < 3 ? 0.15 : -0.15);
    if (p.act && p.kind === 'feet' && p.act.t > 0.55) word(g, 'ひょい', at(i) + 34, stage.seat + 28, -0.15);
    // 起こしに行く人の頭の上に、起きるまでの輪
    if (s.aim && s.me.to === i) {
      const y = stage.seat - 262 + small;
      g.beginPath();
      g.arc(at(i), y, 19, 0, TAU);
      g.fillStyle = '#1d1b22';
      g.fill();
      g.beginPath();
      g.arc(at(i), y, 12, -TAU / 4, -TAU / 4 + TAU * Math.min(1, s.tap / need(p)));
      g.lineWidth = 9;
      g.strokeStyle = '#ffd91a';
      g.stroke();
    }
    if (s.tap > 0 && s.me.to === i) {
      const n = Math.floor(s.tap / 0.28);
      word(g, 'トン', at(i) + (n % 2 ? 40 : -40), stage.seat - 100 + small - (s.tap % 0.28) * 40, n % 2 ? 0.2 : -0.2);
    }
  });
}
/** 音や動きの、大きな字 */
function word(g, text, x, y, turn) {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.font = '400 30px Eki, sans-serif';
  g.textAlign = 'center';
  g.lineWidth = 7;
  g.lineJoin = 'round';
  g.strokeStyle = '#1d1b22';
  g.strokeText(text, 0, 0);
  g.fillStyle = '#ffd91a';
  g.fillText(text, 0, 0);
  g.restore();
}
function suitcase(g, x, y, k) {
  g.save();
  g.translate(x, y);
  g.scale(0.82, 0.82);
  g.rotate(Math.sin(k * 30) * 0.04);
  g.lineWidth = 3;
  g.strokeStyle = '#1d1b22';
  for (const w of [-20, 20]) {
    g.beginPath();
    g.arc(w, -3, 6, 0, TAU);
    g.fillStyle = '#1d1b22';
    g.fill();
  }
  g.beginPath();
  g.roundRect(-13, -84, 26, 24, 5);
  g.stroke();
  g.beginPath();
  g.roundRect(-29, -66, 58, 60, 9);
  g.fillStyle = '#2f6f8f';
  g.fill();
  g.stroke();
  for (const w of [-12, 12]) rect(g, w - 3, -66, 6, 60, '#24566f');
  g.restore();
}
/** おぼえ書き: 降りるのを見た人の足もとに、駅の名前 */
function memo(g, s, look) {
  g.font = '400 24px Eki, sans-serif';
  g.textAlign = 'center';
  s.seats.forEach((p, i) => {
    const text = p && look.memo[p.id] && look.memo[p.id] + (look.odd(p) ? '？' : '');
    if (!text || (look.rise?.[i] ?? 0) > 0) return;
    g.beginPath();
    g.roundRect(at(i) - (look.odd(p) ? 45 : 33), stage.seat + 48, look.odd(p) ? 90 : 66, 34, 6);
    g.fillStyle = '#ffffff';
    g.fill();
    g.fillStyle = '#1d1b22';
    g.fillText(text, at(i), stage.seat + 74);
  });
}
/** すわれた。黄色いコートの、ねむそうな自分 */
function mine(g, i, look, peek) {
  g.save();
  g.translate(at(i), stage.seat);
  const nod = peek ? 0.04 : Math.sin(look.clock * 0.9) * 0.06 + 0.1;
  person(g, 'me', undefined, { up: peek ? 0.3 : 0.1, shut: true, peek, tilt: nod, t: look.clock });
  g.restore();
}
/** 土曜日の終わり: ホームから見た電車。gone 0..1 で走り去る */
export function platform(g, s, look, gone) {
  const { w, h, seat, floor, top } = stage;
  g.save();
  g.scale(stage.s, stage.s);
  rect(g, 0, 0, w, h, '#ffdf9e');
  outside(g, { ...look, home: null, leg: 7 }, 0, 0, w, floor);
  const x = gone * gone * (w + 1500);
  const y0 = Math.max(top + 10, seat - 430);
  g.save();
  g.translate(x, 0);
  const wide = Math.max(w, 640) + 900;
  rect(g, -900, y0, wide, floor - y0 - 6, '#efe9d8');
  rect(g, -900, y0, wide, 16, '#a9b3a8');
  rect(g, -900, seat + 16, wide, 34, '#c8402f');
  rect(g, -900, floor - 26, wide, 30, '#4b4a50');
  const x0 = stage.left - 20;
  for (const k of [0, -1]) {
    const wx = x0 + k * 800;
    g.save();
    g.beginPath();
    g.roundRect(wx, y0 + 70, 640, seat - y0 - 78, 22);
    g.clip();
    rect(g, wx, y0, 640, seat - y0, '#d8ddd0');
    if (k === 0) {
      rect(g, wx, seat - 150, 640, 160, '#b8352b');
      for (const i of [1, 2]) {
        g.save();
        g.translate(at(i), seat + 6);
        const p = s.seats[i];
        person(g, p.id, p.has, i === 2 ? { up: 1, side: 0.8, tilt: 0.1, t: look.clock } : { up: 0, t: look.clock });
        g.restore();
      }
      for (let i = 0; i < SEATS; i++) strap(g, at(i), y0 + 66, y0 + 150, Math.sin(look.clock * 2 + i) * 0.05, false);
    }
    g.restore();
    g.lineWidth = 10;
    g.strokeStyle = '#a9b3a8';
    g.beginPath();
    g.roundRect(wx, y0 + 70, 640, seat - y0 - 78, 22);
    g.stroke();
  }
  g.restore();
  rect(g, 0, floor, w, h - floor, '#a8a294');
  rect(g, 0, floor + 8, w, 14, '#f0c419');
  // わたし
  g.save();
  g.translate(w * 0.5 + 170, floor + 60);
  g.scale(1.15, 1.15);
  me(g);
  g.restore();
  g.restore();
}
/** ホームに立つ自分（うしろから） */
function me(g) {
  for (const k of [-1, 1]) {
    rect(g, k * 15 - 11, -92, 22, 88, LOOKS.me.legs);
    g.beginPath();
    g.ellipse(k * 16, -4, 15, 8, 0, 0, TAU);
    g.fillStyle = LOOKS.me.shoe;
    g.fill();
  }
  g.translate(0, -232);
  behind(g, 'me', 162, 1);
}
