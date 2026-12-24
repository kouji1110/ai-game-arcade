/* さいごの朝。ここで起きることは、どのページにも書かない */
import { MINE, SEATS } from './logic.js';
import { draw, platform } from './train.js';

export function makeFinale(c) {
  const { s, look, sfx, say } = c;
  let part = 'stand'; // stand → sleep → call → out → gone
  let t = 0;
  let joint = 0;
  let wake = 1;
  const f = {
    leg: 1,
    press(i) {
      if (part !== 'stand' || i < 0 || i >= SEATS) return;
      if (s.seats[i]) return void say('そこは、すわっている。');
      s.me.to = i;
      s.me.x = i;
      s.seat = i;
      s.over = true;
      s.seats[i] = { id: 'me', to: MINE, way: 'stay' };
      part = 'sleep';
      t = 0;
      sfx.sit();
      say('あと7駅、ねむれる。');
      c.alone();
    },
    tick(dt) {
      look.clock += dt;
      t += dt;
      const ride = part === 'stand' || part === 'sleep';
      const near = part === 'sleep' ? Math.max(0, Math.min(1, (9.4 - t) / 1.4)) : 1;
      look.speed = part === 'stand' ? Math.min(1, look.speed + dt * 0.5) : part === 'sleep' ? Math.min(1, look.speed + dt * 0.5, near) : 0;
      look.far += look.speed * dt * 260;
      look.sway = Math.sin(look.clock * 2.1) * 0.16 * look.speed;
      if (ride) look.home = look.home === null || look.home < -1.1 ? null : look.home - look.speed * dt * 0.9;
      joint += look.speed * dt;
      if (joint > 1.05) { joint = 0; sfx.joint(); }
      if (part === 'sleep') {
        look.dark = Math.min(0.8, Math.max(0, t - 1.2) * 0.5);
        const leg = Math.min(MINE, 1 + Math.floor(Math.max(0, t - 1.6) / 1.15));
        if (leg !== f.leg) {
          f.leg = leg;
          look.leg = leg;
          c.route();
          say('');
        }
        if (t > 9.6) {
          part = 'call';
          t = 0;
          look.home = 0;
          look.stop = MINE;
          look.door = 1;
          sfx.door();
          s.seats[2].call = s.seat > 2 ? 1 : -1;
        }
      }
      if (part === 'call') {
        look.dark = Math.max(0, 0.8 - Math.max(0, t - 1.4) * 1.1);
        if (wake === 1 && t > 0.9) {
          wake = 2;
          c.ask('「あの。ここですよね、降りるの」', '降りる', () => {
            part = 'out';
            t = 0;
            look.dark = 0;
            sfx.door();
            say('');
          });
        }
      }
      if (part === 'out' && t > 1.8 && wake === 2) {
        wake = 3;
        say('どうして、知っているんだろう。');
      }
      if (part === 'out' && t > 7.2 && wake === 3) {
        wake = 4;
        c.ask('あの人の降りる駅は、まだ知らない。', 'おわり', () => c.done());
      }
    },
    paint() {
      if (part === 'out') platform(c.g, s, look, Math.max(0, Math.min(1, (t - 3) / 3.4)));
      else draw(c.g, s, look);
    },
  };
  say('土曜日。きょうは、すいている。どこでもすわれる。');
  return f;
}
