/** The rope of /lab/omikuji/: slips hung one after another, row under row, as large as lets all of them hang there. */
const INK = '#0f1014';
const PLAIN = '#8a8d99';
const ROPE = '#c9a86a';

/** The first `hung` of `slips` (true = 大吉). `from`: where the last press began; one person's slips are underlined. */
export function rope(c: CanvasRenderingContext2D, w: number, h: number, hi: string, slips: readonly boolean[], hung: number, from: number): void {
  c.fillStyle = INK;
  c.fillRect(0, 0, w, h);
  const pad = 10;
  // One size for the whole of what is coming, so that nothing jumps while they are tied.
  let cell = 26;
  const rows = () => Math.ceil(slips.length / Math.floor((w - pad * 2) / cell));
  while (cell > 2 && rows() * cell * 2.5 > h - pad * 2) cell *= 0.96;
  const per = Math.floor((w - pad * 2) / cell);
  const tall = cell * 2.5;
  // More than fit even at the smallest: the newest stay in sight.
  const skip = Math.max(0, Math.ceil(hung / per) - Math.floor((h - pad * 2) / tall)) * per;
  const left = (w - per * cell) / 2;
  const lines = slips.length ? Math.ceil((Math.min(slips.length, hung || 1) - skip) / per) : 3;
  c.fillStyle = ROPE;
  for (let r = 0; r < lines; r++) c.fillRect(0, pad + r * (slips.length ? tall : h / 3) + 1, w, Math.max(1, Math.min(4, cell / 5)));
  const gap = cell > 7 ? cell * 0.18 : cell > 3.5 ? 1 : 0.5;
  for (let i = skip; i < hung; i++) {
    const x = left + ((i - skip) % per) * cell;
    const y = pad + Math.floor((i - skip) / per) * tall;
    const [wide, high] = [cell - gap, tall * 0.74];
    c.fillStyle = slips[i] ? hi : PLAIN;
    c.fillRect(x + gap / 2, y, wide, high);
    if (slips[i] && cell >= 16) {
      c.fillStyle = INK;
      const size = Math.floor(wide * 0.66);
      c.font = `800 ${size}px ${getComputedStyle(document.body).fontFamily}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('大', x + cell / 2, y + high / 2 - size * 0.55);
      c.fillText('吉', x + cell / 2, y + high / 2 + size * 0.55);
    }
    if (i >= from && from > 0 && slips.length - from < 60 && cell >= 6) {
      c.fillStyle = '#fff';
      c.fillRect(x, y + high + Math.max(2, cell * 0.14), cell, Math.max(2, cell * 0.12));
    }
  }
}
