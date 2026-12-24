/** 町の人がかいた、あなたの似顔絵: the sheet that is unfolded part by part. Who draws what is in lib/nigaoe.ts. */
import { MACHI_KEY, parseBeen } from '../../lib/machi-been';
import { parseFavs } from '../../lib/favorites';
import { parseLast } from '../../lib/last-seen';
import { hashString } from '../../lib/next-picks';
import { TOOLS, portraitOf, type Drawn, type Facts, type Opened } from '../../lib/nigaoe';
import { COAT, FOLDS, PATCHES, SHEET, strokesOf } from '../../lib/nigaoe-draw';
import { mulberry } from '../../lib/radio/rng';
import { drawnOf } from '../../lib/soudan-bodies';
import { FAV_KEY, NOTES_KEY, RECENT_KEY, SHINBUN_KEY, SOLVED_KEY, VOTES_KEY } from '../../lib/storage-keys';
import { stepsOf, type Step } from './nigaoe-tools';

const K = 1.2;
const read = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
/** How many things a stored list or table holds. */
const size = (key: string): number => {
  try {
    const v: unknown = JSON.parse(read(key) ?? 'null');
    return v && typeof v === 'object' ? Object.keys(v).length : 0;
  } catch {
    return 0;
  }
};
const picture = (src: string) =>
  new Promise<HTMLImageElement | undefined>((done) => {
    const img = new Image();
    img.onload = () => done(img);
    img.onerror = () => done(undefined);
    img.src = src;
  });

export function openSheet(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-nigaoe]');
  if (!root) return;
  const q = <T extends HTMLElement = HTMLElement>(name: string) => root.querySelector<T>(`[data-ng-${name}]`)!;
  const [sheet, canvas, face, who, say, next, ask, list, after] = [q('sheet'), q<HTMLCanvasElement>('canvas'), q('face'), q('who'), q('say'), q<HTMLButtonElement>('next'), q('ask'), q('list'), q('after')];
  const works = JSON.parse(root.querySelector('[data-ng-works]')!.textContent!) as Record<string, Opened>;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const at = Date.parse(`${new URLSearchParams(location.search).get('at')}:00+09:00`);
  const now = Number.isNaN(at) ? Date.now() : at;

  const recent = parseLast(read(RECENT_KEY)).flatMap((r) => r.pic ?? []);
  const facts: Facts = {
    opened: parseBeen(read(MACHI_KEY)).flatMap((p) => works[p] ?? []),
    recent: recent.length,
    favs: parseFavs(read(FAV_KEY)).length,
    spoke: size(NOTES_KEY) + size(SHINBUN_KEY) + size(VOTES_KEY) > 0,
    solved: size(SOLVED_KEY),
    hour: new Date(now + 9 * 36e5).getUTCHours(),
  };
  // Who is to draw is known from the start: their heads wait on the folded paper.
  const waiting = () => q('folded').querySelectorAll('li').forEach((li, k) => {
    li.querySelector('svg')?.remove();
    li.insertAdjacentHTML('afterbegin', `<svg viewBox="-42 -88 84 90">${drawnOf(parts[k]!.by.id)}</svg>`);
  });
  const cloth = Promise.all(recent.map(picture)).then((all) => all.filter((x) => x !== undefined));

  canvas.width = SHEET.w * K;
  canvas.height = SHEET.h * K;
  const g = canvas.getContext('2d')!;
  let turn = 0;
  let parts = portraitOf(facts, turn);
  let open = -1;
  let frame = 0;
  let wait = 0;
  let finish = () => {};
  signal.addEventListener('abort', () => { cancelAnimationFrame(frame); clearTimeout(wait); });

  /** One of them at work: in about a second, or at once. */
  async function draw(i: number, slowly: boolean): Promise<void> {
    const part = parts[i]!;
    const mine = turn;
    const dice = mulberry(hashString(`${part.by.id}${part.shape}${turn}`));
    const { under, over } = strokesOf(part);
    const steps: Step[] = stepsOf(part.tool, under, dice);
    if (part.part === 'body') {
      const pics = await cloth;
      if (signal.aborted || mine !== turn) return;
      pics.length && PATCHES.forEach(([x, y, w, h, tilt], k) => {
        // Four or five leave a place or two of plain cloth; fewer come round again.
        if (pics.length > 3 && k >= pics.length) return;
        const img = pics[k % pics.length]!;
        const fit = Math.max(w / img.width, h / img.height);
        steps.push((c) => {
          c.save();
          c.clip(new Path2D(COAT));
          c.translate(x + w / 2, y + h / 2);
          c.rotate((tilt * Math.PI) / 180);
          c.beginPath(); c.rect(-w / 2, -h / 2, w, h); c.clip();
          c.drawImage(img, (-img.width * fit) / 2, (-img.height * fit) / 2, img.width * fit, img.height * fit);
          c.restore();
        });
      });
      // The seams, long stitches in white and black
      steps.push((c) => {
        c.save();
        c.clip(new Path2D(COAT));
        for (const [colour, wide] of [['#ffffff', 9], ['#23262f', 3]] as const) {
          c.strokeStyle = colour; c.lineWidth = wide; c.setLineDash(colour === '#ffffff' ? [] : [15, 11]);
          if (pics.length) c.stroke(new Path2D('M374 850L370 1240M538 850L542 1240M190 1048L710 1052'));
        }
        c.restore();
      });
    }
    steps.push(...stepsOf(part.tool, over, dice));
    const [y0, y1] = [FOLDS[i]!, FOLDS[i + 1]!];
    const paint = (from: number, to: number) => {
      g.save();
      g.setTransform(K, 0, 0, K, 0, 0);
      g.beginPath(); g.rect(0, y0, SHEET.w, y1 - y0); g.clip();
      if (!from) { g.fillStyle = '#ffffff'; g.fillRect(0, y0, SHEET.w, y1 - y0); }
      for (const s of steps.slice(from, to)) s(g);
      g.restore();
    };
    if (!slowly || calm) return paint(0, steps.length);
    let done = 0;
    let start = 0;
    paint(0, 0);
    await new Promise<void>((ready) => {
      finish = () => { cancelAnimationFrame(frame); if (mine === turn) paint(done || 0, steps.length); done = steps.length; finish = () => {}; ready(); };
      const tick = (t: number) => {
        start ||= t;
        const to = Math.min(steps.length, Math.max(done + 1, Math.round(((t - start) / 1100) * steps.length)));
        g.save(); paint(done, to); g.restore();
        done = to;
        if (done < steps.length) frame = requestAnimationFrame(tick);
        else { finish = () => {}; ready(); }
      };
      frame = requestAnimationFrame(tick);
    });
  }
  function speak({ by, tool, say: words }: Drawn) {
    face.innerHTML = `<svg viewBox="-42 -88 84 90">${drawnOf(by.id)}</svg>`;
    who.textContent = `${by.name}（${TOOLS[tool]}）`;
    say.textContent = words;
  }
  function unfold(i: number, slowly = true) {
    finish();
    open = i;
    const last = i === parts.length - 1;
    sheet.style.setProperty('--open', String(FOLDS[i + 1]! / SHEET.h));
    q('folded').querySelectorAll('li').forEach((li, k) => li.classList.toggle('is-open', k <= i));
    speak(parts[i]!);
    next.textContent = last ? 'できあがり' : 'つぎをひらく';
    void draw(i, slowly);
  }
  function whole() {
    root!.classList.add('is-whole');
    ask.hidden = false;
    next.hidden = true;
    face.innerHTML = '';
    who.textContent = '町の人がかいた、あなたです。';
    say.textContent = '似ていますか？';
    after.hidden = false;
    list.replaceChildren(...parts.map((p) => {
      const li = document.createElement('li');
      const home = Object.entries(works).find(([, w]) => w.ref === p.by.ref);
      const link = Object.assign(document.createElement('a'), { href: home?.[0] ?? '#' });
      const picture = Object.assign(document.createElement('span'), { innerHTML: `<svg viewBox="-42 -88 84 90" aria-hidden="true">${drawnOf(p.by.id)}</svg>` });
      const text = document.createElement('span');
      text.append(Object.assign(document.createElement('b'), { textContent: p.by.name }), Object.assign(document.createElement('small'), { textContent: home ? `${home[1].title}` : '' }));
      link.append(picture, text);
      li.append(link);
      return li;
    }));
  }
  next.addEventListener('click', () => (open < parts.length - 1 ? unfold(open + 1) : (finish(), whole())), { signal });

  q('no').addEventListener('click', () => {
    finish();
    turn++;
    parts = portraitOf(facts, turn);
    waiting();
    root.classList.remove('is-whole');
    ask.hidden = true;
    after.hidden = true;
    g.clearRect(0, 0, canvas.width, canvas.height);
    const go = (i: number) => {
      if (signal.aborted) return;
      if (i === parts.length) return whole();
      unfold(i);
      wait = window.setTimeout(() => go(i + 1), calm ? 700 : 1500);
    };
    go(0);
    next.hidden = true;
  }, { signal });
  q('yes').addEventListener('click', () => {
    const by = parts[1]!.by;
    face.innerHTML = `<svg viewBox="-42 -88 84 90">${drawnOf(by.id)}</svg>`;
    who.textContent = by.name;
    say.textContent = 'よかった。じつは、だれも顔を見ていないんです。';
  }, { signal });

  q('send').addEventListener('click', async () => {
    await document.fonts.load("800 40px 'M PLUS 1 Display'", '町の人がかいた').catch(() => []);
    const out = Object.assign(document.createElement('canvas'), { width: canvas.width, height: canvas.height + 190 });
    const c = out.getContext('2d')!;
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, out.width, out.height);
    c.drawImage(canvas, 0, 0);
    c.fillStyle = '#2c5f9e';
    c.fillRect(0, canvas.height, out.width, 190);
    c.fillStyle = '#ffffff';
    const font = (px: number) => { c.font = `800 ${px}px ${getComputedStyle(document.documentElement).getPropertyValue('--display') || 'sans-serif'}`; };
    font(46);
    c.fillText('町の人がかいた、わたし', 50, canvas.height + 78);
    font(27);
    c.fillText([...new Set(parts.map((p) => p.by.name))].join('・'), 50, canvas.height + 122, out.width - 100);
    c.fillText(`${location.host}/machi/nigaoe/`, 50, canvas.height + 162);
    const blob = await new Promise<Blob | null>((done) => out.toBlob(done, 'image/jpeg', 0.92));
    if (!blob) return;
    const file = new File([blob], 'nigaoe.jpg', { type: 'image/jpeg' });
    if (shares) {
      try {
        await navigator.share({ files: [file] });
        return;
      } catch (e) {
        if ((e as Error).name === 'AbortError') return;
      }
    }
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: file.name });
    a.click();
    say.textContent = '画像を保存しました。';
    window.setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }, { signal });

  const shares = matchMedia('(pointer: coarse)').matches && !!navigator.canShare?.({ files: [new File([], 'a.jpg', { type: 'image/jpeg' })] });
  if (!shares) q('send').textContent = '画像を保存';
  waiting();
  unfold(0);
}
