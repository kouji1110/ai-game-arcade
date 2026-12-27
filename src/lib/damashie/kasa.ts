/**
 * Two red strings stretched before the ribs of an opened paper umbrella (Hering): they seem to swell apart in the middle. `real`: they do.
 * The knob takes the ribs away and lays a yellow ruler along each.
 */
type C = CanvasRenderingContext2D;
export const KASA = { x: 500, y: 375, at: 105, bow: 30 };
/** How high the string above the middle (`way` -1) or below it (1) runs at `x`. */
export function cordAt(way: -1 | 1, x: number, real: number): number {
  const u = (x - KASA.x) / 500;
  return KASA.y + way * (KASA.at + real * KASA.bow * (1 - u * u));
}
export function kasa(c: C, k: number, _t = 0, real = 0) {
  const e = k * k * (3 - 2 * k);
  const { x, y } = KASA;
  // A snowy evening behind, the umbrella's paper in front of it
  c.fillStyle = '#24344f';
  c.fillRect(0, 0, 1000, 750);
  c.fillStyle = '#eef2f8';
  for (const [sx, sy, r] of [[34, 40, 9], [92, 22, 5], [22, 118, 4], [958, 34, 7], [902, 14, 4], [976, 120, 5], [40, 704, 6], [110, 730, 9], [18, 628, 4], [962, 700, 9], [892, 734, 5], [978, 622, 6]] as const) {
    c.beginPath();
    c.arc(sx, sy, r, 0, 7);
    c.fill();
  }
  const disc = (r: number, color: string) => {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
  };
  disc(560, '#8c2f27');
  disc(532, '#f3ead2');
  c.globalAlpha = 1 - e;
  // Seen from inside: bamboo ribs from the hub to the edge
  c.strokeStyle = '#4a3320';
  c.lineWidth = 7;
  c.lineCap = 'butt';
  for (let i = 0; i < 48; i++) {
    const a = ((i + 0.5) / 48) * Math.PI * 2;
    c.beginPath();
    c.moveTo(x + Math.cos(a) * 30, y + Math.sin(a) * 30);
    c.lineTo(x + Math.cos(a) * 540, y + Math.sin(a) * 540);
    c.stroke();
  }
  disc(46, '#4a3320');
  disc(24, '#a07a4c');
  c.globalAlpha = 1;
  c.lineCap = 'round';
  for (const way of [-1, 1] as const) {
    c.strokeStyle = '#d2291f';
    c.lineWidth = 12;
    c.beginPath();
    for (let at = -20; at <= 1020; at += 10) {
      const to: [number, number] = [at, cordAt(way, at, real)];
      if (at === -20) c.moveTo(...to);
      else c.lineTo(...to);
    }
    c.stroke();
  }
  if (k <= 0.3) return;
  c.globalAlpha = Math.min(1, (k - 0.3) / 0.5);
  // A ruler from end to end of each, touching it at both ends
  c.fillStyle = '#0f1014';
  for (const way of [-1, 1] as const) c.fillRect(0, cordAt(way, 0, real) - 2, 1000, 4);
  c.globalAlpha = 1;
}
