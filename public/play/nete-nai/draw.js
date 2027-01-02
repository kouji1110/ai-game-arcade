/* 助手席から見た、運転席のハギ。車は左へ走る。窓の外は、左から右へ流れる */
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const css = (c, a = 1) => `rgba(${c.join(',')},${a})`;
const SKY = [[13, 16, 44], [30, 38, 92], [122, 96, 140], [248, 168, 112]];

function windowView(g, w, h, road, dawn, drift) {
  const top = mix(SKY[0], SKY[1], dawn), low = mix(SKY[1], SKY[dawn > 0.5 ? 3 : 2], dawn);
  const s = g.createLinearGradient(0, 0, 0, h * 0.62);
  s.addColorStop(0, css(top));
  s.addColorStop(1, css(low));
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
  const ground = h * 0.6;
  for (let i = 0; i < 26; i++) {
    g.fillStyle = `rgba(255,255,255,${(1 - dawn) * (0.25 + (i % 3) * 0.2)})`;
    g.fillRect((i * 97) % w, (i * 53) % (ground * 0.6), 2, 2);
  }
  // 遠い山
  g.fillStyle = css(mix([9, 11, 32], [44, 44, 92], dawn));
  g.beginPath();
  g.moveTo(0, ground);
  for (let x = 0; x <= w + 20; x += 20) g.lineTo(x, ground - 46 - 24 * Math.sin((x - road * 6) / 90) - 13 * Math.sin((x - road * 6) / 37));
  g.lineTo(w, ground);
  g.fill();
  // 家の明かり
  for (let i = 0; i < 9; i++) {
    const x = (((i * 173 + road * 14) % (w + 200)) + w + 200) % (w + 200) - 100;
    g.fillStyle = 'rgba(255,214,140,.8)';
    g.fillRect(x, ground - 12 - ((i * 7) % 14), 3, 3);
  }
  // 追いこしていくトラック。ときどき、左へぬけていく
  const pass = road % 31;
  if (pass > 20 && pass < 26) {
    const x = w + 60 - ((pass - 20) / 6) * (w + 520);
    g.fillStyle = css(mix([44, 52, 104], [96, 108, 168], dawn));
    g.fillRect(x + 84, ground - 128, 330, 130);
    g.fillStyle = css(mix([70, 58, 92], [150, 92, 96], dawn));
    g.beginPath();
    g.roundRect(x, ground - 92, 88, 94, [18, 4, 0, 0]);
    g.fill();
    g.fillStyle = 'rgba(255,224,150,.85)';
    g.fillRect(x + 12, ground - 78, 42, 30);
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? '#ff5a4a' : '#ffc04a';
      g.fillRect(x + 92 + i * 42, ground - 126, 10, 6);
    }
  }
  // ガードレールと道。寝たままだと、だんだん寄ってくる
  g.fillStyle = css(mix([24, 26, 50], [70, 70, 108], dawn));
  g.fillRect(0, ground, w, h - ground);
  g.fillStyle = css(mix([150, 156, 184], [214, 206, 214], dawn));
  const near = 1 + drift * drift * 5, railY = ground + 12 - drift * drift * 96;
  g.fillRect(0, railY, w, 12 * near);
  const post = 130 * (1 + drift);
  for (let i = -1; i < w / post + 1; i++) g.fillRect(i * post + ((road * 420 * (1 + drift)) % post), railY, 7 * near, h);
  // 街灯。1本ごとに、車の中を光が通る
  const gap = 620, lampX = ((road * 420) % gap + gap) % gap;
  for (let x = lampX - gap; x < w + gap; x += gap) {
    g.fillStyle = css(mix([70, 74, 104], [90, 86, 118], dawn));
    g.fillRect(x, 0, 9, ground + 14);
    g.fillStyle = `rgba(255,170,70,${0.9 - dawn * 0.6})`;
    g.beginPath();
    g.ellipse(x + 4, ground * 0.16, 46, 13, 0, 0, 7);
    g.fill();
  }
  return lampX;
}

/** eye: 0 開いている … 1 閉じている。nod: 頭の落ちぐあい。mouth: 0…1 */
function hagi(g, { eye, nod, mouth, mood, t }) {
  const SKIN = '#e9ac85', SHADE = '#cd8764', HAIR = '#221c2c', HOOD = '#d9573f', DARK = '#a93e2d';
  const shape = (d, f) => { g.fillStyle = f; g.fill(new Path2D(d)); };
  const line = (d, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(d)); };
  // 座席
  shape('M128 20V-250q0-26 24-26h50q26 0 26 26V20Z', '#1b1e3a');
  shape('M112-330q0-34 30-34h42q28 0 28 34v40q0 24-28 24h-42q-30 0-30-24Z', '#242848');
  // 体
  shape('M10 30C4-60 18-128 62-142q46-14 78 10c30 24 38 90 38 172Z', HOOD);
  shape('M70-150q34-26 74 4 14 22-4 30-44-22-78-8Z', DARK);
  // 頭
  g.save();
  g.translate(74, -146);
  g.rotate(-nod * 0.42);
  g.translate(-74, 146);
  shape('M52-196h58l6 62q-32 24-62 0Z', SHADE);
  shape('M-26-330C-34-312-34-300-32-288L-58-254q-4 8 10 10l2 10-7 7 7 8-5 9c2 22 16 30 40 28 30-2 66-20 78-50l20-80Z', SKIN);
  shape('M-36-312C-36-366 10-388 56-384c56 4 88 48 80 102-6 44-22 66-32 86l-34-8c4-26 8-44-2-58-10 4-20-2-20-18 0-12-6-26-18-34-20 10-44 14-66 2Z', HAIR);
  shape('M10-380q20-24 44-12-10 4-12 10 26-20 46-2-14 0-18 8Z', HAIR);
  shape('M44-276q24-14 30 8 2 22-18 26-12 0-12-14Z', SKIN);
  line('M54-268q12-4 12 8', SHADE, 3);
  // まゆ
  const lift = mood === 'shock' ? -12 : eye * 5;
  line(`M-30 ${-304 + lift}q16-10 30 0`, HAIR, 6);
  // 目
  if (eye > 0.88) line('M-28-280q12 9 24 1', HAIR, 4.5);
  else {
    g.save();
    g.beginPath();
    g.ellipse(-16, -284, 13, 13 * (mood === 'shock' ? 1.25 : 1), 0, 0, 7);
    g.clip();
    g.fillStyle = '#fff';
    g.fillRect(-32, -302, 34, 38);
    g.fillStyle = '#14121c';
    g.beginPath();
    g.arc(-21, -283, 7, 0, 7);
    g.fill();
    g.fillStyle = SKIN;
    g.fillRect(-32, -302, 34, 38 * eye);
    g.restore();
    line(`M-29 ${-297 + 27 * eye}q13-4 26 1`, HAIR, 4);
  }
  if (eye > 0.35) line('M-26-262q10 6 20 2', SHADE, 3);
  // 口
  if (mood === 'sulk') line('M-44-224q12-7 20 2', '#7c3027', 4);
  else shape(`M-48-226q16-3 24 2-6 ${4 + 15 * mouth}-20 ${3 + 9 * mouth}Z`, '#7c3027');
  // よだれ
  if (eye > 0.95 && nod > 0.55) shape(`M-36-214q7 ${10 + 5 * Math.sin(t * 2)} 0 16-7-6 0-16Z`, '#bfe3ff');
  g.restore();
  // ハンドルと腕
  g.save();
  g.translate(-118, -72);
  g.rotate(0.16 + Math.sin(t * 1.3) * 0.02 + nod * 0.1);
  g.strokeStyle = '#0b0d20';
  g.lineWidth = 15;
  g.beginPath();
  g.ellipse(0, 0, 32, 96, 0, 0, 7);
  g.stroke();
  g.restore();
  line('M62-86Q20-20-60-52L-104-98', HOOD, 44);
  line('M28-42Q0-28-48-50', DARK, 5);
  shape('M-132-110q-4-22 18-24 26-2 30 20 0 20-24 22-20 0-24-18Z', SKIN);
  line('M-126-118h20M-127-108h20', SHADE, 3);
}

/** st: road（走った長さ）, dawn 0…1, eye, nod, mouth, mood, shake, base（人の足もとの高さ） */
export function scene(g, w, h, t, st) {
  g.save();
  if (st.shake) g.translate(Math.sin(t * 90) * 7 * st.shake, Math.cos(t * 77) * 5 * st.shake);
  if (st.drift) {
    g.translate(w / 2, h / 2);
    g.rotate(-0.045 * st.drift);
    g.scale(1 + 0.05 * st.drift, 1 + 0.05 * st.drift);
    g.translate(-w / 2, -h / 2);
  }
  const lampX = windowView(g, w, h, st.road, st.dawn, st.drift ?? 0);
  // 窓のふち
  g.fillStyle = '#0e1026';
  g.fillRect(-20, -20, w + 40, 34);
  g.beginPath();
  g.moveTo(-20, -20);
  g.lineTo(w * 0.1, -20);
  g.lineTo(-20, h * 0.5);
  g.fill();
  g.fillRect(-20, st.base - 92, w + 40, h);
  const k = Math.min(w / 400, (st.base - 20) / 420);
  g.translate(w / 2 + 14 * k, st.base);
  g.scale(k, k);
  hagi(g, { ...st, t });
  g.restore();
  // 街灯の光が、顔の上を通る
  const x = lampX * 1.5 - 120;
  const s = g.createLinearGradient(x - 130, 0, x + 130, 0);
  s.addColorStop(0, 'rgba(255,150,60,0)');
  s.addColorStop(0.5, `rgba(255,160,70,${0.34 * (1 - st.dawn)})`);
  s.addColorStop(1, 'rgba(255,150,60,0)');
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
  g.fillStyle = `rgba(8,10,40,${0.2 * (1 - st.dawn)})`;
  g.fillRect(0, 0, w, h);
}

/** 着いた所。sun: 太陽の高さ 0（まだ）…1（のぼりきった） */
export function shore(g, w, h, t, { sun, park }) {
  const s = g.createLinearGradient(0, 0, 0, h * 0.6);
  s.addColorStop(0, css(mix([52, 66, 138], [112, 184, 226], sun)));
  s.addColorStop(1, css(mix([255, 170, 110], [255, 226, 170], sun)));
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
  const sea = h * 0.56;
  g.fillStyle = '#fff3c4';
  g.beginPath();
  g.arc(w * 0.36, sea + 4 - sun * h * 0.34, h * 0.075, 0, 7);
  g.fill();
  g.fillStyle = css(mix([40, 62, 120], [44, 128, 168], sun));
  g.fillRect(0, sea, w, h);
  g.fillStyle = 'rgba(255,236,180,.75)';
  for (let i = 0; i < 9; i++) g.fillRect(w * 0.36 - (34 - i * 2) - 10 * Math.sin(t * 1.4 + i), sea + 7 + i * 9, 68 - i * 4, 3);
  g.fillStyle = park ? '#4a4d66' : '#d9b98c';
  g.fillRect(0, h * 0.8, w, h);
  // 2人と、水そうの会長
  const k = h / 420;
  g.save();
  g.translate(w * 0.6, h * 0.88);
  g.scale(k, k);
  const fill = (d, c) => { g.fillStyle = c; g.fill(new Path2D(d)); };
  // 朝日の反対がわへ、長いかげ
  fill('M-66 2h42l70 46h-62ZM2 2h44l78 46H62ZM70 4h60l58 30h-50Z', 'rgba(70,48,70,.28)');
  const person = (x, c, dark, hair, tuft) => {
    g.save();
    g.translate(x, 0);
    fill('M-36 4C-40-40-32-66 0-68 32-66 40-40 36 4Z', c);
    fill('M-20-64q20 20 40 0 6 16-20 20-26-4-20-20Z', dark);
    fill('M-9-78H9v16q-9 8-18 0Z', '#cd8764');
    fill('M-25-92q-7-2-6 6 2 8 8 6ZM25-92q7-2 6 6-2 8-8 6Z', '#e9ac85');
    fill('M-26-92C-30-124-14-132 0-132S30-124 26-92C24-76 12-72 0-72S-24-76-26-92Z', hair);
    fill(tuft, hair);
    g.restore();
  };
  person(-46, '#3b5ba8', '#2b4584', '#5a3b28', 'M-28-96q-6 30 6 34l10-14ZM28-96q6 30-6 34l-10-14Z');
  person(24, '#d9573f', '#a93e2d', '#221c2c', 'M-12-128q8-18 24-8-8 2-10 8 14-10 22 2-12-4-16 4Z');
  // 会長
  const walk = Math.sin(t) * 9;
  fill('M70-34h56v38H70Z', 'rgba(214,240,252,.9)');
  fill('M70-4h56v8H70Z', '#c9a877');
  g.strokeStyle = '#d23b27';
  g.lineWidth = 3;
  g.lineCap = 'round';
  g.stroke(new Path2D(`M${88 + walk}-8l-5 6M${94 + walk}-6l-2 6M${103 + walk}-6l2 6M${109 + walk}-8l5 6M${87 + walk}-14l-6-8M${110 + walk}-14l6-8`));
  fill(`M${86 + walk}-12q12-13 25 0-3 9-12 9t-13-9Z`, '#e0452f');
  fill(`M${95 + walk}-22h2v6h-2ZM${101 + walk}-22h2v6h-2Z`, '#14121c');
  g.restore();
}
