/** The two trial versions of the band that rushes (/radio/shichou/): sound and the road of dots. The notes: src/lib/radio/hall/gakudan.ts. */
import { MEMBERS, drumTime, roadAt, saturday, wordsAt, type BandNote, type Member, type Saturday, type Week } from '../../lib/radio/hall/gakudan';
import { noise, play, setDesk, type Desk } from '../../lib/radio/sound';
import { speakerOf } from '../../lib/radio/speaker';

const COLOUR: Record<Member, string> = { taiko: '#ff6b4a', souko: '#5fa8d3', fue: '#fff3dc', tokei: '#ffd21f', hoso: '#8fd19e', yao: '#c79be8', yakan: '#ffffff' };
const LANE: Record<Member, number> = { taiko: 0, souko: 1, yao: 2, tokei: 3, hoso: 4, fue: 5, yakan: 6 };
/** Lets whoever sits on the first beat hear it. */
const LEAD = 0.6;

/** Lays every note of one Saturday; also used to measure it (OfflineAudioContext). */
export function laySaturday(desk: Desk, s: Saturday, from: number): void {
  for (const n of s.notes) play(desk, n, from + n.at);
  if (s.clap !== undefined) for (let i = 0; i < 6; i++) noise(desk, { at: 0, len: 0.06, kind: 'hiss', from: 1500, to: 900, gain: 0.5, rise: 0, side: 0.5, far: 0.25, q: 0.9 }, from + s.clap + i * 0.25);
}

export function initShichou(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-shichou]');
  const canvas = root?.querySelector('canvas');
  const g = canvas?.getContext('2d');
  if (!root || !canvas || !g) return;
  const $ = (name: string) => root.querySelector<HTMLElement>(`[data-sc-${name}]`)!;
  let ac: AudioContext | undefined;
  let now: { s: Saturday; week: Week; start: number } | undefined;
  let frame = 0;
  const heard = new Set<number>();

  const second = (n: BandNote, t: number) => n.at - t;
  function draw() {
    const { width, height } = canvas!.getBoundingClientRect();
    const dpr = Math.min(2, devicePixelRatio || 1);
    if (canvas!.width !== Math.round(width * dpr)) [canvas!.width, canvas!.height] = [Math.round(width * dpr), Math.round(height * dpr)];
    g!.setTransform(dpr, 0, 0, dpr, 0, 0);
    g!.fillStyle = '#20325c';
    g!.fillRect(0, 0, width, height);
    const s = now?.s ?? saturday(1);
    const t = now && ac ? ac.currentTime - now.start : 0;
    const each = width / 7;
    const here = width * 0.32;
    /** The road runs by the seconds; how steep it is follows the drummer's beats. */
    const yAt = (sec: number) => {
      let lo = 0;
      let hi = 100;
      for (let i = 0; i < 14; i++) { const mid = (lo + hi) / 2; if (drumTime(mid) < sec) lo = mid; else hi = mid; }
      return height * (0.56 + 0.34 * roadAt(lo));
    };
    g!.beginPath();
    g!.moveTo(0, height);
    for (let x = 0; x <= width + 8; x += 8) g!.lineTo(x, yAt(t + (x - here) / each) + 14);
    g!.lineTo(width, height);
    g!.fillStyle = '#ecd7ab';
    g!.fill();
    for (const n of s.notes) {
      const d = second(n, t);
      if (n.inst === 'hat' || n.inst === 'box' || d * each < -here - 40 || d * each > width) continue;
      const age = -d;
      const on = !!now && age >= 0 && age < 0.32;
      const x = here + d * each;
      const y = yAt(n.at) - LANE[n.by] * height * 0.062 - (on ? 9 * Math.sin((age / 0.32) * Math.PI) : 0);
      g!.globalAlpha = age > 0.32 ? 0.35 : 1;
      g!.beginPath();
      g!.arc(x, y, (n.by === 'taiko' && n.inst !== 'kick' ? 5 : 7.5) * (on ? 1.5 : 1), 0, 7);
      g!.fillStyle = COLOUR[n.by];
      g!.fill();
      if (n.by === 'yao' || n.by === 'fue' || n.by === 'hoso') { g!.lineWidth = 3; g!.strokeStyle = COLOUR[n.by]; g!.beginPath(); g!.moveTo(x, y); g!.lineTo(x + Math.max(0, n.len * each - 10), y); g!.stroke(); }
    }
    g!.globalAlpha = 1;
    if (!now) return;
    const words = wordsAt(now.week, t);
    if ($('words').textContent !== words) $('words').textContent = words;
    if (t > s.len) return stop(true);
    frame = requestAnimationFrame(draw);
  }

  function stop(done = false) {
    cancelAnimationFrame(frame);
    if (ac) speakerOf(ac).rest();
    void ac?.close();
    ac = undefined;
    if (now && done) heard.add(now.week);
    now = undefined;
    $('stop').hidden = true;
    $('words').textContent = done ? 'おわり' : '';
    $('ask').hidden = heard.size < 2;
    draw();
  }
  root.querySelectorAll<HTMLButtonElement>('[data-sc-play]').forEach((b) =>
    b.addEventListener('click', () => {
      stop();
      const week: Week = b.dataset.scPlay === '7' ? 7 : 1;
      const s = saturday(week);
      // Only his part of the last one, without the man in the hall.
      if (b.dataset.scPlay === '0') Object.assign(s, { notes: saturday(7).notes.filter((n) => n.by === MEMBERS[0]!.id), clap: undefined });
      ac = new AudioContext();
      speakerOf(ac).wake();
      void ac.resume();
      const master = ac.createDynamicsCompressor();
      master.threshold.value = -12;
      master.ratio.value = 3;
      master.connect(speakerOf(ac).node);
      const start = ac.currentTime + LEAD;
      laySaturday(setDesk(ac, master), s, start);
      now = { s, week, start };
      $('stop').hidden = false;
      frame = requestAnimationFrame(draw);
    }),
  );
  $('stop').addEventListener('click', () => stop());
  root.querySelectorAll<HTMLButtonElement>('[data-sc-answer]').forEach((b) =>
    b.addEventListener('click', () => {
      root.querySelectorAll('[data-sc-answer]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      $('told').hidden = false;
    }),
  );
  new ResizeObserver(() => now || draw()).observe(canvas);
  signal.addEventListener('abort', () => { cancelAnimationFrame(frame); void ac?.close(); });
  if (import.meta.env.DEV || new URLSearchParams(location.search).has('measure')) {
    /** For checking without ears: the loudness of each second of a version. */
    Object.assign(window, { shichouMeasure: async (week: Week) => {
      const s = saturday(week);
      const off = new OfflineAudioContext(1, Math.ceil(s.len + 1) * 24_000, 24_000);
      const comp = off.createDynamicsCompressor();
      comp.threshold.value = -12;
      comp.ratio.value = 3;
      comp.connect(off.destination);
      laySaturday(setDesk(off, comp), s, 0);
      const d = (await off.startRendering()).getChannelData(0);
      let top = 0;
      const rows = Array.from({ length: Math.floor(d.length / 24_000) }, (_, i) => { let e = 0; for (let k = i * 24_000; k < (i + 1) * 24_000; k++) { e += d[k]! ** 2; top = Math.max(top, Math.abs(d[k]!)); } return Math.round(10 * Math.log10(e / 24_000 + 1e-9)); });
      return { top, rows };
    } });
  }
}
