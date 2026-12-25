/** 「キリのいい日さがし」の写真: 看板の前で止まった車から見た景色と、数のそろったメーター。送る絵なので、入れた日付は入れない。 */
import { meterGoal, signAt, parkAt, yearPart } from '../lib/kiriban-meter';
import type { Stop } from './kiriban-drive';
import { drawRoad, signBox, viewOf } from './kiriban-road';

const [W, H, GLASS] = [1080, 1350, 960];

export function kiribanPhoto(s: Stop, display: string): HTMLCanvasElement {
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const c = canvas.getContext('2d')!;
  // 画面と同じ絵を、2倍半の細かさで
  const k = 2.5;
  const v = viewOf(W / k, GLASS / k, 14);
  const z = signAt(-1) - parkAt(-1);
  c.scale(k, k);
  drawRoad(c, v, 0, yearPart(s.m.at), [signAt(-1)]);
  const b = signBox(v, z);
  c.setTransform(k, 0, 0, k, b.x * k, b.y * k);
  c.scale(b.w / 360, b.w / 360);
  const plate = (color: string, m: number, r: number) => {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(m, m, 360 - m * 2, 168 - m * 2, r);
    c.fill();
  };
  plate('#0c5f45', -4, 18);
  plate('#fff', 0, 14);
  plate('#0c5f45', 5, 9);
  c.fillStyle = '#fff';
  c.textBaseline = 'alphabetic';
  /** まんなかに、はみ出さない大きさで。 */
  const put = (parts: readonly [string, number][], y: number, room: number, x = 180) => {
    const width = (f: number) => parts.reduce((n, [text, size]) => ((c.font = `800 ${size * f}px ${display}`), n + c.measureText(text).width), 0);
    const fit = Math.min(1, room / width(1));
    let at = x - width(fit) / 2;
    c.textAlign = 'left';
    for (const [text, size] of parts) {
      c.font = `800 ${size * fit}px ${display}`;
      c.fillText(text, at, y);
      at += c.measureText(text).width;
    }
  };
  put([[s.num, 74], [s.unit, 37]], 82, 320);
  put([[s.when, 25]], 118, 320);
  put([[s.what, 18]], 146, 320);

  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = '#1b1d22';
  c.beginPath();
  c.ellipse(W / 2, GLASS + 60, W * 0.62, 130, 0, 0, 7);
  c.fill();
  c.fillRect(0, GLASS + 60, W, H);
  // メーター: 数がぜんぶそろっている
  const digits = [...String(meterGoal(s.m)).padStart(4, '0')];
  const cell = Math.min(150, (W - 140) / digits.length);
  const high = cell * 1.32;
  const left = (W - cell * digits.length) / 2;
  const top = GLASS + 10 + (190 - high) / 2;
  c.fillStyle = '#000';
  c.beginPath();
  c.roundRect(left - 12, top - 12, cell * digits.length + 24, high + 24, 16);
  c.fill();
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  digits.forEach((d, i) => {
    const x = left + cell * i;
    c.fillStyle = '#ffe500';
    c.fillRect(x + 2, top, cell - 4, high);
    c.fillStyle = '#17171a';
    c.font = `800 ${cell * 1.05}px ${display}`;
    c.fillText(d, x + cell / 2, top + high * 0.54);
  });
  c.fillStyle = '#fff';
  c.textBaseline = 'alphabetic';
  put([[`${s.when}、${s.what}`, 46]], GLASS + 285, W - 120, W / 2);
  c.globalAlpha = 0.75;
  put([['キリのいい日さがし  ai.degucha.com/tools/kiriban/', 28]], GLASS + 345, W - 120, W / 2);
  return canvas;
}
