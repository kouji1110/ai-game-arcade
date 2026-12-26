/** 「集合写真の並び方」のシャッター: 押した人が列まで歩き、タイマーが0になって、何枚か撮れる。 */
import { blinks, timer, walkOf, type Shot } from '../lib/shugo-shashin';
import type { Scene } from './shashin-draw';

export interface Taken {
  scene: Scene;
  /** 目をつぶった人 */
  closed: number[];
}
interface Job {
  shot: Shot;
  scene: Scene;
  shots: number;
  /** 動きを減らす設定: 歩くところを見せない */
  quick: boolean;
  signal: AbortSignal;
  show(scene: Scene): void;
  clock(left: number | null): void;
  flash(one: Taken, n: number): void;
}
/** 本当の秒の、何倍で見せるか。 */
const FAST = 2;
const BETWEEN = 520;

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((done) => {
    const id = window.setTimeout(done, ms);
    signal.addEventListener('abort', () => (clearTimeout(id), done()), { once: true });
  });

/** とちゅうでやめたら null。 */
export async function shoot(job: Job): Promise<Taken[] | null> {
  const { shot, scene, signal } = job;
  const plan = timer(shot);
  const me = scene.actors.find((a) => a.id === shot.presser);
  const total = plan.enough ?? (me ? 10 : 3);
  const walk = plan.cm / 90;
  const at = (sec: number): Scene => {
    const p = me && sec < walk ? walkOf(shot, sec / walk) : null;
    if (!me || !p) return scene;
    const up = { ...me, ...p, y: standing(me), pose: 'stand' as const, back: true, bob: Math.abs(Math.sin(sec * 5)) * 4 };
    return { ...scene, actors: scene.actors.map((a) => (a.id === me.id ? up : a)) };
  };
  if (!job.quick) {
    await new Promise<void>((done) => {
      const start = performance.now();
      let last = -1;
      const step = (now: number) => {
        const sec = Math.max(0, ((now - start) / 1000) * FAST);
        if (signal.aborted || sec >= total) return done();
        const left = Math.ceil(total - sec);
        if (left !== last) job.clock((last = left));
        job.show(at(sec));
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }
  if (signal.aborted) return null;
  job.clock(null);
  const closed = blinks(scene.actors.map((a) => a.id), job.shots, Math.random);
  const out: Taken[] = [];
  for (const [n, ids] of closed.entries()) {
    const base = at(job.quick ? total : total + (n * BETWEEN) / 1000);
    const one: Taken = { closed: ids, scene: { ...base, actors: base.actors.map((a) => (ids.includes(a.id) ? { ...a, blink: true } : a)) } };
    out.push(one);
    job.show(one.scene);
    job.flash(one, n);
    await wait(job.quick ? 0 : BETWEEN, signal);
    if (signal.aborted) return null;
  }
  return out;
}

/** すわる人も、歩くあいだは立っている。いまの顔の高さから、背をもどす。 */
function standing(a: Scene['actors'][number]): number {
  if (a.pose === 'stand') return a.y;
  const cm = (a.y + a.r - (a.pose === 'chair' ? 42 : 8)) / 0.52;
  return cm - a.r;
}
