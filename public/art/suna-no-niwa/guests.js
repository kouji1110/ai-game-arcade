/**
 * 引いた砂の上を通っていく、庭のお客。上から見た絵で、右（+x）が顔の向き。
 * だれも、わざとではない。足あとは砂の絵そのものに押すので、熊手でならすまで残る。
 */
const TAU = Math.PI * 2;
export const KINDS = ['cat', 'post', 'mole', 'robot', 'turtle', 'golf'];
/** 3人通ったら、お寺の人が来る。ただし、だれかが筋を引いているあいだは来ない（秒） */
const QUIET = 25;

export function makeGuests({ W, H, GARDEN, SAND, L, SH, sand, first, smoothFill, islands, leaves, rnd, along }) {
  const lr = (a, b) => a + rnd() * (b - a);
  const list = [...KINDS];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  // 1人めは、いつも猫。動く熊手と遊ぶのは猫だけなので、早く会えるように
  list.splice(list.indexOf('cat'), 1);
  list.unshift('cat');
  const COAT = Math.floor(rnd() * 4);
  let g = null; // いま庭にいる人
  let wait = 3;
  let turn = 0;
  let since = 0; // お寺の人のあとに通った数
  let quiet = QUIET;
  const puffs = []; // とんだ砂つぶ

  const inside = (x, y, m = 0) => x > GARDEN.l + m && x < GARDEN.r - m && y > GARDEN.t + m && y < GARDEN.b - m;
  const turnTo = (a, b, k) => {
    let d = (b - a) % TAU;
    if (d > Math.PI) d -= TAU;
    if (d < -Math.PI) d += TAU;
    return a + d * Math.min(1, k);
  };
  function onSand(draw) {
    sand.save();
    sand.beginPath();
    sand.rect(GARDEN.l, GARDEN.t, GARDEN.r - GARDEN.l, GARDEN.b - GARDEN.t);
    sand.clip();
    draw();
    sand.restore();
  }
  const dark = (a) => `rgba(${SAND[0] - 96},${SAND[1] - 98},${SAND[2] - 98},${a})`;
  const light = (a) => `rgba(255,255,248,${a})`;
  /** 砂のへこみ1つ */
  function dent(x, y, rx, ry, rot, k = 1) {
    onSand(() => {
      for (const [ox, oy, c] of [[-L.x * 2, -L.y * 2, light(0.6 * k)], [L.x * 0.8, L.y * 0.8, dark(0.55 * k)], [0, 0, dark(0.35 * k)]]) {
        sand.fillStyle = c;
        sand.beginPath();
        sand.ellipse(x + ox, y + oy, rx, ry, rot, 0, TAU);
        sand.fill();
      }
    });
  }
  /** 砂の盛り上がり1つ */
  function mound(x, y, r) {
    onSand(() => {
      sand.fillStyle = dark(0.4);
      sand.beginPath();
      sand.arc(x + SH.x * r * 0.2, y + SH.y * r * 0.2, r, 0, TAU);
      sand.fill();
      smoothFill(() => sand.arc(x, y, r * 0.96, 0, TAU));
      sand.fillStyle = light(0.45);
      sand.beginPath();
      sand.arc(x + L.x * r * 0.32, y + L.y * r * 0.32, r * 0.5, 0, TAU);
      sand.fill();
      for (let i = 0; i < 16; i++) {
        const a = lr(0, TAU), d = r * lr(0.5, 1.25);
        sand.fillStyle = i % 2 ? dark(0.35) : light(0.6);
        sand.beginPath();
        sand.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, lr(1.5, 4), 0, TAU);
        sand.fill();
      }
    });
  }
  const at = (o, f, s) => [o.x + Math.cos(o.a) * f - Math.sin(o.a) * s, o.y + Math.sin(o.a) * f + Math.cos(o.a) * s];
  function puff(x, y, a, n = 3) {
    for (let i = 0; i < n; i++) puffs.push({ x, y, vx: Math.cos(a + lr(-0.5, 0.5)) * lr(60, 170), vy: Math.sin(a + lr(-0.5, 0.5)) * lr(60, 170), t: lr(0.25, 0.5) });
  }

  /** (tx, ty) へ向かって歩く。石のまわりは回りこむ。着いたら true */
  function walk(o, tx, ty, v, dt, body, back = false) {
    // 石と石のあいだで行ったり来たりしたら、いちど別の所へ寄り道する
    const goal = `${Math.round(tx)},${Math.round(ty)}`;
    if (o.goal !== goal) Object.assign(o, { goal, best: Infinity, lost: 0, via: null });
    const far = Math.hypot(tx - o.x, ty - o.y);
    if (far < Math.max(8, v * dt)) return true;
    if (far < o.best - 15) Object.assign(o, { best: far, lost: 0 });
    else if ((o.lost += dt * v) > 520) Object.assign(o, { via: clearSpot(70), viaLeft: 700, lost: 0 });
    if (o.via && ((o.viaLeft -= dt * v) < 0 || Math.hypot(o.via[0] - o.x, o.via[1] - o.y) < 20)) o.via = null;
    const dx = (o.via?.[0] ?? tx) - o.x, dy = (o.via?.[1] ?? ty) - o.y, d = Math.hypot(dx, dy) || 1;
    let vx = dx / d, vy = dy / d;
    for (const is of islands) {
      const ix = o.x - is.x, iy = o.y - is.y, r = Math.hypot(ix, iy) || 1;
      const edge = is.r + body;
      // 行き先のほうに石があって、近いとき: 石のふちにそって、近いほうから回る
      if (r < edge + 34 && vx * ix + vy * iy < 0) {
        const nx = ix / r, ny = iy / r;
        const side = vx * -ny + vy * nx >= 0 ? 1 : -1;
        const k = r < edge ? 0.7 : 0.05;
        vx = -ny * side + nx * k;
        vy = nx * side + ny * k;
        const l = Math.hypot(vx, vy);
        vx /= l;
        vy /= l;
      }
    }
    const step = v * dt;
    o.x += vx * step;
    o.y += vy * step;
    o.a = turnTo(o.a, Math.atan2(vy, vx) + (back ? Math.PI : 0), dt * 7);
    o.run += step;
    return false;
  }
  /** 庭の外の、入口と出口 */
  function crossing(o, out = 110) {
    const left = rnd() < 0.5;
    const free = (y) => Math.min(...islands.map((is) => Math.abs(is.y - y) - is.r));
    let y = lr(GARDEN.t + 110, GARDEN.b - 110);
    for (let i = 0; i < 12 && free(y) < 40; i++) y = lr(GARDEN.t + 110, GARDEN.b - 110);
    o.x = left ? -out : W + out;
    o.y = y;
    o.a = left ? 0 : Math.PI;
    o.home = [o.x, o.y];
    o.exit = [left ? W + out : -out, lr(GARDEN.t + 110, GARDEN.b - 110)];
  }
  function clearSpot(m) {
    for (let i = 0; i < 60; i++) {
      const x = lr(W * 0.25, W * 0.75), y = lr(GARDEN.t + m, GARDEN.b - m);
      if (islands.every((is) => Math.hypot(is.x - x, is.y - y) > is.r + m)) return [x, y];
    }
    return [W / 2, GARDEN.b - m];
  }
  /** 歩いた長さごとに、左右かわりばんこに足あと */
  function feet(o, stride, put) {
    while (o.run - o.foot > stride) {
      o.foot += stride;
      o.side = -o.side;
      if (inside(o.x, o.y, 4)) put(o.side);
    }
  }

  const born = {
    /** ねこ: 砂を見つけた。用をたす。動く熊手には、がまんできない */
    cat(o) {
      crossing(o);
      o.do = 'go';
      o.spot = clearSpot(90);
      o.play = 0;
    },
    /** 荷物の人: 走ってきて、まん中で気づく */
    post(o) {
      crossing(o, 150);
      o.do = 'run';
      o.stop = clearSpot(100);
      o.trail = [];
    },
    /** もぐら: 下から来る。どこの庭か知らない */
    mole(o) {
      crossing(o, 0);
      o.do = 'dig';
      o.x = o.x < W / 2 ? GARDEN.l - 10 : GARDEN.r + 10;
      o.up = 0;
      o.hills = 0;
      o.next = lr(150, 210);
      o.way = o.a;
    },
    /** 掃除の機械: 砂の庭を、よごれた床だと思っている */
    robot(o) {
      crossing(o);
      o.do = 'in';
      o.left = 17;
    },
    /** カメ: 急いでいる */
    turtle(o) {
      crossing(o);
      o.do = 'go';
      o.hide = 0;
      o.shut = 0;
    },
    /** ゴルフの人: 砂の庭を、いつもの砂地だと思っている。あとかたづけは、とてもていねい */
    golf(o) {
      crossing(o, 90);
      o.do = 'fly';
      o.spot = clearSpot(115);
      o.from = [o.x < 0 ? -60 : W + 60, lr(0, H)];
      o.aim = Math.atan2(o.exit[1] - o.spot[1], o.exit[0] - o.spot[0]);
      // 球の横に、球のほうを向いて立つ
      o.stand = [o.spot[0] - Math.cos(o.aim + Math.PI / 2) * 62, o.spot[1] - Math.sin(o.aim + Math.PI / 2) * 62];
      o.shots = 0;
      o.club = -0.25;
      o.ball = null;
    },
    /** お寺の人: うしろ向きに歩いて引くので、足あとが残らない */
    monk(o) {
      o.rows = along === 'v' ? Math.ceil((GARDEN.r - GARDEN.l) / 135) : Math.ceil((GARDEN.b - GARDEN.t) / 135);
      o.row = 0;
      o.s = -0.1; // その列をどこまで引いたか（0〜1）
      o.do = 'rake';
      o.bow = 0;
      o.x = -200;
      o.y = -200;
    },
  };

  const live = {
    cat(o, dt, hand) {
      const paw = (s) => {
        const [x, y] = at(o, lr(-4, 4), s * 9);
        dent(x, y, 6.5, 5.5, o.a, 0.9);
        for (const t of [-0.6, 0, 0.6]) dent(x + Math.cos(o.a + t) * 9, y + Math.sin(o.a + t) * 9, 2.4, 2.4, 0, 0.8);
      };
      const near = hand && hand.moving && Math.hypot(hand.x - o.x, hand.y - o.y) < 380;
      if (near && o.do !== 'poo' && o.do !== 'dig' && o.do !== 'cover' && o.play < 14) {
        o.do = 'chase';
        o.calm = 1.2;
      }
      if (o.do === 'chase') {
        o.play += dt;
        o.calm -= dt;
        const d = hand ? Math.hypot(hand.x - o.x, hand.y - o.y) : 0;
        if (hand && d > 62) walk(o, hand.x, hand.y, d > 200 ? 330 : 250, dt, 34);
        else if (hand) {
          o.a = turnTo(o.a, Math.atan2(hand.y - o.y, hand.x - o.x), dt * 9);
          o.swat = (o.swat ?? 0) + dt * 9;
          if (rnd() < dt * 7) {
            const [x, y] = at(o, 62, lr(-16, 16));
            for (const s of [-5, 0, 5]) scratch(x, y, o.a, s, 24);
            puff(x, y, o.a, 2);
          }
        }
        feet(o, 24, paw);
        if (o.calm < 0 || o.play >= 14) o.do = o.done ? 'out' : 'go';
      } else if (o.do === 'go') {
        if (walk(o, ...o.spot, 125, dt, 34)) {
          o.do = 'dig';
          o.t = 0;
        }
        feet(o, 26, paw);
      } else if (o.do === 'dig') {
        o.swat = o.t * 13;
        if (rnd() < dt * 14) {
          const [x, y] = at(o, 56, lr(-12, 12));
          dent(x, y, 13, 9, o.a, 0.5);
          puff(x, y, o.a + Math.PI, 3);
        }
        if (o.t > 2.2) {
          o.do = 'poo';
          o.t = 0;
          o.hole = at(o, 56, 0);
        }
      } else if (o.do === 'poo') {
        // 向きをかえて、すわる。目があう
        o.a = o.t < 0.8 ? o.a + dt * 3.6 : o.a;
        if (o.t > 3.4) {
          o.do = 'cover';
          o.t = 0;
        }
      } else if (o.do === 'cover') {
        o.a = turnTo(o.a, Math.atan2(o.hole[1] - o.y, o.hole[0] - o.x), dt * 6);
        o.swat = o.t * 10;
        if (o.t > 0.5 && rnd() < dt * 9) {
          const a = lr(0, TAU), x = o.hole[0] + Math.cos(a) * 44, y = o.hole[1] + Math.sin(a) * 44;
          for (const s of [-5, 0, 5]) scratch(x, y, a + Math.PI, s, 30);
          puff(x, y, a + Math.PI, 2);
        }
        if (o.t > 2.4) {
          mound(...o.hole, 22);
          o.do = 'out';
          o.done = true;
        }
      } else {
        // すっきりして、全力で走る
        if (walk(o, ...o.exit, o.done ? 470 : 200, dt, 34)) return true;
        feet(o, 40, paw);
      }
      return false;
    },
    post(o, dt) {
      const shoe = (s) => {
        const [x, y] = at(o, 6, s * 17);
        dent(x, y, 17, 7.5, o.a, 1);
      };
      if (o.do === 'run') {
        if (walk(o, ...o.stop, 330, dt, 60)) {
          o.do = 'oh';
          o.t = 0;
        }
        o.trail.push([o.x, o.y, o.a]);
        feet(o, 66, shoe);
      } else if (o.do === 'oh') {
        if (o.t > 2.4) {
          o.do = 'back';
          o.t = 0;
        }
      } else {
        // 自分の足あとを、うしろ向きに1つずつふんでもどる
        let left = dt * (Math.sin(o.t * 7) > -0.3 ? 190 : 30);
        while (left > 0 && o.trail.length) {
          const p = o.trail.pop();
          const d = Math.hypot(p[0] - o.x, p[1] - o.y);
          [o.x, o.y, o.a] = p;
          o.run -= d;
          left -= d;
        }
        if (!o.trail.length) return true;
      }
      return false;
    },
    mole(o, dt) {
      if (o.do === 'dig') {
        o.way += lr(-1, 1) * dt * 2.4;
        const goal = Math.atan2(o.exit[1] - o.y, o.exit[0] - o.x);
        walk(o, o.x + Math.cos(turnTo(o.way, goal, 0.5)) * 90, o.y + Math.sin(turnTo(o.way, goal, 0.5)) * 90, 105, dt, 26);
        o.way = turnTo(o.way, goal, dt);
        while (o.run - o.foot > 9) {
          o.foot += 9;
          const [x, y] = [o.x + lr(-2, 2), o.y + lr(-2, 2)];
          onSand(() => {
            sand.fillStyle = dark(0.3);
            sand.beginPath();
            sand.arc(x + SH.x * 5, y + SH.y * 5, 15, 0, TAU);
            sand.fill();
            smoothFill(() => sand.arc(x, y, 14, 0, TAU));
            sand.fillStyle = light(0.3);
            sand.beginPath();
            sand.arc(x + L.x * 5, y + L.y * 5, 7, 0, TAU);
            sand.fill();
            if (rnd() < 0.45) {
              sand.strokeStyle = dark(0.6);
              sand.lineWidth = 1.6;
              sand.beginPath();
              sand.moveTo(x, y);
              sand.lineTo(x + lr(-13, 13), y + lr(-13, 13));
              sand.stroke();
            }
          });
        }
        if (o.run > o.next && inside(o.x, o.y, 60)) {
          o.do = 'up';
          o.t = 0;
          mound(o.x, o.y, 40);
          puff(o.x, o.y, 0, 5);
          puff(o.x, o.y, Math.PI, 5);
        }
        if (!inside(o.x, o.y, -12)) return true;
      } else {
        o.up = Math.min(1, o.t * 5, Math.max(0, (4.4 - o.t) * 5));
        o.look = Math.sin(o.t * 2.6) * 0.9;
        if (o.t > 4.4) {
          o.do = 'dig';
          o.hills += 1;
          o.next = o.run + lr(260, 420);
        }
      }
      return false;
    },
    robot(o, dt, hand) {
      const from = [o.x, o.y];
      ride(o, dt);
      if (o.do === 'in') {
        walk(o, o.home[0] < W / 2 ? GARDEN.l + 100 : GARDEN.r - 100, o.y, 150, dt, 56);
        if (inside(o.x, o.y, 80) || o.t > 4) o.do = 'clean';
      } else if (o.do === 'clean') {
        o.left -= dt;
        const nx = o.x + Math.cos(o.a) * 190 * dt, ny = o.y + Math.sin(o.a) * 190 * dt;
        const bump =
          !inside(nx, ny, 50) ||
          islands.some((is) => Math.hypot(is.x - nx, is.y - ny) < is.r + 50) ||
          (hand && Math.hypot(hand.x - nx, hand.y - ny) < 70 && Math.cos(Math.atan2(hand.y - o.y, hand.x - o.x) - o.a) > 0);
        if (bump) {
          o.do = 'spin';
          o.to = o.a + (rnd() < 0.5 ? 1 : -1) * lr(1.7, 2.7);
        } else [o.x, o.y] = [nx, ny];
        if (o.left < 0) o.do = 'home';
      } else if (o.do === 'spin') {
        const d = o.to - o.a;
        o.a += Math.sign(d) * Math.min(Math.abs(d), dt * 3.4);
        o.left -= dt;
        if (Math.abs(d) < 0.02) o.do = 'clean';
      } else if (walk(o, ...o.home, 210, dt, 56)) return true;
      // 通ったところは、つるつる。車輪のあとが2本
      if (Math.hypot(o.x - from[0], o.y - from[1]) > 0.1 && inside(o.x, o.y, -60)) {
        onSand(() => {
          smoothFill(() => {
            sand.arc(o.x, o.y, 45, 0, TAU);
            sand.arc(from[0], from[1], 45, 0, TAU);
          });
          sand.strokeStyle = dark(0.22);
          sand.lineWidth = 3;
          for (const s of [-30, 30]) {
            const [x, y] = at(o, -34, s);
            sand.beginPath();
            sand.moveTo(x, y);
            sand.lineTo(x - Math.cos(o.a) * 9, y - Math.sin(o.a) * 9);
            sand.stroke();
          }
        });
        for (let i = leaves.length - 1; i >= 0; i--) if (leaves[i].fall < 0.1 && Math.hypot(leaves[i].x - o.x, leaves[i].y - o.y) < 46) leaves.splice(i, 1);
      }
      return false;
    },
    turtle(o, dt, hand) {
      if (hand && Math.hypot(hand.x - o.x, hand.y - o.y) < 90) o.shut = 2.6;
      o.shut -= dt;
      o.hide += ((o.shut > 0 ? 1 : 0) - o.hide) * Math.min(1, dt * 9);
      if (o.shut > 0) {
        // こうらに入っているあいだは、熊手で押される
        if (hand && hand.moving) {
          const dx = o.x - hand.x, dy = o.y - hand.y, d = Math.hypot(dx, dy) || 1;
          if (d < 74) {
            const nx = hand.x + (dx / d) * 74, ny = hand.y + (dy / d) * 74;
            if (inside(nx, ny, 50) && islands.every((is) => Math.hypot(is.x - nx, is.y - ny) > is.r + 40)) {
              onSand(() => smoothFill(() => sand.arc(o.x, o.y, 36, 0, TAU)));
              [o.x, o.y] = [nx, ny];
              o.a += dt * 1.5;
            }
          }
        }
        return false;
      }
      const from = at(o, -50, 0);
      if (walk(o, ...o.exit, 62, dt, 48)) return true;
      const to = at(o, -50, 0);
      onSand(() => {
        sand.strokeStyle = dark(0.55);
        sand.lineWidth = 4;
        sand.lineCap = 'round';
        sand.beginPath();
        sand.moveTo(...from);
        sand.lineTo(...to);
        sand.stroke();
      });
      feet(o, 17, (s) => {
        dent(...at(o, 20, s * 40), 9, 5, o.a + s * 0.7, 0.8);
        dent(...at(o, -26, s * 36), 7, 5, o.a - s * 0.7, 0.8);
      });
      return false;
    },
    golf(o, dt) {
      const spike = (s) => {
        const [x, y] = at(o, 4, s * 15);
        dent(x, y, 14, 7, o.a, 0.9);
      };
      const [bx, by] = o.spot;
      const next = (what) => {
        o.do = what;
        o.t = 0;
      };
      if (o.do === 'fly') {
        const k = Math.min(1, o.t / 1.5);
        o.ball = [o.from[0] + (bx - o.from[0]) * k, o.from[1] + (by - o.from[1]) * k, 260 * 4 * k * (1 - k)];
        if (k === 1) {
          dent(bx, by, 15, 13, 0, 1);
          for (let a = 0; a < TAU; a += 0.8) puff(bx, by, a, 1);
          next('come');
        }
      } else if (o.do === 'come') {
        if (o.t < 1) return false;
        if (walk(o, ...o.stand, 135, dt, 40)) next('look');
        else if (o.t > 24) next('quit'); // 石と石のあいだに落ちて、どうしても行けない
        feet(o, 46, spike);
      } else if (o.do === 'quit') {
        // 球はあきらめて、来たほうへ帰る
        if (walk(o, ...o.home, 150, dt, 40)) return true;
        feet(o, 46, spike);
      } else if (o.do === 'look') {
        // 球を見て、行き先を見て、また球を見る
        o.a = turnTo(o.a, o.aim + Math.PI / 2, dt * 6);
        o.look = o.t < 0.8 ? 0 : o.t < 1.9 ? -1.25 : 0;
        o.club = -0.25 + Math.sin(o.t * 9) * 0.09;
        if (o.t > 2.8) next('swing');
      } else if (o.do === 'swing') {
        const was = o.club;
        o.look = 0;
        o.club = o.t < 0.9 ? -0.25 - (o.t / 0.9) * 2.1 : Math.min(2.1, -2.35 + (o.t - 0.9) * 19);
        if (was < 0 && o.club >= 0 && o.t > 0.9) {
          o.shots += 1;
          for (let i = 0; i < 16; i++) puff(bx + lr(-8, 8), by + lr(-8, 8), o.aim + lr(-0.5, 0.5), 2);
          for (let i = -3; i <= 3; i++) scratch(bx, by, o.aim + i * 0.17, i * 3, lr(34, 62));
          dent(bx, by, 26, 15, o.aim, 1);
          next(o.shots === 1 ? 'up' : 'away');
        }
      } else if (o.do === 'up') {
        // 1打めは、まっすぐ上がって、まっすぐ落ちてくる
        o.club = 2.1;
        o.look = 0;
        const k = Math.min(1, o.t / 1.7);
        o.ball = [bx, by, 330 * 4 * k * (1 - k)];
        if (k === 1) {
          if (!o.fell) for (let a = 0; a < TAU; a += 1) puff(bx, by, a, 1);
          o.fell = true;
          if (o.t > 2.7) next('look');
        }
      } else if (o.do === 'away') {
        o.club = 2.1;
        const k = o.t / 1.6;
        o.ball = k < 1 ? [bx + Math.cos(o.aim) * W * k, by + Math.sin(o.aim) * W * k, 300 * 4 * k * (1 - k * 0.7)] : null;
        o.look = -1.25;
        if (o.t > 2.2) next('tidy');
      } else if (o.do === 'tidy') {
        // 自分のしたことを、ぜんぶ平らにしてから帰る。筋もいっしょに消える
        o.look = 0;
        o.pull = Math.min(1, o.t * 2);
        const here = o.t < 3.2;
        if (here) {
          o.a = turnTo(o.a, Math.atan2(by - o.y, bx - o.x) + Math.sin(o.t * 5) * 0.55, dt * 8);
          onSand(() => smoothFill(() => sand.arc(...at(o, 66 + Math.sin(o.t * 9) * 16, 0), 34, 0, TAU)));
          return false;
        }
        walk(o, ...o.home, 120, dt, 40, true);
        onSand(() => smoothFill(() => sand.arc(...at(o, 74, 0), 37, 0, TAU)));
        if (!inside(o.x, o.y, -34)) next('bow');
      } else {
        o.bow = Math.sin(Math.min(1, o.t / 1.6) * Math.PI);
        if (o.t > 2) {
          o.x += (o.home[0] < 0 ? -1 : 1) * 160 * dt;
          return o.t > 3;
        }
      }
      return false;
    },
    monk(o, dt) {
      const long = along === 'v' ? H : W;
      const back = o.row % 2 === 1;
      if (o.do === 'bow') {
        if (o.t < 1.7) o.bow = Math.sin(Math.min(1, o.t / 1.7) * Math.PI);
        else {
          o.bow = 0;
          if (along === 'v') o.x += 200 * dt;
          else o.y += 200 * dt;
          o.run += 200 * dt;
        }
        return o.t > 3.2;
      }
      const s0 = o.s;
      o.s += (dt * 370) / long;
      o.run += dt * 370;
      const lo = along === 'v' ? GARDEN.l : GARDEN.t;
      const mid = Math.min(lo + 135 * (o.row + 0.5), (along === 'v' ? GARDEN.r : GARDEN.b) - 40);
      const q = back ? 1 - o.s : o.s;
      const p = q * long;
      const dir = back ? -1 : 1;
      if (along === 'v') [o.x, o.y, o.a] = [mid, p + dir * 95, back ? Math.PI / 2 : -Math.PI / 2];
      else [o.x, o.y, o.a] = [p + dir * 95, mid, back ? 0 : Math.PI];
      // 熊手の通ったぶんだけ、はじめの筋にもどす
      const a = (back ? 1 - o.s : s0) * long - 2, w = (o.s - s0) * long + 4;
      onSand(() => {
        sand.beginPath();
        if (along === 'v') sand.rect(lo + 135 * o.row, a, 136, w);
        else sand.rect(a, lo + 135 * o.row, w, 136);
        sand.clip();
        sand.drawImage(first, 0, 0, W, H);
      });
      const band = (v) => v > lo + 135 * o.row - 10 && v < lo + 135 * (o.row + 1) + 10;
      for (let i = leaves.length - 1; i >= 0; i--) {
        const f = leaves[i];
        if (f.fall < 0.1 && band(along === 'v' ? f.x : f.y) && Math.abs((along === 'v' ? f.y : f.x) - p) < 14) leaves.splice(i, 1);
      }
      if (o.s > 1.02) {
        o.s = -0.02;
        o.row += 1;
        if (o.row >= o.rows) {
          o.do = 'bow';
          o.t = 0;
          [o.x, o.y, o.a] = along === 'v' ? [GARDEN.r - 20, H / 2, Math.PI] : [W / 2, GARDEN.b - 20, -Math.PI / 2];
        }
      }
      return false;
    },
  };
  /** さっきの猫が、掃除の機械を見つけてもどってくる。追いかけて、とび乗って、そのまま運ばれていく */
  function ride(o, dt) {
    if (!o.cat) {
      if (o.do !== 'clean' || o.left > 13) return;
      const left = o.x > W / 2;
      o.cat = { x: left ? -80 : W + 80, y: Math.max(GARDEN.t + 90, Math.min(GARDEN.b - 90, o.y)), a: left ? 0 : Math.PI, run: 0, foot: 0, side: 1, swat: 0, do: 'go', t: 0, chase: 0 };
    }
    const k = o.cat;
    k.t += dt;
    if (k.do === 'go') {
      if (k.chase < 14) o.left = Math.max(o.left, 1); // 乗るまでは、帰らない
      k.chase += dt;
      walk(k, o.x, o.y, 380, dt, 34);
      feet(k, 34, (s) => dent(...at(k, 0, s * 9), 6.5, 5.5, k.a, 0.9));
      if (Math.hypot(k.x - o.x, k.y - o.y) < 105) {
        Object.assign(k, { do: 'hop', t: 0, from: [k.x, k.y] });
        puff(k.x, k.y, k.a + Math.PI, 4);
      }
    } else if (k.do === 'hop') {
      const v = Math.min(1, k.t / 0.38);
      [k.x, k.y] = [k.from[0] + (o.x - k.from[0]) * v, k.from[1] + (o.y - k.from[1]) * v];
      k.up = Math.sin(v * Math.PI);
      if (v === 1) {
        // すわる。前は見るけれど、行き先はまかせる。draw.cat の、すわった形
        Object.assign(k, { do: 'poo', t: 1, up: 0, off: turnTo(0, k.a - o.a, 1) });
        o.left = Math.max(o.left, 9);
      }
    } else {
      // 機械が向きをかえると、すこしおくれて前を向く
      k.off = turnTo(k.off, 0, dt * 0.9);
      if (o.do === 'spin') k.off -= Math.sign(o.to - o.a) * dt * 2;
      [k.x, k.y, k.a] = [o.x - Math.cos(o.a) * 4, o.y - Math.sin(o.a) * 4, o.a + k.off];
    }
  }
  function scratch(x, y, a, s, len) {
    onSand(() => {
      const px = x - Math.sin(a) * s, py = y + Math.cos(a) * s;
      for (const [o, c, w] of [[2, light(0.6), 2.4], [0, dark(0.6), 2.6]]) {
        sand.strokeStyle = c;
        sand.lineWidth = w;
        sand.lineCap = 'round';
        sand.beginPath();
        sand.moveTo(px - L.x * o, py - L.y * o);
        sand.lineTo(px + Math.cos(a) * len - L.x * o, py + Math.sin(a) * len - L.y * o);
        sand.stroke();
      }
    });
  }

  function update(dt, hand) {
    quiet = hand ? 0 : quiet + dt;
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i];
      p.t -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.t < 0) puffs.splice(i, 1);
    }
    if (!g) {
      wait -= dt;
      if (wait > 0) return;
      const monk = since >= 3 && quiet >= QUIET;
      const kind = monk ? 'monk' : list[turn++ % list.length];
      since = monk ? 0 : since + 1;
      g = { kind, t: 0, run: 0, foot: 0, side: 1, swat: 0 };
      born[kind](g);
    }
    g.t += dt;
    if (live[g.kind](g, dt, hand) || g.x < -260 || g.x > W + 260 || g.y < -260 || g.y > H + 260) {
      if (g.kind === 'monk' && g.do !== 'bow') return;
      g = null;
      wait = lr(4, 8);
    }
  }

  // ---------- 絵 ----------
  const el = (c, x, y, rx, ry, rot, fill) => {
    c.fillStyle = fill;
    c.beginPath();
    c.ellipse(x, y, rx, ry, rot, 0, TAU);
    c.fill();
  };
  const COATS = [
    { base: '#e9e2d6', spots: ['#c9762f', '#3a322c'] }, // みけ
    { base: '#c98a45', stripe: '#8f5521' }, // 茶とら
    { base: '#33302f' }, // くろ
    { base: '#8d8a86', stripe: '#55524f' }, // さばとら
  ];
  const draw = {
    cat(c, o) {
      const k = COATS[COAT];
      const sit = o.do === 'poo' && o.t > 0.8;
      const go = o.do === 'dig' || o.do === 'cover' || sit ? 0 : Math.sin(o.run / 13);
      const long = sit ? 34 : 50;
      // しっぽ
      c.strokeStyle = k.stripe ?? (k.spots ? k.spots[1] : k.base);
      c.lineWidth = 11;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-long + 6, 0);
      const w = Math.sin(o.t * (sit ? 9 : 3)) * (sit ? 7 : 16);
      c.quadraticCurveTo(-long - 22, w, -long - 44, -w * 1.2);
      c.stroke();
      // 足
      if (!sit) for (const [x, y, s] of [[30, 17, 1], [30, -17, -1], [-28, 17, -1], [-28, -17, 1]]) el(c, x + go * s * 13, y, 11, 6.5, 0, k.base);
      if (o.do === 'dig' || o.do === 'cover' || o.do === 'chase') for (const s of [-1, 1]) el(c, 58 + Math.sin(o.swat * 1.6 + s) * 13, s * 11, 13, 6, 0, k.base);
      const body = () => {
        c.beginPath();
        c.ellipse(0, go * 1.5, long, sit ? 29 : 24, 0, 0, TAU);
      };
      body();
      c.fillStyle = k.base;
      c.fill();
      c.save();
      body();
      c.clip();
      if (k.spots) {
        el(c, -20, -13, 24, 17, 0.4, k.spots[0]);
        el(c, 17, 15, 18, 13, -0.3, k.spots[1]);
        el(c, -38, 13, 13, 11, 0, k.spots[1]);
      }
      if (k.stripe) {
        c.strokeStyle = k.stripe;
        c.lineWidth = 5;
        for (let x = -40; x < 34; x += 14) {
          c.beginPath();
          c.moveTo(x, -28);
          c.quadraticCurveTo(x + 9, 0, x, 28);
          c.stroke();
        }
      }
      c.restore();
      // 頭
      c.save();
      c.translate(long + 7, go * 2);
      for (const s of [-1, 1]) {
        c.fillStyle = k.spots ? k.spots[s > 0 ? 0 : 1] : k.base;
        c.beginPath();
        c.moveTo(-13, s * 7);
        c.lineTo(-7, s * 25);
        c.lineTo(9, s * 14);
        c.fill();
        c.fillStyle = '#d99a8c';
        c.beginPath();
        c.moveTo(-8, s * 11);
        c.lineTo(-5, s * 20);
        c.lineTo(4, s * 13);
        c.fill();
      }
      el(c, 0, 0, 20, 19, 0, k.base);
      if (k.stripe) for (const y of [-7, 0, 7]) el(c, -4, y, 8, 1.8, 0, k.stripe);
      if (k.spots) el(c, -5, -8, 10, 8, 0.3, k.spots[0]);
      el(c, 17, 0, 6, 7, 0, k.spots || k.stripe ? '#f3eee6' : '#4a4644');
      el(c, 22, 0, 2.2, 2.8, 0, '#c4766c');
      c.restore();
    },
    post(c, o) {
      const step = o.do === 'oh' ? 0 : Math.sin(o.run / 21);
      for (const s of [-1, 1]) el(c, step * s * 30 + 4, s * 17, 19, 9, 0, '#2b2f36');
      // 肩と、だいじにかかえた箱
      el(c, 0, 0, 26, 52, step * 0.08, '#3f7a5a');
      el(c, -3, 0, 15, 40, step * 0.08, '#4c8d69');
      const up = o.do === 'oh' ? Math.min(1, o.t * 4) : 0;
      for (const s of [-1, 1]) el(c, 27, s * 38, 22, 10, -s * 0.35, '#3f7a5a');
      c.save();
      c.translate(47 + up * 5, 0);
      c.fillStyle = '#c79a62';
      c.fillRect(-20, -30, 42, 60);
      c.fillStyle = '#b48750';
      c.fillRect(-20, 24, 42, 6);
      c.fillStyle = '#e9d9b4';
      c.fillRect(-20, -5, 42, 10);
      c.fillStyle = '#fffdf6';
      c.fillRect(4, -25, 14, 14);
      c.restore();
      for (const s of [-1, 1]) el(c, 34, s * 32, 8, 7, 0, '#e5b48f');
      // 頭と帽子。気づいたときは、足あとをふりかえる
      const look = o.do === 'oh' ? (o.t < 0.5 ? 0 : o.t < 1.7 ? 2.5 : 0.6) : o.do === 'back' ? 0.5 : 0;
      o.head = (o.head ?? 0) + (look - (o.head ?? 0)) * 0.16;
      c.save();
      c.rotate(o.head);
      el(c, 22, 0, 16, 20, 0, '#25563c');
      el(c, 2, 0, 25, 24, 0, '#326b4c');
      el(c, 0, 0, 5, 5, 0, '#25563c');
      c.restore();
    },
    mole(c, o) {
      if (o.up <= 0) return;
      c.save();
      c.beginPath();
      c.arc(0, 0, 32, 0, TAU);
      c.clip();
      el(c, 0, 0, 27, 25, 0, '#4a3524');
      c.rotate(-o.a + 1.2 + (o.look ?? 0));
      const y = (1 - o.up) * -40;
      c.translate(y, 0);
      for (const s of [-1, 1]) {
        el(c, 9, s * 23, 12, 8, s * 0.5, '#e2a79a');
        for (const t of [-1, 0, 1]) el(c, 20, s * 23 + t * 4, 5, 1.5, 0, '#f7e9dd');
      }
      el(c, -3, 0, 24, 20, 0, '#4b4650');
      el(c, 14, 0, 14, 10, 0, '#57515c');
      el(c, 26, 0, 6, 6, 0, '#e58f86');
      for (const s of [-1, 1]) {
        el(c, 11, s * 9, 6, 5.5, 0, '#23212a');
        el(c, 12.5, s * 9 - 1.5, 1.8, 1.8, 0, '#fff');
      }
      c.restore();
    },
    robot(c, o) {
      for (const s of [-1, 1]) {
        c.strokeStyle = '#444';
        c.lineWidth = 2.4;
        for (let i = 0; i < 3; i++) {
          const a = o.t * 14 * s + (i * TAU) / 3;
          c.beginPath();
          c.moveTo(34, s * 34);
          c.lineTo(34 + Math.cos(a) * 21, s * 34 + Math.sin(a) * 21);
          c.stroke();
        }
      }
      el(c, 0, 0, 50, 50, 0, '#cfd3d6');
      el(c, 0, 0, 45, 45, 0, '#f3f4f3');
      c.strokeStyle = '#9ea5aa';
      c.lineWidth = 7;
      c.beginPath();
      c.arc(0, 0, 47, -1.1, 1.1);
      c.stroke();
      el(c, -4, 0, 17, 17, 0, '#dfe3e4');
      el(c, -4, 0, 8, 8, 0, Math.sin(o.t * 5) > 0 ? '#37b37a' : '#9ad9bd');
    },
    turtle(c, o) {
      const s = 1 - o.hide;
      const w = Math.sin(o.run / 5.4);
      if (s > 0.05) {
        for (const [x, y, k] of [[32, 34, 1], [32, -34, -1], [-30, 31, -1], [-30, -31, 1]]) el(c, x * (0.6 + 0.4 * s) + w * k * 7, y * (0.55 + 0.45 * s), 16, 9, Math.sign(y) * 0.7 * Math.sign(x), '#7d8a4a');
        el(c, 36 + 25 * s, w * 2, 17, 12, 0, '#8d9a55');
        for (const e of [-1, 1]) el(c, 44 + 25 * s, e * 8 + w * 2, 2.6, 2.6, 0, '#22251a');
        c.fillStyle = '#7d8a4a';
        c.beginPath();
        c.moveTo(-40, -6);
        c.lineTo(-40 - 17 * s, 0);
        c.lineTo(-40, 6);
        c.fill();
      }
      el(c, 0, 0, 47, 40, 0, '#4c4a2a');
      el(c, 0, 0, 42, 35, 0, '#6f6836');
      c.strokeStyle = '#3f3d22';
      c.lineWidth = 3;
      for (const x of [-22, 0, 22]) {
        c.fillStyle = '#8b8145';
        c.beginPath();
        for (let i = 0; i < 6; i++) c.lineTo(x + Math.cos((i * TAU) / 6) * 13, Math.sin((i * TAU) / 6) * 13);
        c.closePath();
        c.fill();
        c.stroke();
        for (const e of [-1, 1]) {
          c.beginPath();
          c.moveTo(x + 6.5, e * 11);
          c.lineTo(x + 11, e * (33 - Math.abs(x) * 0.3));
          c.stroke();
        }
      }
    },
    golf(c, o) {
      if (o.do === 'fly') return;
      const step = o.do === 'come' || o.do === 'quit' || (o.do === 'tidy' && o.t > 3.2) ? Math.sin(o.run / 15) : 0;
      for (const s of [-1, 1]) {
        el(c, step * s * 22 + 4, s * 15, 17, 8, 0, '#fdfdfa');
        el(c, step * s * 22 - 1, s * 15, 9, 7, 0, '#c65a3a');
      }
      const f = (o.bow ?? 0) * 24;
      c.save();
      c.rotate(o.do === 'swing' || o.do === 'up' || o.do === 'away' ? o.club * 0.25 : 0);
      el(c, 0, 0, 24, 44, 0, '#e58aa0');
      el(c, -4, 0, 13, 33, 0, '#efa3b5');
      c.restore();
      if (o.do === 'tidy') {
        const r = 40 + Math.sin(o.t * 9) * (o.t < 3.2 ? 14 : 3);
        c.fillStyle = '#8a8f96';
        c.fillRect(20, -3, r + 14, 6);
        c.fillStyle = '#4c5058';
        c.fillRect(r + 30, -32, 9, 64);
        for (let y = -30; y <= 30; y += 10) c.fillRect(r + 38, y - 2, 8, 4);
        for (const s of [-1, 1]) el(c, 26, s * 14, 20, 8, -s * 0.6, '#e5b48f');
      } else if (o.do !== 'bow') {
        // くらぶは、体のまわりを回る
        c.save();
        c.rotate(-o.club);
        for (const s of [-1, 1]) el(c, 24, s * 12, 20, 8, -s * 0.55, '#e5b48f');
        el(c, 38, 0, 8, 8, 0, '#fdfdfa');
        c.fillStyle = '#5a5f68';
        c.fillRect(38, -2, 30, 4);
        c.fillStyle = '#2e3138';
        c.fillRect(62, -12, 9, 17);
        c.restore();
      } else for (const s of [-1, 1]) el(c, 8, s * 40, 9, 16, 0, '#e5b48f');
      c.save();
      c.translate(f, 0);
      o.head = (o.head ?? 0) + ((o.look ?? 0) - (o.head ?? 0)) * 0.14;
      c.rotate(o.head);
      el(c, 1, 0, 18, 18, 0, '#4b3a30');
      el(c, 18, 0, 15, 17, 0, '#ffffff');
      el(c, 3, 0, 19, 19, 0, '#f6f7f4');
      c.strokeStyle = '#2f7d5b';
      c.lineWidth = 4;
      c.beginPath();
      c.arc(3, 0, 16, -1.2, 1.2);
      c.stroke();
      c.restore();
    },
    monk(c, o) {
      const w = Math.sin(o.run / 24);
      for (const s of [-1, 1]) el(c, w * s * 22 - 4, s * 15, 16, 8, 0, '#e9e4d8');
      el(c, -2, 0, 25, 47, 0, '#2f3a4d');
      el(c, -5, 0, 14, 36, 0, '#3b4860');
      if (o.do === 'rake') {
        c.fillStyle = '#9b7a4d';
        c.fillRect(8, -4, 84, 7);
        c.fillStyle = '#7d5f3a';
        c.fillRect(88, -64, 10, 128);
        for (let y = -60; y <= 60; y += 15) c.fillRect(96, y - 2, 9, 4);
        el(c, 28, 20, 19, 9, -0.6, '#2f3a4d');
        el(c, 40, -16, 21, 9, 0.5, '#2f3a4d');
        el(c, 40, 4, 8, 7, 0, '#dcab86');
        el(c, 57, -5, 8, 7, 0, '#dcab86');
      } else for (const s of [-1, 1]) el(c, 20, s * 14, 16, 8, -s * 0.9, '#2f3a4d');
      const f = o.bow * 26;
      el(c, 8 + f, 0, 22, 20, 0, '#dcab86');
      for (const s of [-1, 1]) el(c, 6 + f, s * 20, 6, 4, 0, '#cc9872');
      el(c, 1 + f - f * 0.2, -4, 9, 7, 0, 'rgba(255,240,222,0.75)');
      el(c, 29 + f * 0.8, 0, 4, 4, 0, '#cc9872');
    },
  };
  /** 影は、同じ形を黒くせず、うすい楕円で足もとに落とす */
  const SHADE = { cat: [52, 24, 14], post: [34, 54, 34], robot: [52, 52, 9], turtle: [50, 42, 11], golf: [30, 46, 34], monk: [34, 50, 34] };
  function paint(c) {
    for (const p of puffs) {
      c.fillStyle = `rgb(${SAND[0] - 26},${SAND[1] - 28},${SAND[2] - 34})`;
      c.fillRect(p.x, p.y, 4, 4);
    }
    if (!g) return;
    const sh = g.do === 'fly' ? null : SHADE[g.kind];
    if (sh) {
      c.save();
      c.translate(g.x + SH.x * sh[2], g.y + SH.y * sh[2]);
      c.rotate(g.a);
      el(c, 0, 0, sh[0], sh[1], 0, 'rgba(30,25,22,0.26)');
      c.restore();
    }
    c.save();
    c.translate(g.x, g.y);
    c.rotate(g.a);
    draw[g.kind](c, g);
    c.restore();
    if (g.cat) {
      const k = g.cat, up = k.up ?? 0, on = k.do === 'poo';
      c.save();
      c.translate(k.x + SH.x * (on ? 7 : 14 + up * 40), k.y + SH.y * (on ? 7 : 14 + up * 40));
      c.rotate(k.a);
      el(c, 0, 0, on ? 38 : 52, on ? 29 : 24, 0, 'rgba(30,25,22,0.26)');
      c.restore();
      c.save();
      c.translate(k.x, k.y);
      c.rotate(k.a);
      c.scale(1 + up * 0.22, 1 + up * 0.22);
      draw.cat(c, k);
      c.restore();
    }
    if (g.ball) {
      const [x, y, up] = g.ball;
      el(c, x + SH.x * (4 + up * 0.5), y + SH.y * (4 + up * 0.5), 9, 7, 0, 'rgba(30,25,22,0.35)');
      const r = 9 + up / 26;
      el(c, x, y - up * 0.25, r, r, 0, '#ffffff');
      el(c, x + r * 0.2, y - up * 0.25 + r * 0.24, r * 0.66, r * 0.62, 0, '#e6e9ea');
      el(c, x - r * 0.18, y - up * 0.25 - r * 0.16, r * 0.6, r * 0.58, 0, '#ffffff');
    }
    if (g.kind === 'post' && g.do === 'oh' && g.t > 0.35) {
      const x = Math.min(W - 130, Math.max(130, g.x + 70)), y = Math.max(76, g.y - 108);
      c.fillStyle = '#fffdf6';
      c.beginPath();
      c.moveTo(x - 34, y + 30);
      c.lineTo(g.x + 14, g.y - 34);
      c.lineTo(x - 6, y + 34);
      c.fill();
      el(c, x, y, 66, 42, 0, '#fffdf6');
      c.fillStyle = '#1d1b19';
      c.font = '800 44px "Hiragino Sans", "Noto Sans JP", "Noto Sans CJK JP", sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('あっ', x, y + 2);
    }
  }
  return { update, paint, now: () => g, order: list };
}
