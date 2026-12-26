import { lineKey, recordedLength, type Actors } from '../../lib/radio/cast';
import { HOUR_QUESTIONS, NEIGHBOURS, QUESTIONS, bare, hourQuestion, windowOf, type Neighbour, type QuestionId } from '../../lib/radio/neighbours';
import { lineAt, slotNumber, slotOf, jst } from '../../lib/radio/schedule';
import type { Radio } from '../../lib/radio/sound';

/** After the last answer the board stays with this. */
const DONE = '20人とも、放送で本当に言った言葉です。';
/** How far ahead a voice is looked for: twelve hours. */
const LOOK_AHEAD = 360;

/** When this voice speaks next on the first station; the stories on the telephone are left out, they hide who calls. */
export function nextWords(id: Actors, sec: number): string {
  const first = slotNumber(sec);
  for (let n = first; n < first + LOOK_AHEAD; n++) {
    const slot = slotOf(n);
    if (slot.serial) continue;
    const line = slot.lines.find((l) => windowOf(l.voice) === id && !l.sung && slot.start + l.at + l.len > sec);
    if (!line) continue;
    const at = slot.start + line.at;
    if (at <= sec + 5) return 'いま放送で話しています';
    const { hour, minute } = jst(at);
    return `次の放送は ${hour}:${String(minute).padStart(2, '0')}`;
  }
  return '';
}

/** The house of voices on /radio/. `clock` is the page's own (it can be set to another day). */
export function neighbours(root: HTMLElement, radio: Radio, clock: () => number, signal: AbortSignal) {
  const $ = <T extends HTMLElement>(name: string) => root.querySelector<T>(`[data-nb-${name}]`)!;
  const windows = new Map([...root.querySelectorAll<HTMLButtonElement>('[data-nb-window]')].map((b) => [b.dataset.nbWindow as Actors, b]));
  const asks = [...root.querySelectorAll<HTMLButtonElement>('[data-nb-ask]')];
  const hourly = root.querySelector<HTMLButtonElement>('[data-nb-hour]')!;
  const loud = $<HTMLButtonElement>('voice');
  let question: QuestionId = QUESTIONS[0].id;
  let withVoice = false;
  let chosen = 0;
  /** One element for all lines: an iPhone only lets that one speak that was started by a finger. */
  let player: HTMLAudioElement | undefined;
  let timer = 0;

  const quiet = () => {
    window.clearTimeout(timer);
    player?.pause();
    for (const w of windows.values()) w.classList.remove('is-talking');
  };
  const say = (n: Neighbour): number => {
    quiet();
    const line = n.says[question];
    const w = windows.get(n.id)!;
    w.classList.add('is-talking', 'is-lit');
    $('who').textContent = n.parts;
    $('says').textContent = bare(line);
    $('credit').textContent = `VOICEVOX:${w.dataset.credit}`;
    $('next').textContent = nextWords(n.id, clock());
    if (withVoice) {
      player ??= new Audio();
      player.src = `${import.meta.env.BASE_URL}radio/voice/${lineKey(n.id, line)}.mp3`;
      void player.play().catch(() => undefined);
    }
    // Long enough to be read, also without the voice.
    return Math.max(recordedLength(n.id, line) ?? 0, 0.9 + [...line].length * 0.1) + 0.6;
  };
  /** Everybody once, from whoever was chosen last. */
  const roll = (from: number, done = 0) => {
    const n = NEIGHBOURS[(from + done) % NEIGHBOURS.length]!;
    if (done === NEIGHBOURS.length) {
      quiet();
      $('who').textContent = '';
      $('next').textContent = '';
      $('credit').textContent = '';
      $('says').textContent = DONE;
      return;
    }
    const stay = say(n);
    timer = window.setTimeout(() => roll(from, done + 1), stay * 1000);
  };

  for (const b of asks) {
    b.addEventListener('click', () => {
      question = b.dataset.nbAsk as QuestionId;
      $('q').textContent = b.textContent;
      for (const other of asks) other.setAttribute('aria-pressed', String(other === b));
      for (const w of windows.values()) w.classList.remove('is-lit');
      roll(chosen);
      chosen = 0;
    });
  }
  for (const [id, w] of windows) {
    w.addEventListener('click', () => {
      chosen = NEIGHBOURS.findIndex((n) => n.id === id);
      const stay = say(NEIGHBOURS[chosen]!);
      timer = window.setTimeout(quiet, stay * 1000);
    });
  }
  const setVoice = (on: boolean) => {
    withVoice = on;
    loud.setAttribute('aria-pressed', String(on));
    loud.textContent = on ? '声を止める' : '声を出す';
    if (!on) player?.pause();
  };
  loud.addEventListener('click', () => {
    setVoice(!withVoice);
    if (!withVoice) return;
    // The broadcast and the house would talk at the same time.
    radio.stop();
    const id = root.querySelector<HTMLElement>('.is-talking')?.dataset.nbWindow ?? NEIGHBOURS[0].id;
    const i = NEIGHBOURS.findIndex((n) => n.id === id);
    if (root.querySelector('[data-nb-ask][aria-pressed="true"]')) roll(i);
    else timer = window.setTimeout(quiet, say(NEIGHBOURS[i]) * 1000);
  });
  radio.onChange(() => radio.playing && withVoice && setVoice(false), signal);

  /** Whoever is on the air this moment has the red lamp over the window. */
  const onAir = () => {
    const sec = clock();
    const ask = hourQuestion(jst(sec));
    // Not while it is being answered: the board above shows the question that was put.
    if (hourly.dataset.nbAsk !== ask && hourly.getAttribute('aria-pressed') !== 'true') {
      hourly.dataset.nbAsk = ask;
      hourly.textContent = HOUR_QUESTIONS[ask];
    }
    const slot = slotOf(slotNumber(sec));
    const line = slot.serial ? undefined : lineAt(slot, sec - slot.start);
    const id = line && !line.sung ? windowOf(line.voice) : undefined;
    for (const [key, w] of windows) w.classList.toggle('is-air', key === id);
  };
  const lamp = window.setInterval(onAir, 500);
  onAir();
  $('next').textContent = nextWords(NEIGHBOURS[0].id, clock());
  signal.addEventListener('abort', () => {
    window.clearInterval(lamp);
    quiet();
  });
}
