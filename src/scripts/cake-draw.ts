/** 「ケーキを5人で同じに切る」の、絵の下の言葉（切り方の手順と、どれだけ同じか）。絵は cake-table.ts。 */
import { CORNERS, GOING, MARK_NAMES, chord, clockMinutes, minuteLabel, pieceTurns, rectMarks, rectPieces, round1, slipPercent, straightAcross, type State } from '../lib/cake';

const n2 = (v: number) => Math.round(v * 100) / 100;

const cm = (v: number) => `${round1(v)}cm`;
/** 言葉の途中で折れないように、かたまりにする。 */
const nw = (...parts: string[]) => parts.map((p) => `<span class="nw">${p}</span>`).join('');
const steps = (list: string[]) => `<ol class="ck-steps">${list.map((t, i) => `<li><b>${i + 1}</b><p>${t}</p></li>`).join('')}</ol>`;
const answer = (label: string, figures: [string, string][]) =>
  `<div class="ck-answer"><p class="ck-label">${label}</p><p class="ck-big">${figures
    .map(([who, v]) => `<span>${who ? `<small>${who}</small>` : ''}<strong>${v}</strong></span>`)
    .join('')}</p></div>`;

export interface Words {
  /** 切り方（黄色い答えと手順） */
  how: string;
  /** どれだけ同じか */
  even: string;
}

function roundHow(s: State): string {
  const sizes = pieceTurns(s.n, s.big);
  const small = chord(s.d, sizes[s.n - 1]!);
  const first = chord(s.d, sizes[0]!);
  const longest = Math.max(small, first);
  const tool = longest > 20 ? '紙の帯' : 'わりばし';
  const times = clockMinutes(s.n, s.big);
  const rough = times.some((m) => Math.abs(m * 10 - Math.round(m * 10)) > 1e-6);
  const clockLine = `<p class="ck-sub"><b>時計でいうと</b>　真上を0分として、${times.map((m) => `<span class="nw">${minuteLabel(m)}</span>`).join('・')}のところが印です。${rough ? '半端な分は、だいたいで書いています。' : ''}</p>`;
  const centre = `<p class="ck-sub"><b>真ん中の見つけ方</b>　わりばし2本を、いちばん幅の広いところに十字に渡します。重なるところが真ん中です。ケーキと同じ大きさの丸い紙を、4つに折っても分かります。</p>`;
  const paper = tool === '紙の帯' ? '紙の帯は、ぴんと張ってまっすぐ当てます。' : '';

  if (s.n === 2 && !s.big) {
    return (
      answer('真ん中を通って、まっすぐ1回', [['いちばん広いところの長さ', cm(s.d)]]) +
      steps(['わりばし2本を十字に渡して、真ん中を見つけます。', '真ん中を通るように、まっすぐ切ります。']) +
      clockLine
    );
  }
  if (s.n === 2) {
    return (
      answer(`${tool}に、この長さの印`, [['印は2つ', cm(small)]]) +
      steps([
        `${tool}の先から${cm(small)}のところに印をつけます。`,
        `ふちに先と印を当てて、2か所に包丁で小さく印をつけます。${paper}`,
        '真ん中から2つの印へ切ります。<b>広いほうが、誕生日の人</b>です。',
      ]) +
      centre +
      clockLine
    );
  }
  const figures: [string, string][] = s.big
    ? [
        ['誕生日の人', cm(first)],
        [`ほかの${s.n - 1}人`, cm(small)],
      ]
    : [['', cm(small)]];
  const walk = s.big
    ? [
        `${tool}に、先から${cm(first)}と${cm(small)}の2か所、印をつけます。`,
        `ふちのどこかに包丁で印をつけて始めます。まず<b>長いほう（${cm(first)}）を1回</b>。そこから<b>短いほう（${cm(small)}）を${s.n - 1}回</b>、順に印をつけます。${paper}`,
        `${s.n}回目で、はじめの印にぴったり戻れば合っています。ずれたら、少し直してもう一周します。`,
      ]
    : [
        `${tool}の先から${cm(small)}のところに印をつけます。輪ゴムを巻くと簡単です。`,
        `ふちのどこかに先を当てて、${cm(small)}先に包丁で小さく印。そこからまた次、と順に回ります。${paper}`,
        `<b>${s.n}回で、はじめの印にぴったり戻れば</b>合っています。ずれたら、少し直してもう一周します。`,
      ];
  const end = straightAcross(s.n, s.big)
    ? '向かい合う印どうしを結んで、まっすぐ切ります。'
    : '真ん中から、印の1つ1つへ切ります。';
  return answer(`${tool}に、この長さの印`, figures) + steps([...walk, end]) + centre + clockLine;
}

function squareHow(s: State): string {
  const marks = rectMarks(s.a, s.b, s.n, s.big);
  const pieces = rectPieces(s.a, s.b, s.n, s.big);
  const rim = 2 * (s.a + s.b);
  const square = s.a === s.b;
  const list = marks
    .map((m, i) => {
      const where = m.dist < 0.05 ? `${CORNERS[m.side]}の角` : `${CORNERS[m.side]}の角から${GOING[m.side]}へ<strong>${cm(m.dist)}</strong>`;
      return `<li><b>${MARK_NAMES[i]}</b><span>${where}</span></li>`;
    })
    .join('');
  const set = square ? 'どの角を左上にしてもかまいません。' : `<b>${cm(s.a)}の辺を上</b>にして置きます。`;
  const names = `<ul class="ck-marks">${list}</ul>`;
  // 長方形は、角からの長さの一覧そのものが答え。
  const top = !square
    ? `<div class="ck-answer"><p class="ck-label">${s.n}つの印を、角からはかってつける</p>${names}</div>`
    : s.big
      ? answer(`まわり${cm(rim)}を、こう分ける`, [
          ['誕生日の人', cm(pieces[0]!.rim)],
          [`ほかの${s.n - 1}人`, `${cm(pieces[1]!.rim)}ずつ`],
        ])
      : answer(`まわり${cm(rim)}を、${s.n}つに分ける`, [['ふちの長さで', `${cm(rim / s.n)}ずつ`]]);
  return (
    top +
    `<p class="ck-sub">${set}ア・イ・ウは、絵の印と同じです。</p>${square ? names : ''}` +
    steps([
      'ものさしで長さをはかって、ふちに包丁で小さく印をつけます。',
      'わりばし2本を、角から角へ斜めに渡します。重なるところが真ん中です。',
      '真ん中から、印の1つ1つへ切ります。角をまたぐ切れはしは、そのまま1人ぶんです。',
    ])
  );
}

function evenWords(s: State): string {
  const slip = Math.max(1, Math.round(slipPercent(s)));
  const careful = `<p class="ck-slip">印が5mmずれても、ちがいは<strong>約${slip}%</strong>です。<small>ふつうの1人ぶんとくらべて。</small></p>`;
  const weight = s.big ? '誕生日の人は、ほかの人の1.5倍です。' : '';
  if (s.shape === 'round') {
    const same = s.big ? `ほかの${s.n - 1}人は、形も大きさも横のクリームも同じです。${weight}` : `${s.n}切れとも、形も大きさも横のクリームも同じです。`;
    return `<h2>${s.big ? '1人だけ大きく' : 'どれも同じ'}</h2><p>${same}</p>${careful}`;
  }
  const pieces = rectPieces(s.a, s.b, s.n, s.big);
  const rest = pieces.slice(s.big ? 1 : 0).map((p) => p.rim);
  const [lo, hi] = [Math.min(...rest), Math.max(...rest)];
  const area = `上の面は、${s.big ? `ほかの${s.n - 1}人は` : `${s.n}切れとも`}<b>約${Math.round(pieces[s.n - 1]!.area)}cm²</b>。${weight}`;
  if (s.a === s.b) {
    return (
      `<h2>${nw('形はちがっても、', '同じ量')}</h2><p>角の切れはしは形がちがって見えます。でも${area}横のクリームの長さも、同じです${s.big ? '（誕生日の人は1.5倍）' : ''}。</p>` +
      `<p class="ck-why">真ん中から辺までの高さが、どの辺でも同じだからです。</p>${careful}`
    );
  }
  const side =
    hi - lo < 0.05
      ? `横のクリームの長さも同じ（${cm(lo)}）です。`
      : `横のクリームは同じになりません。多い人で<b>${cm(hi)}</b>、少ない人で<b>${cm(lo)}</b>です。`;
  const most = Math.max(...pieces.map((p) => p.rim));
  const bars = pieces
    .map((p, i) => `<li><b>${i + 1}</b><i style="--w:${n2(p.rim / most)}"></i><span>${cm(p.rim)}</span></li>`)
    .join('');
  return `<h2>${nw('大きさは同じ、', '横は少しちがう')}</h2><p>${area}${side}</p><p class="ck-why">番号ごとの、横のクリームの長さ</p><ul class="ck-bars">${bars}</ul>${careful}`;
}

export const explain = (s: State): Words => ({ how: s.shape === 'round' ? roundHow(s) : squareHow(s), even: evenWords(s) });

/** 包丁を持つ人に送る一文。 */
export function sendText(s: State): string {
  const size = s.shape === 'round' ? `直径${cm(s.d)}の丸いケーキ` : `${s.a}×${s.b}cmの四角いケーキ`;
  return `${size}を${s.n}人で切る方法です${s.big ? '（1人だけ1.5人ぶん）' : ''}。`;
}
