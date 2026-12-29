/** 「声で聞く」: reads a life aloud from the year the reader has come to, or one scene from its first line, and shows on the page what is being said (docs/works/lives.md). */
import { SPEEDS, sentences, voiceOf } from '../lib/yomiage';
import { keepAwake } from './awake';

/** One paragraph on the page, or the number of a year, with the sentences said of it. `age` is 0 all through where there are no years. */
interface Part { at: HTMLElement; age: number; say: string[] }

/** A device that gives no sign for so long has no voice, whatever it says. */
const SILENT = 5000;

function partsOf(page: HTMLElement): Part[] {
  const out: Part[] = [];
  const add = (at: HTMLElement, age: number, text: string) => {
    const say = sentences(text);
    if (say.length) out.push({ at, age, say });
  };
  for (const li of page.querySelectorAll<HTMLElement>('li[data-age]')) {
    const age = Number(li.dataset.age);
    add(li.querySelector<HTMLElement>('.ly-when')!, age, `${age}歳。${li.querySelector('.ly-when a')?.textContent?.trim() ?? ''}。`);
    for (const p of li.querySelectorAll<HTMLElement>('.ly-what > p[data-half], .ly-what > p:not([class])')) add(p, age, p.textContent ?? '');
    const scene = li.querySelector<HTMLElement>('.ly-scene');
    if (!scene) continue;
    add(scene.querySelector<HTMLElement>('.sc-title')!, age, `${scene.querySelector('.sc-title')!.textContent}。`);
    for (const p of scene.querySelectorAll<HTMLElement>('.scene-text p')) add(p, age, p.textContent ?? '');
  }
  // One scene by itself (/lives/tanpen/…): its title, what one has to know, its words.
  for (const p of page.querySelectorAll<HTMLElement>('.tp-read .story-title, .tp-before, .tp-text p')) add(p, 0, p.matches('.story-title') ? `${p.textContent}。` : p.textContent ?? '');
  return out;
}

export function yomiage(page: HTMLElement, from: () => number, signal: AbortSignal): void {
  const opener = page.querySelector<HTMLButtonElement>('[data-yomi]');
  const bar = page.querySelector<HTMLElement>('[data-yomi-bar]');
  if (!opener || !bar || !('speechSynthesis' in window)) return;
  const voices = window.speechSynthesis;
  const $ = (name: string) => bar.querySelector<HTMLElement>(`[data-yomi-${name}]`)!;

  const years = page.querySelector('li[data-age]') !== null;
  let parts: Part[] = [];
  let [part, line, speed] = [0, 0, 1];
  let state: 'off' | 'on' | 'held' = 'off';
  /** Every start has a number: what an earlier, broken-off sentence still reports is not listened to. */
  let turn = 0;
  let timer = 0;
  /** Held on to: some browsers forget a sentence nobody refers to, and never say it has ended. */
  let current: SpeechSynthesisUtterance | undefined;
  const awake = keepAwake(() => state === 'on', signal);

  // A device that has voices, but none for Japanese, would read it as noise.
  const offer = () => {
    const all = voices.getVoices();
    opener.hidden = all.length > 0 && !voiceOf(all);
  };
  offer();
  voices.addEventListener?.('voiceschanged', offer, { signal });

  const unmark = () => page.querySelector('.is-said')?.classList.remove('is-said');
  const draw = () => {
    bar.hidden = state === 'off';
    $('at').textContent = !parts[part] ? '' : years ? `${parts[part]!.age}歳` : `${part + 1}／${parts.length}`;
    $('hold').textContent = state === 'on' ? '止める' : 'つづける';
    $('speed').textContent = `${SPEEDS[1 - speed]!.say}に`;
    awake.check();
  };
  const quiet = () => {
    turn++;
    clearTimeout(timer);
    voices.cancel();
  };
  const off = () => {
    quiet();
    state = 'off';
    unmark();
    draw();
  };
  const hold = (why = '') => {
    quiet();
    state = 'held';
    $('told').textContent = why;
    draw();
  };

  function show(p: Part): void {
    unmark();
    const box = p.at.closest('details');
    if (box) box.open = true;
    p.at.classList.add('is-said');
    const { top, bottom } = p.at.getBoundingClientRect();
    // The page goes along only when what is said is about to leave the screen.
    if (top < 120 || bottom > window.innerHeight * 0.72) {
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollBy({ top: top - window.innerHeight * 0.3, behavior: still ? 'auto' : 'smooth' });
    }
  }

  function speak(): void {
    const p = parts[part];
    if (!p) return off();
    if (line === 0 || !p.at.classList.contains('is-said')) show(p);
    const mine = ++turn;
    const u = new SpeechSynthesisUtterance(p.say[line]);
    const voice = voiceOf(voices.getVoices());
    u.lang = 'ja-JP';
    if (voice) u.voice = voice;
    u.rate = SPEEDS[speed]!.rate;
    const heard = () => clearTimeout(timer);
    u.onstart = heard;
    u.onend = () => {
      if (mine !== turn) return;
      heard();
      if (++line >= p.say.length) {
        line = 0;
        part++;
      }
      speak();
    };
    u.onerror = () => {
      if (mine === turn) hold('声が出ませんでした。');
    };
    current = u;
    clearTimeout(timer);
    timer = window.setTimeout(() => mine === turn && hold('この端末では声が出ませんでした。'), SILENT);
    voices.speak(current);
    draw();
  }
  const start = (at: number, sentence = 0) => {
    quiet();
    [part, line, state] = [at, sentence, 'on'];
    $('told').textContent = '';
    speak();
  };

  opener.addEventListener('click', () => {
    parts = partsOf(page);
    document.querySelector<HTMLElement>('[data-radio-mini-stop]')?.click();
    const age = from();
    start(Math.max(0, parts.findIndex((p) => p.age >= age)));
    $('hold').focus({ preventScroll: true });
  }, { signal });
  bar.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('button')?.dataset;
    if (!b) return;
    if ('yomiHold' in b) {
      if (state === 'on') hold();
      else start(part, line);
    } else if ('yomiNext' in b) {
      const next = parts.findIndex((p) => p.age > parts[part]!.age);
      if (next < 0) off();
      else start(next);
    } else if ('yomiSpeed' in b) {
      speed = 1 - speed;
      if (state === 'on') start(part, line);
      else draw();
    } else if ('yomiClose' in b) {
      off();
      opener.focus({ preventScroll: true });
    }
  }, { signal });
  // Most telephones fall silent in the pocket and do not go on by themselves: then it waits at the same sentence.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && state === 'on' && !voices.speaking) start(part, line);
  }, { signal });
  signal.addEventListener('abort', quiet);
  window.addEventListener('pagehide', quiet, { signal });
}
