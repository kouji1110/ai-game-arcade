/*
 * 知らない町のバス停: the lines, their stops and their timetables. No picture in here.
 * The number of a stop, its name and its times were given out in 2026: people keep numbers,
 * so nothing here may ask for one random number more or less than it does.
 */
(() => {
  'use strict';
  function mulberry32(a) {
    return () => {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  /**
   * Shuffles by binary insertion with a coin. It used to be `sort(() => r() - 0.5)`, and every browser tosses
   * a different number of coins for that: one number was another stop on another phone. These are the steps
   * Chrome took at the end of 2026, written out, so that it is the same stop everywhere.
   */
  function mixUp(list, r) {
    const out = [];
    for (const v of list) { let a = 0, b = out.length; while (a < b) { const m = (a + b) >> 1; if (r() < 0.5) b = m; else a = m + 1; } out.splice(a, 0, v); }
    return out;
  }
  const pick = (r, list) => list[Math.floor(r() * list.length)];
  const between = (r, a, b) => a + Math.floor(r() * (b - a + 1));
  // ---- places ----
  const HEAD = ['桐', '柳', '梅', '杉', '萩', '栗', '榎', '葛', '藤', '鷺', '鶴', '亀', '若', '古', '新', '上', '下', '中', '大', '小', '北', '南', '東', '西', '三ツ', '五', '八', '石', '水', '芦', '鳩', '竹', '松', '白', '赤', '黒', '月', '日', '舟', '馬'];
  const TAIL = ['ヶ谷', '原', '川', '沢', '田', '野', '台', '塚', '木', '坂', '町', '島', '浦', '瀬', '岡', '窪', '橋', '久保', '倉', '尾', '平', '畑', '森', '井'];
  const placeName = (r) => {
    let n = pick(r, HEAD) + pick(r, TAIL);
    if (n.length < 2) n += '田';
    return n;
  };

  // ---- the network: every line, in order, so that seeds walk along lines ----
  const KINDS = {
    city: { gap: [2, 3], name: '循環' },
    suburb: { gap: [2, 4], name: '' },
    mountain: { gap: [3, 7], name: '' },
  };
  const LINE_COLORS = ['#1f5e46', '#263f73', '#8a2f25', '#a8741a', '#1d6670', '#5a3d6b', '#3d4a2a'];
  const lines = [];
  {
    const r = mulberry32(20261213);
    let total = 0, city = null, cityLeft = 0;
    while (total < 9999) {
      if (cityLeft <= 0) {
        const town = placeName(r);
        city = {
          town,
          operator: pick(r, [`${town}市営バス`, `${town}町営バス`, `${town}交通`, `${town}乗合自動車`]),
          color: pick(r, LINE_COLORS),
          station: town + pick(r, ['駅', '駅', '駅前', '中央駅']),
          numbers: mixUp([1, 2, 3, 5, 7, 8, 11, 12, 15, 21, 23, 31, 40, 52], r),
        };
        cityLeft = between(r, 3, 7);
      }
      cityLeft--;
      const kind = r() < 0.3 ? 'city' : r() < 0.62 ? 'suburb' : 'mountain';
      const count = kind === 'mountain' ? between(r, 14, 30) : kind === 'city' ? between(r, 12, 22) : between(r, 15, 26);
      lines.push({ start: total + 1, count, kind, city, no: city.numbers.pop() ?? between(r, 60, 99), seed: Math.floor(r() * 1e9) });
      total += count;
    }
  }
  const SUFFIX_CITY = ['前', '一丁目', '二丁目', '三丁目', '四丁目', '本町', '市場前', '郵便局前', '公民館前', '市民病院前', '図書館前', '商店街', '小学校前', '中学校前', '高校前', '団地入口', '団地中央', '橋', '神社前', '寺前', '公園前', '市役所前', '消防署前', '銭湯前'];
  const SUFFIX_FAR = ['入口', '口', '橋', '坂上', '坂下', '分校前', '集会所前', '診療所前', '農協前', '温泉', '峠', '上', '下', '中村', '辻', '火の見下', '製材所前', '発電所前', 'ダム入口', '大橋', '旧道'];

  const cache = new Map();

  /** Everything about the line a number stands on. */
  function lineOf(number) {
    const index = lines.findIndex((l) => number >= l.start && number < l.start + l.count);
    if (cache.has(index)) return cache.get(index);
    const LINE = lines[index];
    // ---- the stops of this line ----
    const lr = mulberry32(LINE.seed);
    const stops = [];
    {
      const used = new Set([LINE.city.station]);
      stops.push(LINE.city.station);
      for (let i = 1; i < LINE.count - 1; i++) {
        let name = '';
        for (let tries = 0; tries < 20 && (!name || used.has(name)); tries++) {
          const far = LINE.kind === 'mountain' ? i / LINE.count > 0.25 : LINE.kind === 'suburb' && i / LINE.count > 0.6;
          const near = lr() < 0.45 ? LINE.city.town : placeName(lr);
          name = near + pick(lr, far ? SUFFIX_FAR : SUFFIX_CITY);
          if (lr() < 0.08) name = placeName(lr) + pick(lr, ['一丁目', '三丁目', '入口']);
        }
        used.add(name);
        stops.push(name);
      }
      const end = LINE.kind === 'city'
        ? LINE.city.station
        : placeName(lr) + pick(lr, LINE.kind === 'mountain' ? ['車庫', '終点', '奥', '温泉', '分校跡'] : ['営業所', '車庫', '団地', 'ニュータウン', '工業団地']);
      stops.push(end);
    }
    // Minutes from the first stop to each stop.
    const offsets = [0];
    for (let i = 1; i < LINE.count; i++) offsets.push(offsets[i - 1] + between(lr, ...KINDS[LINE.kind].gap));

    // ---- the line's story: decided once per line, so every stop agrees ----
    const ending = lr() < 0.16; // the line ends next spring
    const revised = between(lr, 1996, 2025);
    const shortTurn = 2 + Math.floor((LINE.count - 3) * (0.45 + lr() * 0.3)); // ◯ trips stop here
    const schoolStop = stops.findIndex((s) => /学校|分校|高校/.test(s));
    const winterCut = LINE.kind === 'mountain' && lr() < 0.5 ? Math.max(2, Math.floor(LINE.count * 0.6)) : -1;

    // Departures from the first stop, in minutes after midnight, with marks.
    function departures(day) {
      const r = mulberry32(LINE.seed + day.length * 101 + day.charCodeAt(0));
      const out = [];
      const add = (t, mark = '') => { if (t >= 300 && t < 24 * 60) out.push({ t, mark }); };
      if (LINE.kind === 'mountain') {
        const n = day === 'weekday' ? between(r, 4, 7) : day === 'sat' ? between(r, 2, 4) : between(r, 0, 3);
        let t = between(r, 375, 420);
        for (let i = 0; i < n; i++) {
          add(t, r() < 0.2 ? 'short' : '');
          t += Math.floor((1150 - 380) / Math.max(1, n - 1)) + between(r, -25, 25);
        }
        if (day === 'weekday' && schoolStop > 0) add(between(r, 410, 440) + between(r, 0, 1) * 480, 'school');
      } else {
        const busy = LINE.kind === 'city' ? 1 : 0.55;
        let t = between(r, 330, 380);
        const last = between(r, LINE.kind === 'city' ? 1330 : 1270, LINE.kind === 'city' ? 1395 : 1335);
        while (t <= last) {
          const h = t / 60;
          const rush = day === 'weekday' && ((h >= 7 && h < 9) || (h >= 17 && h < 19));
          let gap = rush ? 7 : h < 7 || h >= 20 ? 28 : 15;
          if (day === 'sat') gap *= 1.35;
          if (day === 'holiday') gap *= 1.7;
          gap = Math.round(gap / busy + between(r, -3, 4));
          add(t, r() < (LINE.kind === 'suburb' ? 0.22 : 0.12) ? 'short' : day === 'weekday' && schoolStop > 0 && rush && r() < 0.2 ? 'school' : '');
          t += Math.max(6, gap);
        }
      }
      out.sort((a, b) => a.t - b.t);
      return out;
    }
    const line = { ...LINE, stops, offsets, ending, revised, shortTurn, schoolStop, winterCut, departures, terminus: stops[LINE.count - 1] };
    cache.set(index, line);
    return line;
  }

  /** One stop: its line, its place on it, and the buses that call there ('weekday' | 'sat' | 'holiday'). */
  function stopOf(number) {
    const line = lineOf(number);
    const at = number - line.start;
    const last = at === line.count - 1;
    const here = (day) => (last ? [] : line.departures(day)
      .map((d, trip) => ({ ...d, trip }))
      .filter((d) => !(d.mark === 'short' && at >= line.shortTurn))
      .map((d) => ({ t: d.t + line.offsets[at], mark: d.mark, trip: d.trip }))
      .filter((d) => d.t < 24 * 60 + 30));
    // At the last stop nobody gets on, but the buses still come in.
    const arrivals = (day) => (last ? line.departures(day)
      .map((d, trip) => ({ ...d, trip }))
      .filter((d) => d.mark !== 'short')
      .map((d) => ({ t: d.t + line.offsets[at], mark: d.mark, trip: d.trip })) : here(day));
    return { number, line, at, last, first: at === 0, name: line.stops[at], here, arrivals, notes: notesOf(number, line, at, last) };
  }

  /** The papers people have taped to the plate. */
  function notesOf(SEED, line, AT, LAST) {
    const { ending, winterCut, stops } = line;
    const LINE = line;
    const nr = mulberry32(SEED * 131 + 7);
    const notes = [];
    if (ending) {
      notes.push({ title: 'お知らせ', lines: [`${LINE.no}系統は、来年3月31日の`, '運行をもって廃止になります。', '長いあいだのご利用、', 'ありがとうございました。'] });
      if (nr() < 0.45) {
        notes.push({ handwritten: true, color: pick(nr, ['#fff7c2', '#e9f2ff', '#fde6e6']), ink: pick(nr, ['#1c3c8a', '#26231e', '#7a1d12']),
          lines: pick(nr, [['毎朝のってました。', 'ありがとう'], ['42年間 おつかれさまでした'], [`運転手の${pick(nr, ['山本', '大石', '小池', '堀'])}さんへ`, 'いつも手をふってくれて', 'ありがとう'], ['さみしくなります。'], ['孫の送りむかえに', '使っていました。']]) });
      }
    }
    if (!ending || nr() < 0.3) {
      const roll = nr();
      if (roll < 0.12) notes.push({ title: '落とし物', lines: [`${pick(nr, ['赤い手袋（片方）', '子どもの青い長ぐつ（右）', '折りたたみ傘（紺）', '定期入れ', '毛糸の帽子', '老眼鏡'])}を`, 'あずかっています。', `${LINE.city.town}営業所まで`] });
      else if (roll < 0.22) notes.push({ title: 'お願い', lines: ['バス停のまわりに', '自転車を止めないでください。'] });
      else if (roll < 0.3 && !LAST) notes.push({ title: 'ご案内', lines: ['道路工事のため、', 'この停留所は 30m 先に', `移っています（${between(nr, 2, 11)}月末まで）。`] });
      else if (roll < 0.37) notes.push({ handwritten: true, color: '#fff7c2', ink: '#26231e', lines: ['ねこを探しています', `${pick(nr, ['茶トラ', '黒', 'サバトラ', '三毛'])}・しっぽが短い`, '名前は「' + pick(nr, ['ちくわ', 'こむぎ', 'おもち', 'ぽんず', 'だいず']) + '」'] });
      else if (roll < 0.43) notes.push({ handwritten: true, color: '#e9f2ff', ink: '#1c3c8a', lines: ['ベンチを置きました。', `${pick(nr, ['自治会', '近所の者', '商店会'])}`] });
      else if (roll < 0.47 && winterCut > 0) notes.push({ title: '冬の運行', lines: ['雪の日は、', `${stops[winterCut - 1]} から先へは`, '行かないことがあります。'] });
    }
    return notes.slice(0, 3);
  }

  /** The cat somebody is looking for at one stop sits at another stop of the same line. */
  function catAt(number) {
    const { line, at } = stopOf(number);
    for (let i = 0; i < line.count; i++) {
      const lost = notesOf(line.start + i, line, i, i === line.count - 1).find((n) => n.lines[0] === 'ねこを探しています');
      if (!lost) continue;
      const far = 3 + (line.seed % Math.max(1, line.count - 6));
      if ((i + far) % line.count === at) return lost.lines[1].split('・')[0];
    }
    return null;
  }

  globalThis.TEIRYUJO = { mulberry32, pick, between, KINDS, lines, lineOf, stopOf, catAt };
})();
