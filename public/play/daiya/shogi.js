// ダイヤ: 着いたあとの紙に出る、運転手の2人と将棋盤。盤は、駅長が買ってきた5日目から。
(function (root) {
  'use strict';
  /** 何日目に、どの駒がどこへ。[もとの筋, 段, 行き先の筋, 段]。言葉だけの日は null */
  const STEPS = [
    [7, 7, 7, 6], [3, 3, 3, 4], [2, 7, 2, 6], [8, 3, 8, 4], [2, 6, 2, 5], [8, 4, 8, 5], [6, 9, 7, 8], [4, 1, 3, 2], [2, 5, 2, 4], [2, 3, 2, 4],
    [2, 8, 2, 4], [8, 5, 8, 6], [8, 7, 8, 6], [8, 2, 8, 6], [2, 4, 3, 4], null, null, [2, 2, 3, 3], [3, 4, 3, 6], [8, 6, 8, 4],
  ];
  /** 駅長の盤が出る日（0から数える） */
  const BOUGHT = 4;
  /** ねこが盤に乗っている日 */
  const CAT = [12, 13];

  function first() {
    const b = {};
    const back = '香桂銀金玉金銀桂香';
    for (let i = 1; i <= 9; i++) {
      b[i + '1'] = { k: back[i - 1], me: false };
      b[i + '9'] = { k: back[i - 1], me: true };
      b[i + '3'] = { k: '歩', me: false };
      b[i + '7'] = { k: '歩', me: true };
    }
    b['82'] = { k: '飛', me: false };
    b['22'] = { k: '角', me: false };
    b['28'] = { k: '飛', me: true };
    b['88'] = { k: '角', me: true };
    return b;
  }
  /** その日の手まで指した盤。hand は、とった駒 */
  function after(day) {
    const b = first();
    const hand = { red: [], blue: [] };
    let last = null;
    for (let d = 0; d <= day; d++) {
      const m = STEPS[d];
      if (!m) continue;
      const [from, to] = ['' + m[0] + m[1], '' + m[2] + m[3]];
      const it = b[from];
      if (!it || it.me !== (d % 2 === 0) || (b[to] && b[to].me === it.me)) throw new Error('daiya: ' + d);
      if (b[to]) hand[it.me ? 'red' : 'blue'].push(b[to].k);
      delete b[from];
      b[to] = it;
      last = m;
    }
    return { b, hand, last };
  }

  // ---------- 盤 ----------
  const C = 20;
  const px = (s) => (9 - s) * C + C / 2;
  const py = (d) => (d - 1) * C + C / 2;
  const piece = (it, x, y, more) => '<g transform="translate(' + x + ' ' + y + ')' + (it.me ? '' : ' rotate(180)') + '"' + (more || '') + '><path d="M0-9 6-6.5 8 8.5H-8L-6-6.5Z" fill="#fff" stroke="#122a80" stroke-width="1.2"/><text y="5.8" text-anchor="middle">' + it.k + '</text></g>';
  function board(day) {
    const { b, hand, last } = after(day);
    const now = STEPS[day];
    let o = '<rect x="-4" y="-4" width="188" height="188" fill="#ffd95a"/>';
    if (last) o += '<rect x="' + (px(last[2]) - 10) + '" y="' + (py(last[3]) - 10) + '" width="20" height="20" fill="#ffe500"/><rect x="' + (px(last[2]) - 9) + '" y="' + (py(last[3]) - 9) + '" width="18" height="18" fill="none" stroke="#122a80" stroke-width="2"/>';
    for (let i = 0; i <= 9; i++) o += '<path d="M' + i * C + ' 0V180M0 ' + i * C + 'H180" stroke="#122a80" stroke-width="' + (i % 9 ? 0.8 : 2) + '"/>';
    let top = '';
    for (const at of Object.keys(b)) {
      const [s, d] = [+at[0], +at[1]];
      const moved = now && now[2] === s && now[3] === d;
      const one = piece(b[at], px(s), py(d));
      if (moved) top = '<g class="slide" style="--fx:' + (px(now[0]) - px(s)) + 'px;--fy:' + (py(now[1]) - py(d)) + 'px">' + one + '</g>';
      else o += one;
    }
    o += top;
    if (CAT.indexOf(day) >= 0) o += CATART;
    const got = (list) => (list.length ? list[0] + (list.length > 1 ? '×' + list.length : '') : '');
    return { svg: '<svg class="ban" viewBox="-5 -5 190 190" role="img" aria-label="' + (CAT.indexOf(day) >= 0 ? '将棋盤の上で、ねこが寝ている' : '駅長の将棋盤') + '">' + o + '</svg>', red: got(hand.red), blue: got(hand.blue) };
  }
  const CATART = '<g class="neko"><path d="M22 128Q10 66 62 52 112 34 146 66 180 100 152 138 122 166 74 158 34 154 22 128Z" fill="#122a80"/><path d="M150 134Q182 118 172 84" fill="none" stroke="#122a80" stroke-width="15" stroke-linecap="round"/><path d="M20 118L8 74 34 86Q50 78 66 84L90 68 88 114Q84 146 52 146 24 144 20 118Z" fill="#122a80" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M32 112q7 7 14 0M60 110q7 7 14 0M50 122l4 4 4-4M54 126v5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M104 62q10 12 6 28M124 62q10 14 6 32" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g>';

  // ---------- 運転手 ----------
  /*
   * ポスターの字と同じ、まっすぐな太い線と紙の白だけの横顔。赤は右をむき、青は左をむく。
   * 赤は四角くて短気、口ひげ。青は細長くて、めがね。
   * mood: suma すまし顔・gyo おどろく・niya しめしめ・nayamu なやむ・wara わらう・ame あめをなめる
   */
  const FACES = [
    ['suma', 'gyo'], ['gyo', 'suma'], ['niya', 'suma'], ['suma', 'niya'], ['niya', 'suma'], ['suma', 'niya'], ['nayamu', 'suma'], ['suma', 'niya'], ['gyo', 'wara'], ['suma', 'niya'],
    ['niya', 'suma'], ['suma', 'niya'], ['niya', 'nayamu'], ['suma', 'niya'], ['wara', 'gyo'], ['gyo', 'nayamu'], ['ame', 'nayamu'], ['nayamu', 'niya'], ['niya', 'suma'], ['wara', 'wara'],
  ];
  const N = '#122a80';
  function eye(mood, x, y) {
    if (mood === 'gyo') return '<circle cx="' + x + '" cy="' + y + '" r="8" fill="#fff" stroke="' + N + '" stroke-width="3.5"/><circle cx="' + (x + 2) + '" cy="' + y + '" r="2.6" fill="' + N + '"/>';
    if (mood === 'wara' || mood === 'niya') return '<path d="M' + (x - 7) + ' ' + (y + 3) + 'L' + x + ' ' + (y - 4) + ' ' + (x + 7) + ' ' + (y + 3) + '" fill="none" stroke="' + N + '" stroke-width="4"/>';
    if (mood === 'nayamu') return '<path d="M' + (x - 7) + ' ' + y + 'H' + (x + 7) + '" stroke="' + N + '" stroke-width="4"/>';
    return '<rect x="' + (x - 2.5) + '" y="' + (y - 5) + '" width="5.500" height="10" fill="' + N + '"/>';
  }
  function mouth(mood, x, y) {
    if (mood === 'gyo') return '<rect x="' + (x - 7) + '" y="' + (y - 3) + '" width="9" height="12" fill="' + N + '"/>';
    if (mood === 'wara') return '<path d="M' + (x - 16) + ' ' + (y - 3) + 'H' + (x + 1) + 'L' + (x - 4) + ' ' + (y + 10) + 'H' + (x - 11) + 'Z" fill="' + N + '"/>';
    if (mood === 'niya') return '<path d="M' + (x - 17) + ' ' + (y - 4) + 'L' + (x - 11) + ' ' + (y + 3) + 'H' + (x + 1) + '" fill="none" stroke="' + N + '" stroke-width="4"/>';
    if (mood === 'nayamu') return '<path d="M' + (x - 14) + ' ' + (y + 5) + 'L' + (x - 9) + ' ' + y + ' ' + (x - 4) + ' ' + (y + 5) + ' ' + (x + 1) + ' ' + y + '" fill="none" stroke="' + N + '" stroke-width="3.500"/>';
    return '<path d="M' + (x - 10) + ' ' + (y + 2) + 'H' + (x + 1) + '" stroke="' + N + '" stroke-width="4"/>';
  }
  const HEADS = [
    // 赤: 四角いあご、大きな鼻、口ひげ
    (m) => '<path d="M8 120V102L28 90H74L92 104V120Z" fill="#e8321c"/><path d="M52 90L66 106 74 90Z" fill="#fff"/><path d="M22 40H78V52L96 66 78 70V94H34L22 80Z" fill="#fff" stroke="' + N + '" stroke-width="4" stroke-linejoin="round"/><path d="M22 40H40V66H30V80L22 76Z" fill="' + N + '"/>' + eye(m, 64, 57) + (m === 'gyo' ? '<path d="M56 41H76" stroke="' + N + '" stroke-width="4"/>' : '<path d="M54 ' + (m === 'nayamu' ? 44 : 49) + 'L74 ' + (m === 'nayamu' ? 50 : 46) + '" stroke="' + N + '" stroke-width="5"/>') + mouth(m, 76, 82) + '<path d="M58 78L64 71H82L78 78Z" fill="' + N + '"/><path d="M16 42V22L26 12H76L84 26V32H98V42Z" fill="#e8321c" stroke="' + N + '" stroke-width="4" stroke-linejoin="round"/><path d="M16 33H84" stroke="#fff" stroke-width="4"/><rect x="66" y="17" width="10" height="10" fill="#ffe500"/>' + (m === 'ame' ? '<circle cx="50" cy="80" r="8" fill="#ffe500" stroke="' + N + '" stroke-width="3"/>' : ''),
    // 青: 長い顔、とがった鼻、めがね（右むきにかいて、うらがえす）
    (m) => '<path d="M20 120V108L36 100H68L82 110V120Z" fill="#2f7dff"/><path d="M48 100L58 112 66 100Z" fill="#fff"/><path d="M30 34H70V54L90 72 70 74V92L62 104H46L30 84Z" fill="#fff" stroke="' + N + '" stroke-width="4" stroke-linejoin="round"/><path d="M30 34H42V60L30 72Z" fill="' + N + '"/>' + eye(m, 60, 57) + '<rect x="49" y="46" width="22" height="21" fill="none" stroke="' + N + '" stroke-width="3.500"/><path d="M49 55H34" stroke="' + N + '" stroke-width="3.500"/>' + mouth(m, 69, 85) + (m === 'nayamu' ? '<path d="M22 46q-9 13 0 14 9-1 0-14Z" fill="#2f7dff"/>' : '') + '<path d="M24 36V16L32 4H68L76 20V26H90V36Z" fill="#2f7dff" stroke="' + N + '" stroke-width="4" stroke-linejoin="round"/><path d="M24 27H76" stroke="#fff" stroke-width="4"/><rect x="59" y="9" width="10" height="10" fill="#ffe500"/>',
  ];
  function face(who, mood) {
    const art = HEADS[who](mood);
    return '<svg viewBox="0 0 104 120" aria-hidden="true">' + (who ? '<g transform="translate(104 0) scale(-1 1)">' + art + '</g>' : art) + '</svg>';
  }
  /** 着いた日の絵。話すほうの上に、言葉 */
  function scene(day, move) {
    const who = day % 2;
    const [r, b] = FACES[day];
    const has = day >= BOUGHT;
    const B = has ? board(day) : null;
    const man = (k, mood, got) => '<div class="man' + (k === who ? ' now' : '') + '">' + (k === who ? '<b class="says">「' + move + '」</b>' : '') + face(k, mood) + (got ? '<small><i>' + got + '</i></small>' : '') + '</div>';
    return '<div class="two' + (has ? ' has' : '') + '">' + man(0, r, B && B.red) + (has ? B.svg : '') + man(1, b, B && B.blue) + '</div>';
  }
  root.DaiyaShogi = { STEPS, FACES, BOUGHT, after, scene, face };
})(typeof window === 'undefined' ? globalThis : window);
