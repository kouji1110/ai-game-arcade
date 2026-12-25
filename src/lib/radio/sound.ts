/**
 * Plays the programme with Web Audio, following the clock. The tunes are made here; the voices are
 * recordings (cast.ts), one small file a line, fetched shortly before they are due.
 */
import { BELL_AT, cafeNoises, cafeNotes } from './cafe';
import { lineKey, recordedLength } from './cast';
import { applianceTune, isSound, soundBits } from './kaden/sound';
import { BLOWN, RATE, drumOf, isSampled, roomOf, sampleOf, type Blown } from './instruments';
import { writeTune, type Drum, type Inst, type MusicNote, type Player } from './music';
import { SLOT, SLOTS_PER_HOUR, onChannel, slotNumber, type Channel, type Line, type Slot } from './schedule';
import { KNOCK_EVERY, isKnock, knocksIn } from './serial';
import { pausedNow, playingKeys, showPlaying } from './now-playing';
import { noisesOf, type Noise } from './sounds';
import { speakerOf } from './speaker';
import { japaneseVoice, readable } from './voice';

const hz = (key: number) => 440 * 2 ** ((key - 69) / 12);

export interface Desk {
  ac: BaseAudioContext;
  talk: GainNode;
  music: GainNode;
  /** Where each instrument stands: left or right, near or far. */
  seats: Map<Inst, AudioNode>;
  room: AudioNode;
  noise: AudioBuffer;
  samples: Map<string, AudioBuffer>;
  waves: Map<Player, PeriodicWave>;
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
  const music = gain(MUSIC, out);
  const talk = gain(1.6, out);
  const hall = ac.createConvolver();
  const sides = [roomOf(0, ac.sampleRate), roomOf(1, ac.sampleRate)];
  const walls = ac.createBuffer(2, sides[0].length, ac.sampleRate);
  sides.forEach((side, c) => walls.getChannelData(c).set(side));
  hall.buffer = walls;
  hall.connect(music);
  // The air of a far-off station.
  loop().connect(filter('bandpass', 2600, 0.5, gain(0.0028, out)));

  return { ac, music, talk, noise, room: filter('highpass', 180, 0.5, hall), seats: new Map(), samples: new Map(), waves: new Map() };
}
/** How loud the bands are beside the voices. */
const MUSIC = 0.72;

/** Left to right (-1 to 1), how much of the room is heard, and how near the microphone it stands. */
const SEATS: Partial<Record<Inst, readonly [number, number, number]>> = {
  piano: [-0.22, 0.2, 1.15], guitar: [0.3, 0.16, 1.25], vibes: [0.24, 0.3, 0.63], box: [-0.1, 0.34, 0.72], marimba: [-0.32, 0.2, 0.9],
  accordion: [-0.12, 0.2, 1.05], clarinet: [0.08, 0.26, 0.56], flute: [-0.08, 0.3, 0.63], melodica: [0.12, 0.22, 0.95], mochi: [-0.05, 0.24, 0.8], strings: [0, 0.5, 0.56], epiano: [-0.14, 0.24, 0.8],
  bass: [0, 0.05, 0.92], brush: [0.2, 0.16, 2.2], swish: [0.26, 0.14, 1.7], shaker: [-0.4, 0.1, 2.4], hat: [0.38, 0.12, 2], rim: [-0.28, 0.2, 2.2], kick: [0, 0.06, 1.5],
};
function seatOf(desk: Desk, inst: Inst): AudioNode {
  const there = desk.seats.get(inst);
  if (there) return there;
  const { ac } = desk;
  const seat = ac.createGain();
  const [side, far, near] = SEATS[inst] ?? [0, 0, 1];
  seat.gain.value = near;
  const send = ac.createGain();
  send.gain.value = far;
  seat.connect(send).connect(desk.room);
  // Older iPhones have no panner: everybody sits in the middle.
  const pan = 'createStereoPanner' in ac ? ac.createStereoPanner() : undefined;
  if (pan) {
    pan.pan.value = side;
    seat.connect(pan).connect(desk.music);
  } else seat.connect(desk.music);
  desk.seats.set(inst, seat);
  return seat;
}

/** One sample serves the keys beside it too: at most this many semitones apart. */
const SPREAD = 3;
/** So many samples are kept; the oldest go first. */
const KEPT = 90;
function sampled(desk: Desk, name: string, make: () => Float32Array): AudioBuffer {
  const there = desk.samples.get(name);
  if (there) return there;
  const data = make();
  const buffer = desk.ac.createBuffer(1, data.length, RATE);
  buffer.getChannelData(0).set(data);
  if (desk.samples.size >= KEPT) desk.samples.delete(desk.samples.keys().next().value!);
  desk.samples.set(name, buffer);
  return buffer;
}

function strike(desk: Desk, n: MusicNote, when: number) {
  const { ac } = desk;
  const player = n.inst as Player;
  const near = Math.round(n.key / SPREAD) * SPREAD;
  const src = ac.createBufferSource();
  src.buffer = sampled(desk, `${player}${near}`, () => sampleOf(player, near));
  src.playbackRate.value = 2 ** ((n.key - near) / 12);
  const env = ac.createGain();
  env.gain.setValueAtTime(n.gain, when);
  // Bars and the comb of a music box ring on; a string is stopped by the hand.
  const rings = player === 'epiano' || player === 'box' || player === 'vibes' || player === 'marimba';
  const end = when + n.len + (rings ? 1.4 : 0.05);
  env.gain.setTargetAtTime(0, end, rings ? 0.3 : player === 'bass' ? 0.05 : 0.11);
  src.connect(env);
  // Played softly, everything is duller too.
  const lid = ac.createBiquadFilter();
  lid.type = 'lowpass';
  lid.frequency.value = 1600 + 14000 * n.gain;
  env.connect(lid).connect(seatOf(desk, player));
  src.start(when);
  src.stop(end + (rings ? 1.6 : 0.6));
}

function blow(desk: Desk, n: MusicNote, when: number, how: Blown) {
  const { ac } = desk;
  const player = n.inst as Player;
  let wave = desk.waves.get(player);
  if (!wave) {
    const size = how.overtones.length + 1;
    wave = ac.createPeriodicWave(new Float32Array(size), Float32Array.from([0, ...how.overtones]));
    desk.waves.set(player, wave);
  }
  const end = when + Math.max(n.len, how.attack + 0.03);
  const env = ac.createGain();
  const loud = n.gain * how.gain;
  env.gain.setValueAtTime(0, when);
  env.gain.linearRampToValueAtTime(loud, when + how.attack);
  // A long note swells a little and then lets go.
  if (n.len > 0.7) env.gain.linearRampToValueAtTime(loud * 1.12, when + how.attack + (n.len - how.attack) * 0.4);
  env.gain.linearRampToValueAtTime(loud * 0.82, end);
  env.gain.setTargetAtTime(0, end, how.release / 2.5);
  const lid = ac.createBiquadFilter();
  lid.type = 'lowpass';
  const f = hz(n.key);
  // The sound opens as the breath comes.
  lid.frequency.setValueAtTime(f * 2, when);
  lid.frequency.linearRampToValueAtTime(Math.min(9000, f * (5 + n.gain * 7)), when + how.attack * 1.6);
  lid.connect(env).connect(seatOf(desk, player));
  const stop = end + how.release * 2;
  const reeds = [-how.apart / 2, ...(how.apart ? [how.apart / 2] : [])].map((cents) => {
    const o = ac.createOscillator();
    o.setPeriodicWave(wave);
    o.frequency.value = f;
    if (n.from !== undefined && n.from !== n.key) {
      o.frequency.setValueAtTime(hz(n.from), when);
      o.frequency.exponentialRampToValueAtTime(f, when + 0.13);
    }
    // It comes to its pitch from just below.
    o.detune.setValueAtTime(cents - 22, when);
    o.detune.linearRampToValueAtTime(cents, when + 0.06);
    o.connect(lid);
    o.start(when);
    o.stop(stop);
    return o;
  });
  if (how.sway && n.len > 0.35) {
    const lfo = ac.createOscillator();
    lfo.frequency.value = how.rate;
    const depth = ac.createGain();
    // Vibrato only once the note stands.
    depth.gain.setValueAtTime(0, when + 0.16);
    depth.gain.linearRampToValueAtTime(how.sway, when + 0.5);
    lfo.connect(depth);
    for (const o of reeds) depth.connect(o.detune);
    lfo.start(when);
    lfo.stop(stop);
  }
  if (how.breath) {
    const air = ac.createBufferSource();
    air.buffer = desk.noise;
    const band = ac.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = Math.min(6000, f * 3);
    band.Q.value = 0.8;
    const amount = ac.createGain();
    amount.gain.setValueAtTime(how.breath * 3, when);
    amount.gain.setTargetAtTime(how.breath, when + 0.03, 0.05);
    air.connect(band).connect(amount).connect(env);
    air.start(when, (n.at * 0.37) % 1);
    air.loop = true;
    air.stop(stop);
  }
}

/** One note of a tune at audio time `when`. */
export function play(desk: Desk, n: MusicNote, when: number) {
  if (n.inst === 'thump') return thump(desk, n, when);
  const how = BLOWN[n.inst as Player];
  if (how) return blow(desk, n, when, how);
  if (isSampled(n.inst as Player)) return strike(desk, n, when);
  const src = desk.ac.createBufferSource();
  src.buffer = sampled(desk, n.inst, () => drumOf(n.inst as Drum));
  const env = desk.ac.createGain();
  env.gain.value = n.gain;
  src.connect(env).connect(seatOf(desk, n.inst));
  src.start(when);
}

function thump({ ac, music }: Desk, n: MusicNote, when: number) {
  const env = ac.createGain();
  env.connect(music);
  const o = ac.createOscillator();
  o.frequency.value = 110;
  o.connect(env);
  o.start(when);
  o.stop(when + 0.3);
  o.frequency.exponentialRampToValueAtTime(46, when + 0.12);
  env.gain.setValueAtTime(n.gain, when);
  env.gain.exponentialRampToValueAtTime(0.0001, when + 0.24);
}

/** The time signal: three short, one long, the long one on the hour. */
function pips(desk: Desk, slot: Slot): Cue[] {
  if (slot.kind === 'music' || (slot.n + 1) % SLOTS_PER_HOUR !== 0) return [];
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

/** The bell of the seat belt sign: one note when it comes on, two when it goes off. */
function bell({ ac, music, room }: Desk, when: number, off: boolean) {
  (off ? [659.3, 523.3] : [523.3]).forEach((f, i) => {
    for (const [k, loud] of [[1, 0.13], [2, 0.03]] as const) {
      const at = when + i * 0.42;
      const o = ac.createOscillator();
      const env = ac.createGain();
      o.frequency.value = f * k;
      env.gain.setValueAtTime(0, at);
      env.gain.linearRampToValueAtTime(loud, at + 0.012);
      env.gain.setTargetAtTime(0, at + 0.012, 0.42 / k);
      o.connect(env);
      env.connect(music);
      env.connect(room);
      o.start(at);
      o.stop(at + 2.4);
    }
  });
}

/** Somebody's knuckles on a floor, a storey away. */
export const knocks = (desk: Desk, lines: readonly Line[]): Cue[] =>
  lines.filter((l) => isKnock(l.text)).flatMap((l) =>
    Array.from({ length: knocksIn(l.text) }, (_, i) => {
      const at = l.at + 0.15 + i * KNOCK_EVERY;
      return { at, run: (when: number) => play(desk, { at, key: 0, len: 0.24, gain: 0.7, inst: 'thump' }, when) };
    }),
  );

/** One sound of 「町の音」. */
export function noise({ ac, room, music, noise: hiss }: Desk, n: Noise, when: number) {
  const env = ac.createGain();
  const rise = Math.min(n.rise, n.len * 0.6);
  env.gain.setValueAtTime(0, when);
  env.gain.linearRampToValueAtTime(n.gain, when + Math.max(0.002, rise));
  // Long ones cross over into the next; short ones die away like a knock.
  if (n.len > 1.5) env.gain.linearRampToValueAtTime(0, when + n.len);
  else env.gain.setTargetAtTime(0, when + rise, (n.len - rise) / 3);
  const end = when + n.len + (n.len > 1.5 ? 0.02 : n.len);
  if (n.kind === 'tone') {
    const o = ac.createOscillator();
    o.frequency.setValueAtTime(n.from, when);
    o.frequency.exponentialRampToValueAtTime(n.to, when + n.len);
    o.connect(env);
    o.start(when);
    o.stop(end);
  } else {
    const src = ac.createBufferSource();
    src.buffer = hiss;
    src.loop = true;
    const f = ac.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = n.q ?? 0.7;
    f.frequency.setValueAtTime(n.from, when);
    f.frequency.exponentialRampToValueAtTime(n.to, when + n.len);
    src.connect(f).connect(env);
    src.start(when, (n.at * 0.37) % 1.9);
    src.stop(end);
  }
  const far = ac.createGain();
  far.gain.value = n.far;
  env.connect(far).connect(room);
  const near = ac.createGain();
  near.gain.value = 1 - n.far * 0.6;
  env.connect(near);
  if ('createStereoPanner' in ac) {
    const pan = ac.createStereoPanner();
    pan.pan.value = n.side;
    near.connect(pan).connect(music);
  } else near.connect(music);
}

export interface Cue {
  /** Seconds from the start of the slot. */
  at: number;
  run: (when: number) => void;
}

export const tuneCues = (desk: Desk, tune: Parameters<typeof writeTune>[0] & { at: number }): Cue[] =>
  writeTune(tune).map((n): Cue => ({ at: tune.at + n.at, run: (w) => play(desk, n, w) }));

/** The tune and the time signal of a slot, in order. The voices are laid by Radio. */
export function cuesOf(desk: Desk, slot: Slot): Cue[] {
  if (slot.spot) return noisesOf(slot.n, slot.sky).map((x) => ({ at: x.at, run: (when) => noise(desk, x, when) }));
  if (slot.cafe) {
    const sign: Cue[] = slot.lines.length ? [{ at: BELL_AT, run: (when) => bell(desk, when, !slot.cafe!.seated) }] : [];
    return [
      ...cafeNotes(slot.n).map((x): Cue => ({ at: x.at, run: (when) => play(desk, x, when) })),
      ...cafeNoises(slot.n, slot.sky).map((x): Cue => ({ at: x.at, run: (when) => noise(desk, x, when) })),
      ...sign,
    ].sort((a, b) => a.at - b.at);
  }
  if (slot.kaden) {
    const heard = [
      ...slot.lines.flatMap((l) => soundBits(l.text).map((x) => ({ ...x, at: l.at + x.at }))),
      ...applianceTune(slot.tune.title, slot.tune.len, slot.n).map((x) => ({ ...x, at: slot.tune.at + x.at })),
    ];
    return heard.map((x): Cue => ({ at: x.at, run: (when) => noise(desk, x, when) })).sort((a, b) => a.at - b.at);
  }
  return [...tuneCues(desk, slot.tune), ...knocks(desk, slot.lines), ...pips(desk, slot)].sort((a, b) => a.at - b.at);
}

const TICK = 400;
/** Sound is laid this far ahead: background tabs only wake the timer about once a second. */
const AHEAD = 2.6;
/** Voices are fetched this many seconds before they are due. */
const FETCH_AHEAD = 14;
/** With the screen dark a phone wakes the page less often: more is laid at a time. */
const AHEAD_DARK = 9;
/** Before the timer stops the radio it gets quieter for so many seconds. */
const FADE = 12;

export class Radio {
  playing = false;
  channel: Channel = 1;
  /** When the radio stops by itself (seconds, wall clock). */
  stopsAt: number | undefined;
  private volume: GainNode | undefined;
  private shown = '';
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

  /** Call from a click: browsers only allow sound after one. `ready` was opened in the click, when this file had to be fetched first. */
  start(ready?: AudioContext) {
    if (this.playing) return;
    try {
      this.ac = ready ?? new AudioContext();
    } catch {
      return;
    }
    const master = this.ac.createDynamicsCompressor();
    master.threshold.value = -14;
    master.ratio.value = 4;
    const speaker = speakerOf(this.ac);
    this.volume = this.ac.createGain();
    master.connect(this.volume).connect(speaker.node);
    speaker.wake();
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
    document.addEventListener('visibilitychange', this.onSight);
    playingKeys({ pause: () => this.stop(), stop: () => this.stop(), play: () => this.start() });
    this.tell();
  }

  /** The moment the screen goes dark the next seconds are laid at once. */
  private onSight = () => this.lay();

  /** Stops by itself after so many minutes; without a number it plays on. */
  sleepIn(minutes?: number) {
    this.stopsAt = minutes === undefined ? undefined : Date.now() / 1000 + minutes * 60;
    if (this.ac && this.volume) this.volume.gain.cancelScheduledValues(0).setValueAtTime(1, this.ac.currentTime);
    this.tell();
  }

  /** True when it was time to stop. */
  private sleeps(now: number): boolean {
    if (this.stopsAt === undefined || !this.ac || !this.volume) return false;
    const left = this.stopsAt - now;
    if (left <= 0) {
      this.stop();
      return true;
    }
    if (left <= FADE) this.volume.gain.setTargetAtTime(left / FADE, this.ac.currentTime, 0.2);
    return false;
  }

  /** Call from a click, too: what is playing is cut off, and the other channel begins where its clock is. */
  tuneTo(channel: Channel) {
    if (channel === this.channel) return;
    const on = this.playing;
    const { stopsAt } = this;
    this.stop();
    this.stopsAt = stopsAt;
    this.channel = channel;
    if (on) this.start();
    else this.tell();
  }

  private slot(n: number): Slot {
    return onChannel(this.channel, n, this.news);
  }

  stop() {
    if (!this.playing) return;
    this.playing = false;
    window.clearInterval(this.timer);
    this.cues.clear();
    this.clips.clear();
    this.said.clear();
    this.hush();
    this.stopsAt = undefined;
    this.shown = '';
    document.removeEventListener('visibilitychange', this.onSight);
    pausedNow();
    if (this.ac) speakerOf(this.ac).rest();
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
    if (!this.ac || !this.desk || this.sleeps(Date.now() / 1000)) return;
    speakerOf(this.ac).wake();
    if (this.ac.state !== 'running') {
      // A phone call or a locked screen stopped it; pick the programme up where the clock is.
      this.laid = Date.now() / 1000 + 0.1;
      void this.ac.resume();
      return;
    }
    const now = Date.now() / 1000;
    // Late (the tab slept): what was missed stays missed, as on a real radio.
    const from = Math.max(this.laid, now);
    const ahead = document.hidden ? AHEAD_DARK : AHEAD;
    const to = now + ahead;
    this.nowOn(now);
    if (to <= from) return;
    // Audio time minus wall time.
    const toAudio = this.ac.currentTime - now;
    for (let n = slotNumber(from); n <= slotNumber(to); n++) {
      const slot = this.slot(n);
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
    this.voices(now, toAudio, ahead);
    this.speak(now);
  }

  /** The name of what is on, for the locked screen. */
  private nowOn(now: number) {
    const slot = this.slot(slotNumber(now));
    const title = slot.cafe ? `喫茶　曲「${slot.title}」` : slot.spot ? `町の音　${slot.spot.name}` : now - slot.start >= slot.tune.at ? `曲「${slot.tune.title}」` : slot.corner;
    if (title === this.shown) return;
    this.shown = title;
    showPlaying({ title, by: 'となり町ラジオ' });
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
  private voices(now: number, toAudio: number, ahead: number) {
    const n = slotNumber(now);
    for (const slot of [this.slot(n), this.slot(n + 1)]) {
      for (const line of slot.lines) {
        const start = slot.start + line.at;
        if (start > now + FETCH_AHEAD + ahead || start + line.len < now + 0.3 || line.sung || recordedLength(line.voice, line.text) === undefined) continue;
        const id = `${slot.n}:${line.at}`;
        if (this.said.has(id)) continue;
        const key = lineKey(line.voice, line.text);
        const clip = this.clips.get(key);
        if (!clip) this.fetchClip(key);
        if (!(clip instanceof AudioBuffer) || start > now + ahead) continue;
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
    if (line.sung || isKnock(line.text) || isSound(line.text)) return false;
    return recordedLength(line.voice, line.text) === undefined || this.clips.get(lineKey(line.voice, line.text)) === 'missing';
  }

  /** Reads a line that has no recording with the voice that came with the device. */
  private speak(now: number) {
    const voice = 'speechSynthesis' in window && japaneseVoice(speechSynthesis.getVoices());
    if (!voice) return;
    const slot = this.slot(slotNumber(now));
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
