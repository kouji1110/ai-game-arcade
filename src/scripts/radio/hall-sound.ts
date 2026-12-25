/** The sound of 「町の音楽会」: notes and voices laid by the clock of the concert, and the people in the hall. */
import { lineKey, recordedLength } from '../../lib/radio/cast';
import { CLAP, LEAVING, concertOf, type Concert, type Part } from '../../lib/radio/hall/show';
import { DOORS, lastStart, nextStart } from '../../lib/radio/hall/times';
import { noise, play, setDesk, type Desk } from '../../lib/radio/sound';
import { speakerOf } from '../../lib/radio/speaker';

const AHEAD = 2.6;
const DARK = 9;
const RATE = 24_000;

/** Many hands: three seconds of them, which go round. */
function applause(ac: BaseAudioContext): AudioBuffer {
  const buffer = ac.createBuffer(1, RATE * 3, RATE);
  const out = buffer.getChannelData(0);
  let s = 7;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let c = 0; c < 420; c++) {
    const from = Math.floor(rnd() * out.length);
    const loud = 0.08 + rnd() ** 3 * 0.5;
    // Each pair of hands has a hollow of its own.
    const tone = 0.18 + rnd() * 0.3;
    let a = 0;
    let b = 0;
    for (let i = 0; i < 700; i++) {
      a += (rnd() * 2 - 1 - a) * tone * 1.8;
      b += (a - b) * 0.12;
      out[(from + i) % out.length] += (a - b) * loud * Math.exp(-i / 150);
    }
  }
  return buffer;
}
/** Voices one cannot make out: before it begins, and while everybody goes home. */
function murmur(ac: BaseAudioContext): AudioBuffer {
  const buffer = ac.createBuffer(1, RATE * 5, RATE);
  const out = buffer.getChannelData(0);
  let s = 99;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let v = 0; v < 26; v++) {
    const pitch = 95 + rnd() * 150;
    let i = Math.floor(rnd() * out.length);
    for (let w = 0; w < 16; w++) {
      const len = Math.floor((0.09 + rnd() * 0.16) * RATE);
      const mouth = 380 + rnd() * 700;
      const f = pitch * (0.9 + rnd() * 0.24);
      const loud = 0.03 + rnd() * 0.035;
      for (let k = 0; k < len; k++) {
        const t = k / RATE;
        const shape = Math.sin((k / len) * Math.PI) ** 2;
        out[(i + k) % out.length] += loud * shape * Math.sin(2 * Math.PI * f * t + Math.sin(2 * Math.PI * mouth * t) * 0.9) * (0.6 + 0.4 * Math.sin(2 * Math.PI * mouth * t));
      }
      i += len + Math.floor((rnd() < 0.25 ? 0.5 : 0.03) * RATE);
    }
  }
  return buffer;
}

interface Sound { at: number; run: (when: number) => void }

export class HallSound {
  on = false;
  private ac: AudioContext | undefined;
  private desk: Desk | undefined;
  private out: GainNode | undefined;
  private timer = 0;
  private laid = 0;
  private parts = new Map<Part, Sound[]>();
  private said = new Set<string>();
  private clips = new Map<string, AudioBuffer | 'coming' | 'missing'>();
  private hands: AudioBuffer | undefined;
  private talk: AudioBuffer | undefined;
  private crowd: { gain: GainNode; hands: GainNode } | undefined;

  /** `clock` is the moment that is shown: now, or a piece that is seen again. */
  constructor(private clock: () => number) {}

  /** Inside a click. */
  start(): boolean {
    if (this.on) return true;
    try {
      this.ac = new AudioContext();
    } catch {
      return false;
    }
    speakerOf(this.ac).wake();
    void this.ac.resume();
    this.hands = applause(this.ac);
    this.talk = murmur(this.ac);
    this.on = true;
    this.seat();
    this.timer = window.setInterval(this.lay, 300);
    document.addEventListener('visibilitychange', this.lay);
    return true;
  }
  stop() {
    if (!this.on) return;
    this.on = false;
    window.clearInterval(this.timer);
    document.removeEventListener('visibilitychange', this.lay);
    if (this.ac) speakerOf(this.ac).rest();
    void this.ac?.close();
    this.ac = this.desk = this.out = this.crowd = undefined;
    this.clips.clear();
  }
  /** The clock has jumped: what was laid is dropped, and it goes on from the new moment. */
  jump() {
    if (this.on) this.seat();
  }
  private seat() {
    const ac = this.ac!;
    this.out?.disconnect();
    const master = ac.createDynamicsCompressor();
    master.threshold.value = -12;
    master.ratio.value = 3;
    this.out = ac.createGain();
    master.connect(this.out).connect(speakerOf(ac).node);
    this.desk = setDesk(ac, master);
    this.parts.clear();
    this.said.clear();
    const loop = (buffer: AudioBuffer) => {
      const src = ac.createBufferSource();
      const gain = ac.createGain();
      src.buffer = buffer;
      src.loop = true;
      gain.gain.value = 0;
      src.connect(gain).connect(master);
      src.start();
      return gain;
    };
    this.crowd = { hands: loop(this.hands!), gain: loop(this.talk!) };
    this.laid = this.clock();
    this.lay();
  }

  /** The visitor's own two hands. */
  clapOnce() {
    if (!this.desk || !this.ac) return;
    for (let i = 0; i < 5; i++) noise(this.desk, { at: 0, len: 0.05, kind: 'hiss', from: 1500, to: 900, gain: 0.5, rise: 0, side: 0, far: 0.1, q: 0.9 }, this.ac.currentTime + 0.02 + i * 0.24);
  }
  /** What one hears after clapping too early. */
  hush() {
    if (!this.desk || !this.ac) return;
    for (const [at, side] of [[0.5, -0.5], [0.8, 0.6]] as const) noise(this.desk, { at, len: 0.7, kind: 'hiss', from: 5200, to: 6400, gain: 0.14, rise: 0.1, side, far: 0.2, q: 1.2 }, this.ac.currentTime + at);
  }

  private soundsOf(part: Part): Sound[] {
    const there = this.parts.get(part);
    if (there) return there;
    const desk = this.desk!;
    const list: Sound[] = (part.act?.notes ?? []).map((n) => ({ at: part.music + n.at, run: (when) => play(desk, n, when) }));
    const hiss = (at: number, len: number, from: number, to: number, gain: number, side: number): Sound => ({ at, run: (when) => noise(desk, { at, len, kind: 'hiss', from, to, gain, rise: 0.02, side, far: 0.4, q: 0.8 }, when) });
    for (const c of part.act?.cues ?? []) if (c.kind === 'spill') list.push(hiss(part.music + c.at, 1.4, 2600, 700, 0.5, -0.2));
    for (const c of part.act?.cues ?? []) if (c.kind === 'refill') list.push(hiss(part.music + c.at + 0.6, 1.8, 900, 1900, 0.12, -0.2));
    // Paper: a page, the whole sheet in the wind, everything on the floor
    if (part.id === 'mekuri') for (const c of part.act?.cues ?? []) if (c.kind === 'page' && c.at > 0 && c.n! >= 0) list.push(hiss(part.music + c.at, 0.24, 2400, 4200, 0.16, 0));
    for (const c of part.act?.cues ?? []) if (c.kind === 'turn' || c.kind === 'drop') list.push(hiss(part.music + c.at, 1.6, 700, 2400, 0.16, 0), ...[0.5, 0.9, 1.2, 1.7].map((d) => hiss(part.music + c.at + d, 0.2, 2600, 1500, 0.12, 0.1)));
    // Coughs, as asked for
    if (part.id === 'phone') [0.7, 0.95, 1.5, 2, 2.2].forEach((d, i) => list.push(hiss(part.lines[1].at + part.lines[1].len + d - 0.4, 0.16, 900 - i * 60, 420, 0.4, i % 2 ? 0.5 : -0.4)));
    list.sort((a, b) => a.at - b.at);
    this.parts.set(part, list);
    return list;
  }

  private lay = () => {
    const { ac, desk, crowd } = this;
    if (!ac || !desk || !crowd) return;
    speakerOf(ac).wake();
    const now = this.clock();
    if (ac.state !== 'running') {
      this.laid = now + 0.1;
      void ac.resume();
      return;
    }
    const to = now + (document.hidden ? DARK : AHEAD);
    const from = Math.max(this.laid, now);
    const toAudio = ac.currentTime - now;
    const last = lastStart(now);
    const ended = last && now < last.at + concertOf(last).len + LEAVING ? concertOf(last) : undefined;
    const next = concertOf(nextStart(now));
    for (const c of [ended, next]) if (c) this.concert(c, from, to, now, toAudio);
    this.people(ended ?? next, now);
    this.laid = Math.max(this.laid, to);
  };

  private concert(c: Concert, from: number, to: number, now: number, toAudio: number) {
    if (c.at > to + 20) return;
    const desk = this.desk!;
    const buzz = c.at - 5;
    if (buzz >= from && buzz < to) this.buzzer(buzz + toAudio);
    // The band finds its A, everybody a little beside it.
    for (let i = 0; i < 9; i++) {
      const at = c.at - 46 + i * 3.6;
      if (at >= from && at < to) play(desk, { at, len: 3, key: [69, 69, 57, 69.1, 76, 62, 68.9, 69, 81][i], gain: 0.16, inst: (['clarinet', 'strings', 'bass', 'flute', 'strings', 'strings', 'clarinet', 'guitar', 'flute'] as const)[i] }, at + toAudio);
    }
    for (const p of c.parts) {
      const start = c.at + p.at;
      if (start > to + 14 || start + p.len < now) continue;
      for (const s of this.soundsOf(p)) if (start + s.at >= from && start + s.at < to) s.run(start + s.at + toAudio);
      for (const l of p.lines) {
        const at = start + l.at;
        const key = lineKey(l.voice, l.text);
        const id = `${start}${key}`;
        if (at > to + 12 || at + l.len < now + 0.3 || this.said.has(id) || recordedLength(l.voice, l.text) === undefined) continue;
        const clip = this.clips.get(key);
        if (!clip) this.fetchClip(key);
        if (!(clip instanceof AudioBuffer) || at > to) continue;
        const when = Math.max(at, now + 0.05);
        const src = desk.ac.createBufferSource();
        src.buffer = clip;
        src.connect(desk.talk);
        src.start(when + toAudio, when - at);
        this.said.add(id);
      }
    }
  }
  private fetchClip(key: string) {
    const ac = this.ac!;
    this.clips.set(key, 'coming');
    fetch(`${import.meta.env.BASE_URL}radio/voice/${key}.mp3`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((data) => ac.decodeAudioData(data))
      .then((clip) => this.clips.set(key, clip))
      .catch(() => this.clips.set(key, 'missing'));
  }
  private buzzer(when: number) {
    const { ac, music } = this.desk!;
    const env = ac.createGain();
    const lid = ac.createBiquadFilter();
    lid.type = 'lowpass';
    lid.frequency.value = 900;
    lid.connect(env).connect(music);
    env.gain.setValueAtTime(0, when);
    env.gain.linearRampToValueAtTime(0.13, when + 0.05);
    env.gain.setValueAtTime(0.13, when + 2.4);
    env.gain.linearRampToValueAtTime(0, when + 2.6);
    for (const f of [148, 149.6, 296]) {
      const o = ac.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = f;
      o.connect(lid);
      o.start(when);
      o.stop(when + 2.7);
    }
  }
  /** How loud the hands and the voices are just now. */
  private people(c: Concert, now: number) {
    const t = now - c.at;
    const p = c.parts.findLast((x) => t >= x.at);
    const late = p?.act ? t - p.at - p.clap : -1;
    const hands = late > 0 && late < CLAP ? Math.min(1, late * 2.4) * Math.min(1, (CLAP - late) / 2.2) : 0;
    const before = t < 0 ? Math.min(1, Math.max(0, (t + DOORS) / 200)) * Math.min(1, Math.max(0, -t / 5)) : 0;
    const after = t > c.len ? Math.max(0, 1 - (t - c.len) / LEAVING) * Math.min(1, (t - c.len) / 3) : 0;
    const { currentTime } = this.ac!;
    this.crowd!.hands.gain.setTargetAtTime(hands * 0.5, currentTime, 0.18);
    this.crowd!.gain.gain.setTargetAtTime(Math.max(before, after) * 0.34, currentTime, 0.5);
  }
}
