/* ステージの景色。地面の角は、そのままの形で描く（道の絵は draw.js の road）。 */
import { INKS, flag } from './draw.js';
import { STAGES } from './stages.js';

const [GROUND, DARK, SKY, WATER] = ['#e9744c', '#a9452a', '#ff9f7a', '#63b4d8'];
const BIG = 900;

/** held は、板ごとの、のられてからの秒。ends は、前の練習でみんなが止まった所。 */
export function scene(c, stage, { x0, x1, bottom, world = null, ends = [], time = 0, rung = false, plain = false }) {
  const { land, roof, bell, wind, planks, water, goal } = stage;
  const text = (s, x, y, size, color) => {
    c.fillStyle = color;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${size}px 'Hiragino Sans','Noto Sans JP','Yu Gothic UI',sans-serif`;
    c.fillText(s, x, y);
  };
  if (wind && !plain) {
    c.strokeStyle = '#ffd2bd';
    c.lineCap = 'round';
    for (let i = 0; i < 16; i++) {
      const y = -30 - ((i * 53) % 330);
      const wide = x1 - x0 + 200;
      const x = x0 + ((((i * 211 - time * (180 - y)) % wide) + wide) % wide) - 100;
      c.lineWidth = 3 + -y / 90;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + 40 - y / 4, y);
      c.stroke();
    }
  }
  // 穴の奥は、暗く
  c.fillStyle = DARK;
  c.fillRect(x0, 2, x1 - x0, bottom);
  if (water) {
    c.fillStyle = WATER;
    c.beginPath();
    c.moveTo(water.x0, water.y);
    for (let x = water.x0; x <= water.x1; x += 10) c.lineTo(x, water.y + (plain ? 0 : 3 * Math.sin(x / 22 + time * 3)));
    c.lineTo(water.x1, 400);
    c.lineTo(water.x0, 400);
    c.fill();
  }
  c.fillStyle = GROUND;
  c.beginPath();
  c.moveTo(land[0][0], bottom);
  for (const [x, y] of land) c.lineTo(x, y);
  c.lineTo(land[land.length - 1][0], bottom);
  c.fill();
  if (!plain) for (let m = Math.max(0, Math.ceil(x0 / 200)) * 2; m * 100 <= x1; m += 2) {
    const g = stage.y(m * 100);
    if (g > 60 || (water && m * 100 > water.x0 && m * 100 < water.x1)) continue;
    c.fillStyle = DARK;
    c.fillRect(m * 100 - 2, g + 8, 4, 18);
    text(`${m}m`, m * 100, g + 44, 22, DARK);
  }
  for (const r of roof || []) {
    c.fillStyle = GROUND;
    c.fillRect(r.x0, -BIG, r.x1 - r.x0, BIG + r.y);
    c.fillStyle = INKS[0];
    c.fillRect(r.x0, r.y - 7, r.x1 - r.x0, 7);
  }
  if (planks) {
    const wide = (planks.x1 - planks.x0) / planks.n;
    for (let i = 0; i < planks.n; i++) {
      const t = world ? world.held[i] : -1;
      const drop = world && t > world.hold ? (t - world.hold) ** 2 * 600 : 0;
      const shake = t >= 0 && !drop ? Math.sin(t * 60) * 2 : 0;
      if (drop > 500) continue;
      c.fillStyle = t >= 0 ? '#ffffff' : '#ffe2b8';
      c.strokeStyle = INKS[0];
      c.lineWidth = 4;
      c.beginPath();
      c.roundRect(planks.x0 + i * wide + 3, planks.y + drop + shake, wide - 6, 14, 5);
      c.fill();
      c.stroke();
    }
  }
  if (bell) {
    c.strokeStyle = INKS[0];
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(bell.x, -BIG);
    c.lineTo(bell.x, bell.y - 18);
    c.stroke();
    c.save();
    c.translate(bell.x, bell.y);
    c.rotate(rung ? Math.sin(time * 26) * 0.4 : 0);
    c.fillStyle = '#ffe500';
    c.beginPath();
    c.arc(0, 0, bell.r, 0, 7);
    c.fill();
    c.stroke();
    c.fillStyle = INKS[0];
    c.fillRect(-9, 3, 18, 4);
    c.beginPath();
    c.arc(0, 11, 4, 0, 7);
    c.fill();
    c.restore();
  } else if (goal) flag(c, goal, stage.y(goal), '#ffe500', plain ? '' : 'ゴール');
  // 前の回に、だめだった所
  c.strokeStyle = '#ffffff';
  c.lineWidth = 5;
  c.lineCap = 'round';
  for (const x of ends) {
    const y = Math.min(stage.y(x), 60) - 12;
    c.beginPath();
    c.moveTo(x - 8, y - 8);
    c.lineTo(x + 8, y + 8);
    c.moveTo(x + 8, y - 8);
    c.lineTo(x - 8, y + 8);
    c.stroke();
  }
}
/** 一覧の小さな絵: はじめからゴールまでを1枚に。 */
export function card(c, id, w, h) {
  const stage = STAGES.find((s) => s.id === id);
  const long = stage.bell ? stage.bell.x + 130 : stage.goal + 90;
  const k = Math.min(w / (long + 60), h / (stage.bell ? 400 : 290));
  c.fillStyle = SKY;
  c.fillRect(0, 0, w, h);
  c.translate((w - (long + 60) * k) / 2, h * (stage.bell ? 0.88 : 0.68));
  c.scale(k, k);
  c.translate(60, 0);
  const side = w / k;
  scene(c, stage, { x0: -side, x1: long + side, bottom: h / k, plain: true });
}
