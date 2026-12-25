/** 「手のひらに乗る写真の撮り方」の画面。絵はゲーム「ピントが合うと動く」の人と景色を、計算どおりの大きさに置く。 */
import { LOOKS } from '../../public/play/pinto-ga-au-to/draw.js';
import { makeLens } from '../../public/play/pinto-ga-au-to/lens.js';
import { nthFullMoon } from '../lib/kiriban';
import { BUS, MAX_CM, MIN_CM, MOON, POSES, RIGHT, SUBJECTS, TOWER, answer, distanceAt, fitOf, handHeight, highText, metresText, sendText, type PoseId, type Setting, type SubjectId } from '../lib/tenohira';

/** 写真の横幅は、1メートル先で92cm（スマホのふつうのレンズ、たて） */
const PX = 1083;
const HOR = 640;
const AT = 560;
const NEAR: Record<PoseId, { look: string; x: number; y: number }> = {
  tenohira: { look: 'palm', x: 0.47, y: 0.876 },
  tsumamu: { look: 'pinch', x: 0.42, y: 1.375 },
  cone: { look: 'baaba', x: 0.3, y: 1.695 },
};

/** 赤と白の塔。高さ1、足もとが (0,0) */
(LOOKS as Record<string, (c: CanvasRenderingContext2D) => void>).tower = (c) => {
  const w = (h: number) => 0.012 + 0.135 * (1 - h) ** 2.1;
  for (let i = 0; i < 9; i += 1) {
    const a = i * 0.1;
    const b = a + 0.1;
    c.fillStyle = i % 2 ? '#fff6e8' : '#e8502f';
    c.beginPath();
    c.moveTo(-w(a), -a);
    c.lineTo(-w(b), -b);
    c.lineTo(w(b), -b);
    c.lineTo(w(a), -a);
    c.fill();
  }
  c.fillStyle = '#c9e4ee';
  c.beginPath();
  c.moveTo(-0.088, 0);
  c.quadraticCurveTo(0, -0.2, 0.088, 0);
  c.fill();
  c.fillStyle = '#e8502f';
  c.fillRect(-0.004, -1, 0.008, 0.12);
  c.fillStyle = '#fff6e8';
  c.fillRect(-0.062, -0.47, 0.124, 0.045);
  c.fillRect(-0.03, -0.77, 0.06, 0.03);
  c.fillStyle = '#34506a';
  c.fillRect(-0.058, -0.455, 0.116, 0.014);
};

export function initTenohira(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-tenohira]');
  if (!root) return;
  const $ = <T extends Element = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const canvas = $<HTMLCanvasElement>('[data-photo]');
  const range = $<HTMLInputElement>('[data-range]');
  const lens = makeLens(canvas);
  const set: Setting = { subject: 'hito', pose: 'tenohira', cm: 170, child: 120, hand: 1.5 };
  let v = 0.06;
  let raf = 0;
  let tick = 0;
  interface Thing { id: string; look: string; u: number; x: number; h: number; y: number; size: number; sky: boolean; turn: number }
  let stage: { back: string; hor: number; eye: number; things: Thing[] };

  function build() {
    const near = NEAR[set.pose];
    stage = {
      back: set.subject === 'tsuki' ? 'yuugata' : 'hara',
      hor: set.subject === 'tsuki' ? 940 : HOR,
      eye: 1,
      things: [
        { id: 'far', look: { hito: 'chichi', bus: 'bus', tou: 'tower', tsuki: 'moon' }[set.subject], u: 0.9, x: AT, h: 0, y: 0, size: 100, sky: true, turn: -1 },
        { id: 'near', look: near.look, u: 0.1, x: 0, h: 0, y: 0, size: 1, sky: true, turn: 1 },
      ],
    };
    const width = Math.min(900, Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio || 1)));
    lens.open(stage, Math.max(400, width));
  }

  function draw() {
    const a = answer(set);
    const near = NEAR[set.pose];
    const [far, body] = stage.things as [Thing, Thing];
    const moon = a.far === null;
    const right = a.far ?? a.hand;
    const d = distanceAt(v, right);
    let s = PX / a.hand;
    let palm = 0;
    if (moon) {
      // 月の大きさは変わらない。手のほうが、近いほど大きく写る
      s = (PX / 1.5) * (right / d);
      const y = set.pose === 'tenohira' ? 660 : 430;
      far.size = (a.hand * MOON * (PX / 1.5)) / 2;
      far.y = y - (set.pose === 'tsumamu' ? 0 : far.size * 0.96);
      palm = y;
      stage.eye = near.y - (stage.hor - y) / s;
    } else {
      const phone = handHeight(set) + a.above;
      palm = HOR + a.above * s;
      const f = PX / d;
      stage.eye = phone;
      far.y = HOR + phone * f;
      far.size = set.subject === 'hito' ? (f * set.cm) / 100 / 1.72 : set.subject === 'bus' ? (f * BUS) / 2.56 : f * TOWER;
    }
    body.size = (s * set.child) / 120;
    body.x = AT - near.x * body.size;
    body.y = palm + near.y * body.size;
    tick += 1e-4;
    lens.draw({ t: [set.subject === 'hito' ? Math.PI / 14 + tick * 1e-3 : tick, tick], f: 0 }, 0);

    const fit = fitOf(d, right);
    $('[data-now]').textContent = moon ? `手から ${metresText(d)}` : `手から ${metresText(Math.max(0, d - a.hand))}`;
    const say = $('[data-fit]');
    say.dataset.fit = fit;
    say.textContent = { big: moon ? '手が大きすぎる' : 'まだ大きい', right: 'ちょうどいい', small: moon ? '手が小さすぎる' : '小さすぎる' }[fit];
    range.setAttribute('aria-valuetext', `${metresText(d)}。${say.textContent}`);
  }

  function facts() {
    const a = answer(set);
    const pose = POSES[set.pose];
    const call = SUBJECTS[set.subject].call;
    const put = (name: string, big: string, note: string) => {
      $(`[data-${name}]`).textContent = big;
      $(`[data-${name}-note]`).textContent = note;
    };
    if (a.far === null) {
      $('[data-label="gap"]').textContent = 'カメラの拡大';
      $('[data-label="high"]').textContent = 'スマホの高さ';
      put('hand', metresText(a.hand), `月は小さく見えるので、スマホを${Math.round(a.hand / STEP_M)}歩はなします。`);
      put('gap', `${Math.round(a.zoom)}倍`, '指で広げて、手もとを大きく写します。');
      put('high', '低く', `月と${pose.on}が重なるまで、しゃがみます。月が低い、のぼったばかりのころに。`);
    } else {
      $('[data-label="gap"]').textContent = `手から${call}まで`;
      $('[data-label="high"]').textContent = 'スマホの高さ';
      const high = highText(a.above, pose.on);
      put('hand', metresText(a.hand), a.hand < 1 ? '腕をのばして、自分で撮れます。' : 'だれかに撮ってもらいます。');
      put('gap', metresText(a.gap!), a.gap! < 200 ? `おとなの足で${a.steps}歩。` : '地図で、その距離の場所をさがします。');
      put('high', high.big, `${high.note}${set.pose === 'tsumamu' ? `${call}のまん中` : `${call}の${set.subject === 'hito' ? '足' : '下'}`}が、${pose.on}に来ます。`);
    }
    $('[data-focus]').textContent = a.far === null
      ? `月を長く押して、明るさを下げます。空がまだ明るい夕方が撮りやすいです。つぎの満月は${nextFull()}ごろ。`
      : a.sharp
        ? `あいだの地面（${metresText(a.focus)}先あたり）を押してピントを合わせると、両方くっきり写ります。`
        : `手が近いので、どちらかが少しぼけます。手を1.5mまではなすか、0.5倍のレンズで撮ってあとから切りぬきます。`;
    $('[data-cm]').textContent = `${set.cm}cm`;
    $('[data-child]').textContent = `${set.child}cm`;
    $('[data-small]').hidden = set.subject === 'tsuki';
    $('[data-tall]').hidden = set.subject !== 'hito';
    $('[data-hands]').hidden = set.subject === 'tsuki';
    for (const [name, now] of [['subject', set.subject], ['pose', set.pose], ['far', String(set.hand)]] as const) {
      for (const b of root!.querySelectorAll<HTMLElement>(`[data-${name}-to]`)) b.setAttribute('aria-pressed', String(b.getAttribute(`data-${name}-to`) === now));
    }
    range.setAttribute('aria-label', a.far === null ? 'スマホから手までの距離' : `スマホから${call}までの距離`);
    canvas.setAttribute('aria-label', `${call}を${pose.name}写真の見本`);
  }

  /** つまみを、ちょうどの所まで動かす */
  function walk(from: number) {
    cancelAnimationFrame(raf);
    const go = (to: number) => {
      v = to;
      range.value = String(Math.round(v * 1000));
      draw();
    };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return go(RIGHT);
    const t0 = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / 1900);
      go(from + (RIGHT - from) * (1 - (1 - p) ** 2));
      if (p < 1 && !signal.aborted) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }
  const again = (rebuild: boolean, from = 0.3) => {
    if (rebuild) build();
    facts();
    walk(from);
  };

  range.addEventListener('input', () => {
    cancelAnimationFrame(raf);
    v = Number(range.value) / 1000;
    // ちょうどの近くでは、ちょうどに吸いつく
    if (Math.abs(v - RIGHT) < 0.012) v = RIGHT;
    draw();
  }, { signal });
  root.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('button');
    if (!b) return;
    if (b.dataset.subjectTo) {
      set.subject = b.dataset.subjectTo as SubjectId;
      again(true);
    } else if (b.dataset.poseTo) {
      set.pose = b.dataset.poseTo as PoseId;
      again(true);
    } else if (b.dataset.farTo) {
      set.hand = Number(b.dataset.farTo);
      again(false);
    } else if (b.dataset.cmBy) {
      set.cm = Math.max(MIN_CM, Math.min(MAX_CM, set.cm + Number(b.dataset.cmBy)));
      facts();
      draw();
    } else if (b.dataset.childBy) {
      set.child = Math.max(MIN_CM, Math.min(MAX_CM, set.child + Number(b.dataset.childBy)));
      facts();
      draw();
    } else if (b.matches('[data-send]')) void send();
  }, { signal });

  async function send() {
    const text = `${sendText(set)}\n${location.origin}${location.pathname}`;
    const said = $('[data-sent]');
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      try {
        await navigator.share({ text });
      } catch {
        /* やめた */
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      said.textContent = 'コピーしました。';
    } catch {
      said.textContent = 'コピーできませんでした。';
    }
  }

  build();
  facts();
  draw();
  walk(v);
  signal.addEventListener('abort', () => cancelAnimationFrame(raf));
}
const STEP_M = 0.7;
/** 「1月22日」 */
function nextFull(): string {
  const at = new Date(nthFullMoon(Date.now() + 9 * 3600_000, 1));
  return `${at.getUTCMonth() + 1}月${at.getUTCDate()}日`;
}
