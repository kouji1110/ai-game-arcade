/* 車内と、窓の外。人は people.js */
import { LOOKS, SLEEVES, person, stander, tone } from './people.js';
import { SEATS, STOPS, mulberry, telling } from './logic.js';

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
    const mid = x + w / 2;
    g.beginPath();
    g.roundRect(mid - 150, y0 + 14, 300, 92, 8);
    g.fillStyle = '#ffffff';
    g.fill();
    rect(g, mid - 150, y0 + 78, 300, 14, '#c8402f');
    g.beginPath();
    g.arc(mid, y0 + 85, 12, 0, TAU);
    g.fillStyle = '#ffffff';
    g.fill();
    g.lineWidth = 6;
    g.strokeStyle = '#1d1b22';
    g.stroke();
    g.fillStyle = '#1d1b22';
    g.font = `400 46px Eki, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(STOPS[look.stop] ?? '', mid, y0 + 47);
    g.textBaseline = 'alphabetic';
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
  if (look.memo) memo(g, s, look);
  if (s.seat >= 0) mine(g, s.seat, look, s.peek);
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
    strap(g, at(i), pole, ring, swing, held?.mine);
  }
  for (const o of hands) {
    g.save();
    g.translate(at(o.x) + sway * 2, 0);
    if (o.mine) stander(g, '#2b2a33', true, ring, floor + 10, sway);
    else stander(g, SLEEVES[o.id] ?? SLEEVES.r1, false, ring, floor + 10, sway);
    g.restore();
  }
  if (live.length && look.label) {
    const x = at(s.me.x);
    g.beginPath();
    g.roundRect(x - 44, floor + 22, 88, 34, 17);
    g.fillStyle = '#ffd91a';
    g.fill();
    g.fillStyle = '#1d1b22';
    g.font = '800 21px "Hiragino Sans","Noto Sans JP",sans-serif';
    g.textAlign = 'center';
    g.fillText('あなた', x, floor + 46);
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

function strap(g, x, pole, ring, swing, mine) {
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
  g.lineWidth = 9;
  g.strokeStyle = '#8f8b80';
  g.stroke();
  g.lineWidth = 6.5;
  g.strokeStyle = mine ? '#ffd91a' : '#ffffff';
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
  if (p.call) return { ...base, up: 1, side: p.call, tilt: p.call * 0.12 };
  if (leaving) return { ...base, up: 1, pack: 1, rise, side: 0.4 };
  if (p.way === 'sleep') return { ...base, shut: true, up: 0.15, tilt: Math.sin(t * 0.8) * 0.13 + 0.1 * (i % 2 ? 1 : -1) + look.sway * 0.05 };
  if (tell) return { ...base, up: k, pack: tell === 2 ? k : 0, side: Math.sin(t * 2.4) };
  // ふだん: 下を見ている。ときどき、まばたき
  const reads = LOOKS[p.id]?.hold;
  return { ...base, up: reads || /^(new|r\d)/.test(p.id) ? 0 : 0.12, shut: /^(new|r\d)/.test(p.id) && i % 2 === 0, side: Math.sin(t * 0.37) * 0.5 };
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
/** すわれた。自分は、黄色い線の人 */
function mine(g, i, look, peek) {
  g.save();
  g.translate(at(i), stage.seat);
  const nod = peek ? 0.05 : Math.sin(look.clock * 0.9) * 0.08 + 0.1;
  const line = (width, color) => {
    g.lineWidth = width;
    g.strokeStyle = color;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-20, -148);
    g.quadraticCurveTo(-44, -146, -44, -112);
    g.lineTo(-46, 4);
    g.lineTo(-34, 12);
    g.lineTo(-30, 104);
    g.moveTo(20, -148);
    g.quadraticCurveTo(44, -146, 44, -112);
    g.lineTo(46, 4);
    g.lineTo(34, 12);
    g.lineTo(30, 104);
    g.moveTo(-36, 10);
    g.lineTo(36, 10);
    g.moveTo(-40, -60);
    g.quadraticCurveTo(-30, -26, 0, -28);
    g.quadraticCurveTo(30, -26, 40, -60);
    g.stroke();
    g.save();
    g.translate(0, -156);
    g.rotate(nod);
    g.beginPath();
    g.ellipse(0, -36, 29, 37, 0, 0, TAU);
    if (peek) {
      // うす目: 片方だけ、あいている
      g.moveTo(13, -30);
      g.arc(11, -30, 2.4, 0, TAU);
    }
    g.moveTo(-17, -30);
    g.quadraticCurveTo(-12, -25, -7, -30);
    g.moveTo(7, -30);
    g.quadraticCurveTo(12, -25, 17, -30);
    g.stroke();
    g.restore();
  };
  g.fillStyle = 'rgb(29 27 34 / 0.75)';
  g.beginPath();
  g.roundRect(-45, -148, 90, 162, 26);
  g.fill();
  g.beginPath();
  g.ellipse(Math.sin(nod) * 36, -192, 29, 37, nod, 0, TAU);
  g.fill();
  line(10, '#1d1b22');
  line(5, '#ffd91a');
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
/** ホームに立つ、黄色い線の人（うしろから） */
function me(g) {
  for (const [lw, c] of [[11, '#1d1b22'], [5.5, '#ffd91a']]) {
    g.beginPath();
    g.moveTo(-18, -196);
    g.quadraticCurveTo(-46, -192, -46, -160);
    g.lineTo(-44, -80);
    g.lineTo(-24, -80);
    g.lineTo(-22, 0);
    g.lineTo(-4, 0);
    g.lineTo(0, -76);
    g.lineTo(4, 0);
    g.lineTo(22, 0);
    g.lineTo(24, -80);
    g.lineTo(44, -80);
    g.lineTo(46, -160);
    g.quadraticCurveTo(46, -192, 18, -196);
    g.closePath();
    g.moveTo(29, -238);
    g.ellipse(0, -238, 29, 36, 0, 0, TAU);
    if (lw > 6) {
      g.fillStyle = c;
      g.fill();
    }
    g.lineWidth = lw;
    g.strokeStyle = c;
    g.lineJoin = 'round';
    g.stroke();
  }
}
