/**
 * Plays the programme with Web Audio, following the clock. The tunes are made here; the voices are
 * recordings (cast.ts), one small file a line, fetched shortly before they are due.
 */
import { lineKey, recordedLength } from './cast';
import { writeTune, type MusicNote } from './music';
import { SLOT, SLOTS_PER_HOUR, slotNumber, slotOf, type Line, type Slot } from './schedule';
import { KNOCK_EVERY, isKnock, knocksIn } from './serial';
import { japaneseVoice, readable } from './voice';

const hz = (key: number) => 440 * 2 ** ((key - 69) / 12);

export interface Desk {
  ac: BaseAudioContext;
  talk: GainNode;
  music: GainNode;
  noise: AudioBuffer;
}

/** The nodes every sound goes through. */
export function setDesk(ac: BaseAudioContext, out: AudioNode): Desk {
  const noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const data = noise.getChannelData(0);
  let seed = 1;
  for (let i = 0; i < data.length; i++) {
    seed = (seed * 16807) % 2147483647;
    data[i] = (seed / 2147483647) * 2 - 1;
  }
  const loop = () => {
    const src = ac.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    src.start();
    return src;
  };
  const gain = (value: number, to: AudioNode) => {
    const g = ac.createGain();
    g.gain.value = value;
    g.connect(to);
    return g;
  };
  const filter = (type: BiquadFilterType, frequency: number, q: number, to: AudioNode) => {
    const f = ac.createBiquadFilter();
    f.type = type;
    f.frequency.value = frequency;
    f.Q.value = q;
    f.connect(to);
    return f;
  };
  const music = gain(0.85, out);
  const talk = gain(1.6, out);
  // The air of a far-off station.
  loop().connect(filter('bandpass', 2600, 0.5, gain(0.0028, out)));

  return { ac, music, talk, noise };
}

/** One note of a tune at audio time `when`. */
function play(desk: Desk, n: MusicNote, when: number) {
  const { ac, music, noise } = desk;
  const env = ac.createGain();
  env.connect(music);
  env.gain.setValueAtTime(0, when);
  const osc = (type: OscillatorType, frequency: number, to: AudioNode, stop: number) => {
    const o = ac.createOscillator();
    o.type = type;
    o.frequency.value = frequency;
    o.connect(to);
    o.start(when);
    o.stop(stop);
    return o;
  };
  const f = hz(n.key);
  if (n.inst === 'tick' || n.inst === 'brush') {
    const src = ac.createBufferSource();
    src.buffer = noise;
    const hp = ac.createBiquadFilter();
    hp.type = n.inst === 'tick' ? 'highpass' : 'bandpass';
    hp.frequency.value = n.inst === 'tick' ? 7000 : 2400;
    src.connect(hp).connect(env);
    env.gain.setValueAtTime(n.gain, when);
    env.gain.exponentialRampToValueAtTime(0.0001, when + n.len);
    src.start(when, (n.at * 0.37) % 1.5, n.len + 0.02);
    return;
  }
  if (n.inst === 'thump') {
    const o = osc('sine', 110, env, when + 0.3);
    o.frequency.exponentialRampToValueAtTime(46, when + 0.12);
    env.gain.setValueAtTime(n.gain, when);
    env.gain.exponentialRampToValueAtTime(0.0001, when + 0.24);
    return;
  }
  if (n.inst === 'pad') {
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 900;
    lp.connect(env);
    const end = when + n.len + 0.4;
    osc('sawtooth', f * 0.997, lp, end);
    osc('sawtooth', f * 1.003, lp, end);
    env.gain.linearRampToValueAtTime(n.gain, when + Math.min(0.5, n.len / 3));
    env.gain.setValueAtTime(n.gain, when + n.len * 0.8);
    env.gain.linearRampToValueAtTime(0, end);
    return;
  }
  if (n.inst === 'reed') {
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = Math.min(3200, f * 4);
    lp.connect(env);
    const end = when + n.len + 0.12;
    const o = osc('square', f, lp, end);
    const wobble = ac.createGain();
    wobble.gain.value = f * 0.006;
    wobble.connect(o.frequency);
    osc('sine', 5.4, wobble, end);
    env.gain.linearRampToValueAtTime(n.gain * 0.5, when + 0.03);
    env.gain.setTargetAtTime(n.gain * 0.34, when + 0.05, 0.15);
    env.gain.setTargetAtTime(0, when + n.len, 0.03);
    return;
  }
  // Struck and plucked things: a quick start, then the sound dies away by itself.
  const ring = n.inst === 'bell' ? Math.max(1.4, n.len * 1.6) : n.inst === 'bass' ? n.len * 1.3 : Math.max(0.35, n.len);
  env.gain.linearRampToValueAtTime(n.gain, when + 0.006);
  env.gain.exponentialRampToValueAtTime(0.0001, when + ring);
  osc(n.inst === 'bell' ? 'sine' : 'triangle', f, env, when + ring + 0.02);
  if (n.inst === 'bell') {
    const top = ac.createGain();
    top.connect(env);
    top.gain.setValueAtTime(0.35, when);
    top.gain.exponentialRampToValueAtTime(0.001, when + 0.25);
    osc('sine', f * 4, top, when + 0.3);
  }
}

/** The time signal: three short, one long, the long one on the hour. */
function pips(desk: Desk, slot: Slot): Cue[] {
  if ((slot.n + 1) % SLOTS_PER_HOUR !== 0) return [];
  return [3, 2, 1, 0].map((left) => ({
    at: SLOT - left - (left ? 0 : 0.001),
    run: (when) => {
      const env = desk.ac.createGain();
      env.connect(desk.music);
      const o = desk.ac.createOscillator();
      o.frequency.value = left ? 440 : 880;
      o.connect(env);
      const len = left ? 0.1 : 0.9;
      env.gain.setValueAtTime(0, when);
      env.gain.linearRampToValueAtTime(0.14, when + 0.005);
      env.gain.setValueAtTime(0.14, when + len * 0.6);
      env.gain.linearRampToValueAtTime(0, when + len);
      o.start(when);
      o.stop(when + len);
    },
  }));
}

/** Somebody's knuckles on a floor, a storey away. */
export const knocks = (desk: Desk, lines: readonly Line[]): Cue[] =>
  lines.filter((l) => isKnock(l.text)).flatMap((l) =>
    Array.from({ length: knocksIn(l.text) }, (_, i) => {
      const at = l.at + 0.15 + i * KNOCK_EVERY;
      return { at, run: (when: number) => play(desk, { at, key: 0, len: 0.24, gain: 0.7, inst: 'thump' }, when) };
    }),
  );

export interface Cue {
  /** Seconds from the start of the slot. */
  at: number;
  run: (when: number) => void;
}

export const tuneCues = (desk: Desk, tune: Pick<Slot['tune'], 'at' | 'len' | 'mood' | 'seed'>): Cue[] =>
  writeTune(tune).map((n): Cue => ({ at: tune.at + n.at, run: (w) => play(desk, n, w) }));

/** The tune and the time signal of a slot, in order. The voices are laid by Radio. */
export function cuesOf(desk: Desk, slot: Slot): Cue[] {
  return [...tuneCues(desk, slot.tune), ...knocks(desk, slot.lines), ...pips(desk, slot)].sort((a, b) => a.at - b.at);
}

const TICK = 400;
/** Sound is laid this far ahead: background tabs only wake the timer about once a second. */
const AHEAD = 2.6;
/** Voices are fetched this many seconds before they are due. */
const FETCH_AHEAD = 14;

export class Radio {
  playing = false;
  private ac: AudioContext | undefined;
  private desk: Desk | undefined;
  private timer = 0;
  private laid = 0;
  private cues = new Map<number, Cue[]>();
  private spoken = '';
  /** Recordings by key: on their way, ready, or missing. */
  private clips = new Map<string, AudioBuffer | 'coming' | 'missing'>();
  private said = new Set<string>();
  private listeners = new Set<() => void>();

  constructor(private news: readonly string[]) {}

  onChange(fn: () => void, signal: AbortSignal) {
    this.listeners.add(fn);
    signal.addEventListener('abort', () => this.listeners.delete(fn));
  }

  /** Call from a click: browsers only allow sound after one. */
  start() {
    if (this.playing) return;
    try {
      this.ac = new AudioContext();
    } catch {
      return;
    }
    const master = this.ac.createDynamicsCompressor();
    master.threshold.value = -14;
    master.ratio.value = 4;
    master.connect(this.ac.destination);
    this.desk = setDesk(this.ac, master);
    void this.ac.resume();
    // iPhones only let a page speak later if it has spoken once inside the click.
    if ('speechSynthesis' in window) {
      const first = new SpeechSynthesisUtterance(' ');
      first.volume = 0;
      speechSynthesis.speak(first);
    }
    this.playing = true;
    this.laid = Date.now() / 1000 + 0.1;
    this.timer = window.setInterval(() => this.lay(), TICK);
    this.lay();
    this.tell();
  }

  stop() {
    if (!this.playing) return;
    this.playing = false;
    window.clearInterval(this.timer);
    this.cues.clear();
    this.clips.clear();
    this.said.clear();
    this.hush();
    void this.ac?.close();
    this.ac = undefined;
    this.desk = undefined;
    this.tell();
  }

  private hush() {
    this.spoken = '';
    if ('speechSynthesis' in window) speechSynthesis.cancel();
  }

  private tell() {
    for (const fn of this.listeners) fn();
  }

  private lay() {
    if (!this.ac || !this.desk) return;
    if (this.ac.state !== 'running') {
      // A phone call or a locked screen stopped it; pick the programme up where the clock is.
      this.laid = Date.now() / 1000 + 0.1;
      void this.ac.resume();
      return;
    }
    const now = Date.now() / 1000;
    // Late (the tab slept): what was missed stays missed, as on a real radio.
    const from = Math.max(this.laid, now);
    const to = now + AHEAD;
    if (to <= from) return;
    // Audio time minus wall time.
    const toAudio = this.ac.currentTime - now;
    for (let n = slotNumber(from); n <= slotNumber(to); n++) {
      const slot = slotOf(n, this.news);
      let cues = this.cues.get(n);
      if (!cues) {
        cues = cuesOf(this.desk, slot);
        this.cues.set(n, cues);
      }
      for (const cue of cues) {
        const at = slot.start + cue.at;
        if (at >= from && at < to) cue.run(at + toAudio);
      }
    }
    for (const n of this.cues.keys()) if (n < slotNumber(now)) this.cues.delete(n);
    this.laid = to;
    this.voices(now, toAudio);
    this.speak(now);
  }

  private fetchClip(key: string) {
    const ac = this.ac!;
    this.clips.set(key, 'coming');
    fetch(`${import.meta.env.BASE_URL}radio/voice/${key}.mp3`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((data) => ac.decodeAudioData(data))
      .then((clip) => this.ac === ac && this.clips.set(key, clip))
      .catch(() => this.ac === ac && this.clips.set(key, 'missing'));
  }

  /** Lays the recorded lines that are due; somebody who tunes in mid-sentence hears the rest of it. */
  private voices(now: number, toAudio: number) {
    const n = slotNumber(now);
    for (const slot of [slotOf(n, this.news), slotOf(n + 1, this.news)]) {
      for (const line of slot.lines) {
        const start = slot.start + line.at;
        if (start > now + FETCH_AHEAD || start + line.len < now + 0.3 || recordedLength(line.voice, line.text) === undefined) continue;
        const id = `${slot.n}:${line.at}`;
        if (this.said.has(id)) continue;
        const key = lineKey(line.voice, line.text);
        const clip = this.clips.get(key);
        if (!clip) this.fetchClip(key);
        if (!(clip instanceof AudioBuffer) || start > now + AHEAD) continue;
        const at = Math.max(start, now + 0.05);
        const src = this.desk!.ac.createBufferSource();
        src.buffer = clip;
        src.connect(this.desk!.talk);
        src.start(at + toAudio, at - start);
        this.said.add(id);
        this.clips.delete(key);
      }
    }
  }

  private byDevice(line: Line): boolean {
    if (isKnock(line.text)) return false;
    return recordedLength(line.voice, line.text) === undefined || this.clips.get(lineKey(line.voice, line.text)) === 'missing';
  }

  /** Reads a line that has no recording with the voice that came with the device. */
  private speak(now: number) {
    const voice = 'speechSynthesis' in window && japaneseVoice(speechSynthesis.getVoices());
    if (!voice) return;
    const slot = slotOf(slotNumber(now), this.news);
    const t = now - slot.start;
    const line = slot.lines.find((l) => t >= l.at - 0.1 && t < l.at + 1.2);
    if (!line || !this.byDevice(line)) return;
    const id = `${slot.n}:${line.at}`;
    if (id === this.spoken) return;
    this.spoken = id;
    const words = new SpeechSynthesisUtterance(readable(line.text));
    // A slow voice must not fall further and further behind the captions.
    if (speechSynthesis.pending) speechSynthesis.cancel();
    words.voice = voice;
    words.lang = voice.lang;
    words.rate = 1.15;
    words.pitch = line.voice === 'hut' ? 1.4 : 0.95;
    speechSynthesis.speak(words);
  }
}
