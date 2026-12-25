/**
 * さかさまの顔（サッチャー錯視）。同じ顔が2つ。右の顔だけ、目と口が上下さかさまに付いている。
 * さかさまのあいだは2つとも笑って見え、頭をもとの向きにもどすと、右だけがこわい顔になる。
 * かえるのは目と口の向きだけ: 場所も大きさも色も、左と同じ関数で描く。
 */
type C = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
export const FACES = [{ x: 258, turned: false }, { x: 742, turned: true }] as const;
/** 目と口のまん中（顔のまん中から） */
export const PARTS = { eyes: [[-62, -28], [62, -28]], mouth: [0, 92] } as const;

const grad = (c: C, x: number, y: number, r: number, a: string, b: string, dx = 0, dy = 0) => {
  const g = c.createRadialGradient(x + dx, y + dy, r * 0.05, x, y, r);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  return g;
};
const blob = (c: C, x: number, y: number, rx: number, ry: number, color: string | CanvasGradient, a = 0) => {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, rx, ry, a, 0, TAU);
  c.fill();
};

function eye(c: C, side: number) {
  c.save();
  c.scale(side, 1);
  // まぶたのくぼみ
  blob(c, 0, -10, 46, 26, 'rgba(150,84,60,.16)');
  const slit = () => {
    c.beginPath();
    c.moveTo(-36, 5);
    c.bezierCurveTo(-24, -22, 14, -26, 38, 2);
    c.bezierCurveTo(20, 15, -14, 18, -36, 5);
    c.closePath();
  };
  slit();
  c.fillStyle = '#fbf6f0';
  c.fill();
  c.save();
  slit();
  c.clip();
  blob(c, 2, -3, 18, 18, grad(c, 2, -3, 18, '#7a4a2a', '#3a2115'));
  blob(c, 2, -3, 8.5, 8.5, '#120c0c');
  blob(c, 8, -10, 4.5, 4.5, '#ffffff');
  c.fillStyle = 'rgba(70,30,20,.28)';
  c.fillRect(-40, -28, 84, 13);
  c.restore();
  // 上のまつげと、二重の線、下まぶた
  c.lineCap = 'round';
  c.strokeStyle = '#2a1714';
  c.lineWidth = 6.5;
  c.beginPath();
  c.moveTo(-36, 5);
  c.bezierCurveTo(-24, -23, 14, -27, 40, 2);
  c.stroke();
  c.lineWidth = 3;
  for (const [x, y, u, v] of [[26, -13, 36, -22], [34, -6, 46, -13], [39, 1, 51, -4]] as const) {
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo((x + u) / 2 + 2, (y + v) / 2, u, v);
    c.stroke();
  }
  c.strokeStyle = 'rgba(140,72,52,.75)';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(-34, -9);
  c.bezierCurveTo(-20, -33, 16, -36, 40, -9);
  c.stroke();
  c.strokeStyle = 'rgba(160,90,70,.6)';
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(-28, 14);
  c.quadraticCurveTo(4, 27, 32, 12);
  c.stroke();
  c.restore();
}

/** 歯を見せて笑った口 */
function mouth(c: C) {
  const open = () => {
    c.beginPath();
    c.moveTo(-62, -13);
    c.bezierCurveTo(-30, -5, 30, -5, 62, -13);
    c.bezierCurveTo(44, 36, -44, 36, -62, -13);
    c.closePath();
  };
  // くちびる
  c.fillStyle = '#c4554f';
  c.beginPath();
  c.moveTo(-72, -17);
  c.bezierCurveTo(-44, -20, -20, -28, 0, -19);
  c.bezierCurveTo(20, -28, 44, -20, 72, -17);
  c.bezierCurveTo(50, 53, -50, 53, -72, -17);
  c.fill();
  open();
  c.fillStyle = '#5a1f22';
  c.fill();
  c.save();
  open();
  c.clip();
  c.fillStyle = '#fffaf2';
  c.beginPath();
  c.moveTo(-64, -20);
  c.lineTo(64, -20);
  c.bezierCurveTo(40, 21, -40, 21, -64, -20);
  c.fill();
  c.strokeStyle = 'rgba(150,120,110,.4)';
  c.lineWidth = 1.6;
  for (const x of [-40, -27, -14, 0, 14, 27, 40]) {
    c.beginPath();
    c.moveTo(x, -14);
    c.lineTo(x * 0.95, 14);
    c.stroke();
  }
  c.restore();
  blob(c, 0, 33, 24, 4.5, 'rgba(255,220,210,.5)');
}

function face(c: C, turned: boolean) {
  // 首と服
  c.fillStyle = grad(c, 0, 230, 90, '#d99a78', '#c17f60');
  c.fillRect(-48, 130, 96, 110);
  c.fillStyle = '#2f7a78';
  c.beginPath();
  c.moveTo(-190, 330);
  c.quadraticCurveTo(-176, 226, -56, 214);
  c.quadraticCurveTo(0, 262, 56, 214);
  c.quadraticCurveTo(176, 226, 190, 330);
  c.fill();
  // うしろの髪、耳
  blob(c, 0, -52, 158, 172, '#2d1f20');
  for (const k of [-1, 1]) {
    blob(c, k * 138, 6, 20, 34, '#d99a78', k * 0.12);
    blob(c, k * 138, 8, 9, 20, '#bd7657', k * 0.12);
  }
  // 顔
  c.beginPath();
  c.moveTo(-134, -40);
  c.bezierCurveTo(-140, 66, -92, 176, 0, 182);
  c.bezierCurveTo(92, 176, 140, 66, 134, -40);
  c.bezierCurveTo(130, -168, -130, -168, -134, -40);
  c.fillStyle = grad(c, 0, 10, 200, '#f9d0b0', '#dc9a76', -34, -44);
  c.fill();
  for (const k of [-1, 1]) blob(c, k * 82, 50, 36, 25, 'rgba(232,112,92,.28)');
  // 前髪
  c.fillStyle = '#2d1f20';
  c.beginPath();
  c.moveTo(-146, 0);
  c.bezierCurveTo(-166, -212, 166, -212, 146, 0);
  c.bezierCurveTo(136, -70, 112, -100, 60, -108);
  c.bezierCurveTo(10, -96, -70, -92, -112, -74);
  c.bezierCurveTo(-132, -54, -138, -30, -146, 0);
  c.fill();
  c.strokeStyle = 'rgba(150,110,100,.35)';
  c.lineWidth = 5;
  c.lineCap = 'round';
  for (const [x, y, u, v] of [[-96, -118, -20, -164], [-60, -110, 26, -160], [84, -124, 40, -160]] as const) {
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo((x + u) / 2 - 6, (y + v) / 2 - 12, u, v);
    c.stroke();
  }
  // まゆ、鼻、ほうれい線
  c.strokeStyle = '#3a2622';
  c.lineWidth = 11;
  for (const k of [-1, 1]) {
    c.beginPath();
    c.moveTo(k * 28, -76);
    c.quadraticCurveTo(k * 66, -94, k * 102, -72);
    c.stroke();
  }
  c.strokeStyle = 'rgba(176,98,72,.75)';
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(-20, 38);
  c.quadraticCurveTo(-26, 52, -10, 52);
  c.quadraticCurveTo(0, 58, 10, 52);
  c.quadraticCurveTo(26, 52, 20, 38);
  c.stroke();
  blob(c, 2, 28, 10, 13, 'rgba(255,240,226,.55)');
  c.strokeStyle = 'rgba(176,98,72,.4)';
  c.lineWidth = 4;
  for (const k of [-1, 1]) {
    c.beginPath();
    c.moveTo(k * 44, 44);
    c.quadraticCurveTo(k * 80, 66, k * 84, 100);
    c.stroke();
  }
  PARTS.eyes.forEach(([x, y], i) => {
    c.save();
    c.translate(x, y);
    if (turned) c.scale(1, -1);
    eye(c, i ? 1 : -1);
    c.restore();
  });
  c.save();
  c.translate(PARTS.mouth[0], PARTS.mouth[1]);
  if (turned) c.scale(1, -1);
  mouth(c);
  c.restore();
}

export function kao(c: C, k: number): void {
  c.fillStyle = '#f0c24a';
  c.fillRect(0, 0, 1000, 750);
  c.fillStyle = '#e6b43a';
  c.fillRect(498, 0, 4, 750);
  const e = k * k * (3 - 2 * k);
  FACES.forEach(({ x, turned }, i) => {
    c.save();
    c.beginPath();
    c.rect(i * 500, 0, 500, 750);
    c.clip();
    c.translate(x, 375);
    c.rotate(Math.PI * (1 - e));
    c.scale(1.28, 1.28);
    c.translate(0, -48);
    face(c, turned);
    c.restore();
  });
}
