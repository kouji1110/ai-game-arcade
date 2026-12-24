/** 消灯 on 町の地図 (lib/shoto.ts): the lights go out from the sea to the pass, and the houses one has been in stay. */
import { PLACES } from '../../lib/machi';
import { origins, type Shape } from '../../lib/machi-ground';
import { EVENTS, EVENT_BEFORE, eventAt, fitStars, isOut, joinStars, nameOf, untilTurn, type Star } from '../../lib/shoto';
import { mulberry } from '../../lib/radio/rng';

const HUT = 'page:log/';
const PALE = '#fff3c4';

export function openShoto(root: HTMLElement, { refs, titles, now, clock, fixed, calm, signal }: { refs: readonly string[]; titles: Readonly<Record<string, string>>; now: () => number; clock: () => number; fixed: boolean; calm: boolean; signal: AbortSignal }): void {
  const map = root.querySelector<HTMLElement>('[data-map]')!;
  const button = root.querySelector<HTMLButtonElement>('[data-shoto-open]')!;
  const dialog = root.querySelector<HTMLDialogElement>('[data-shoto]')!;
  const tiles = [...root.querySelectorAll<HTMLElement>('[data-district]')].reverse();
  const homes = refs.flatMap((ref) => PLACES.filter((p) => p.ref === ref));
  const timers: number[] = [];

  /** Over the roof of each house, in the units of the whole map. */
  const starsOn = (shape: Shape): Star[] => {
    const { at } = origins(shape);
    return homes.map((p) => {
      const [x, y] = at[p.district.id]!;
      const right = shape === 'tall' && p.x >= 720;
      return [x + p.x - (right ? 720 : 0), y + p.y - 100 + (right ? 548 : 0)] as const;
    });
  };
  const lit = new Set([...homes.map((p) => p.ref), HUT]);
  for (const g of root.querySelectorAll<SVGGElement>('.machi-lights g[data-b]')) g.classList.toggle('is-lit', g.dataset.b!.split(' ').some((ref) => lit.has(ref)));

  let sheet: HTMLElement | undefined;
  const drawSky = () => {
    if (sheet) return;
    sheet = document.createElement('div');
    sheet.className = 'machi-shoto';
    sheet.innerHTML = (['wide', 'tall'] as const).map((shape) => {
      const { w, h } = origins(shape);
      const stars = starsOn(shape);
      const lines = joinStars(stars).map(([a, b]) => `M${stars[a]!.join(' ')}L${stars[b]!.join(' ')}`).join('');
      const four = (x: number, y: number, r: number) => `M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`;
      return `<svg class="is-${shape}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><path class="shoto-line" d="${lines}"/>${stars.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="26" fill="${PALE}" opacity=".16"/><path d="${four(x, y, i ? 17 : 26)}" fill="${PALE}"/>`).join('')}</svg>`;
    }).join('');
    map.append(sheet);
  };
  /* ---------- what passes over it, three times a night (EVENTS in lib/shoto.ts) ---------- */
  const next = root.querySelector<HTMLElement>('[data-shoto-next]')!;
  let watch = 0;
  let stage: { close(): void } | undefined;
  const tick = async () => {
    const { now: on, next: coming, past } = eventAt(clock());
    const left = coming ? Math.ceil(-coming.since) : 0;
    const gone = on && on.since > EVENTS[on.kind].gone ? on : past;
    const lines = on && gone !== on ? ['はじまりました。', '町を見ていてください']
      : left && left <= 90 ? [`あと${left}秒。`, EVENTS[coming!.kind].soon]
      : [...(gone && (!coming || gone.since < 150) ? [`${EVENTS[gone.kind].after}。`] : []), ...(coming ? [`${coming.time}（あと${Math.ceil(left / 60)}分）。`, EVENTS[coming.kind].soon] : ['あしたの22時は、また別のものが'])];
    // Nobody should miss it behind their own constellation.
    if (on && on.since < 2 && dialog.open) dialog.close();
    // While something passes, the button makes room for the town.
    button.hidden = Boolean((on && gone !== on) || (left && left <= 30));
    const html = lines.map((l) => `<span>${l}</span>`).join('');
    if (next.innerHTML !== html) next.innerHTML = html;
    const near = on ?? (coming && coming.since > -EVENT_BEFORE ? coming : undefined);
    if (near && !stage) {
      stage = { close: () => {} };
      const { openEvent } = await import('./shoto-events');
      if (stage && !signal.aborted && isOut(clock())) stage = openEvent(root, near.kind, () => { const e = eventAt(clock()); return (e.now ?? e.next)?.since; }, calm);
    } else if (!near) {
      stage?.close();
      stage = undefined;
    }
  };
  const keepWatch = (out: boolean) => {
    clearInterval(watch);
    next.hidden = !out;
    if (out) { void tick(); watch = window.setInterval(() => void tick(), 1000); }
    else { stage?.close(); stage = undefined; }
  };
  signal.addEventListener('abort', () => keepWatch(false));

  const say = () => (homes.length ? '星座を見る' : '町の消灯って？');
  const go = (out: boolean, slowly: boolean) => {
    timers.splice(0).forEach(clearTimeout);
    if (out) drawSky();
    // From the sea to the pass, and back again.
    (out ? tiles : tiles.toReversed()).forEach((tile, i) => {
      const turn = () => tile.classList.toggle('is-dark', out);
      if (slowly && !calm) timers.push(window.setTimeout(turn, i * 420));
      else turn();
    });
    root.classList.toggle('is-out', out);
    button.textContent = say();
    button.hidden = !out;
    keepWatch(out);
    if (!out && dialog.open) dialog.close();
  };
  const check = (slowly: boolean) => {
    const out = isOut(now());
    if (out !== root.classList.contains('is-out')) go(out, slowly);
  };
  check(false);
  let turn = 0;
  const wait = () => {
    clearTimeout(turn);
    if (!fixed) turn = window.setTimeout(() => { check(true); wait(); }, untilTurn(now()) + 400);
  };
  wait();
  // A phone that slept lets the timer sleep too.
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { check(false); wait(); } }, { signal });
  signal.addEventListener('abort', () => { clearTimeout(turn); timers.forEach(clearTimeout); });

  /* ---------- the whole constellation on one sheet ---------- */
  const canvas = dialog.querySelector('canvas')!;
  const words = dialog.querySelector<HTMLElement>('[data-shoto-say]')!;
  const save = dialog.querySelector<HTMLButtonElement>('[data-shoto-save]')!;
  const name = homes[0] ? nameOf(titles[homes[0].ref] ?? homes[0].spot) : '';
  const paint = () => {
    const [W, H] = [1200, 900];
    canvas.width = W;
    canvas.height = H;
    const g = canvas.getContext('2d')!;
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#0b1030');
    sky.addColorStop(1, '#2a3a72');
    g.fillStyle = sky;
    g.fillRect(0, 0, W, H);
    const dice = mulberry(22);
    g.fillStyle = '#ffffff';
    for (let i = 0; i < 260; i++) {
      g.globalAlpha = 0.15 + dice() * 0.45;
      const r = 0.6 + dice() * 1.5;
      g.beginPath(); g.arc(dice() * W, dice() * (H - 150), r, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
    // The hills of the pass, and the town all dark below
    g.fillStyle = '#080b1e';
    g.beginPath(); g.moveTo(0, H);
    for (const [x, y] of [[0, 790], [110, 742], [210, 786], [330, 720], [450, 790], [560, 762], [690, 800], [840, 806], [1010, 812], [1200, 806]] as const) g.lineTo(x, y);
    g.lineTo(W, H); g.fill();
    const stars = fitStars(starsOn('wide'), { x: 100, y: 90, w: W - 200, h: 520 });
    g.strokeStyle = PALE;
    g.globalAlpha = 0.55;
    g.lineWidth = 3;
    g.beginPath();
    for (const [a, b] of joinStars(stars)) { g.moveTo(...stars[a]!); g.lineTo(...stars[b]!); }
    g.stroke();
    g.fillStyle = PALE;
    stars.forEach(([x, y], i) => {
      const r = i ? 6 + (i % 3) * 2 : 15;
      g.globalAlpha = 0.18;
      g.beginPath(); g.arc(x, y, r * 2.6, 0, 7); g.fill();
      g.globalAlpha = 1;
      g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    });
    const font = (size: number) => { g.font = `800 ${size}px ${getComputedStyle(document.documentElement).getPropertyValue('--display') || 'sans-serif'}`; };
    // The first work and the last ones by name, as long as no name comes to lie on another
    font(30);
    const taken: number[][] = [];
    for (const i of [0, ...Array.from(homes.keys()).slice(1).reverse()]) {
      if (!homes[i] || taken.length > 7) break;
      const [x, y] = stars[i]!;
      const word = titles[homes[i].ref] ?? homes[i].spot;
      const long = g.measureText(word).width;
      const left = Math.min(W - long - 20, Math.max(20, x - long / 2));
      const box = [left, y + 22, left + long, y + 62];
      if (taken.some((t) => box[0]! < t[2]! + 12 && box[2]! > t[0]! - 12 && box[1]! < t[3]! && box[3]! > t[1]!)) continue;
      if (stars.some(([a, b], k) => k !== i && a > box[0]! - 12 && a < box[2]! + 12 && b > box[1]! - 10 && b < box[3]! + 8)) continue;
      taken.push(box);
      g.textAlign = 'left';
      g.fillText(word, left, y + 52);
    }
    g.textAlign = 'left';
    g.fillStyle = '#ffffff';
    font(Math.min(62, Math.floor(700 / Math.max(1, name.length))));
    g.fillText(name, 60, 752);
    font(34);
    const d = new Date(now() + 9 * 3_600_000);
    g.textAlign = 'right';
    g.fillText(`${d.getUTCFullYear()}年${d.getUTCMonth() + 1}月${d.getUTCDate()}日 `, W - 60, 750);
    g.fillText(`星 ${homes.length}`, W - 60, 700);
    g.fillStyle = '#c9cfe6';
    g.fillText(`となり町の消灯　${location.host}/machi/`, W - 60, 866);
  };
  button.addEventListener('click', () => {
    canvas.hidden = save.hidden = !homes.length;
    words.textContent =
      homes.length > 1 ? `入った家が、星になりました。名前は、はじめに入った作品から。もう1軒入ると、星が1つふえます。`
      : homes.length ? '星が1つ。もう1軒入ると、線でつながります。'
      : 'まだ、星がありません。どこか1軒に入ると、その家が星になります。22時30分に、町の明かりがもどります。';
    dialog.showModal();
    if (homes.length) void document.fonts.load("800 60px 'M PLUS Rounded 1c'", name).catch(() => []).then(paint);
  }, { signal });
  dialog.querySelector('[data-shoto-close]')!.addEventListener('click', () => dialog.close(), { signal });
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); }, { signal });
  save.addEventListener('click', async () => {
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png'));
    if (!blob) return;
    const file = new File([blob], 'seiza.png', { type: 'image/png' });
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return;
      } catch (e) {
        if ((e as Error).name === 'AbortError') return;
      }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    a.click();
    words.textContent = '画像を保存しました。';
    window.setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }, { signal });
}
