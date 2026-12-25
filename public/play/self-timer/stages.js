/* 11の写真。way は、本当に全員がちゃんと写る順番（scripts/self-timer-ways.mjs が見つけて、テストが確かめる）。 */
/** @type {any[]} */
export const STAGES = [
  {
    id: 'genkan', name: '家の前', bg: 'genkan', me: { x: 0.85, z: 4.2 },
    way: [[3.3, 0], [4.9, 1], [5.4, 'me']],
    people: [
      { kind: 'sleep', who: 'じいちゃん', x: -0.75, z: 3.9, sit: true, at: 2.2, hold: 7 },
      { kind: 'face', who: '弟', x: 0.1, z: 3.7, tall: 1.15, at: 3.4, hold: 4.5 },
    ],
  },
  {
    id: 'engawa', name: '縁側', bg: 'engawa', me: { x: -1.25, z: 4.3 },
    way: [[3.5, 1], [5, 0], [5.1, 1], [5.1, 2], [6.8, 'me']],
    people: [
      { kind: 'sleep', who: 'じいちゃん', x: -0.4, z: 3.9, sit: true, at: 1.8, hold: 5 },
      { kind: 'cat', who: 'ねこ', x: 0.3, z: 3.6, at: 1.5, hold: 3.5, to: { x: 1.0, z: 2.4 } },
      { kind: 'sleep', who: 'ばあちゃん', x: 1.05, z: 3.9, sit: true, at: 3, hold: 3 },
    ],
  },
  {
    id: 'eki', name: '駅の前', bg: 'eki', me: { x: 0.35, z: 4.4 },
    way: [[2.9, 2], [2.9, 1], [3.7, 4], [3.7, 3], [3.8, 0], [3.8, 'me']],
    people: [
      { kind: 'phone', who: 'いとこ', x: -1.45, z: 4.4, pings: [2, 6] },
      { kind: 'chat', who: '赤いおばさん', x: -0.4, z: 4.4, with: 2, at: 1.2, hold: 3 },
      { kind: 'chat', who: '青いおばさん', x: 1.1, z: 4.4, with: 1, at: 1.2, hold: 3 },
      { kind: 'phone', who: '下のいとこ', x: -0.85, z: 3.6, tall: 1.3, pings: [3, 7] },
      { kind: 'sleep', who: 'じいちゃん', x: 0.75, z: 3.6, sit: true, at: 2.8, hold: 4 },
    ],
  },
  {
    id: 'kouen', name: '公園', bg: 'kouen', me: { x: 1.4, z: 4.4 },
    way: [[2.5, 3], [2.6, 2], [2.6, 3], [2.7, 0], [2.7, 'me']],
    gusts: [5],
    people: [
      { kind: 'hat', who: 'お父さん', x: -0.7, z: 4.5, gusts: [5], to: { x: -0.95, z: 2.5 } },
      { kind: 'still', who: 'お母さん', x: 0.2, z: 4.5 },
      { kind: 'baby', who: '赤ちゃん', x: 0.25, z: 3.5, at: 1.4, hold: 4.5 },
      { kind: 'face', who: '弟', x: -0.6, z: 3.5, tall: 1.15, at: 2, hold: 3.5 },
    ],
  },
  {
    id: 'umi', name: '冬の海', bg: 'umi', me: { x: -0.3, z: 4.4 },
    way: [[2.7, 3], [2.7, 0], [4.2, 2], [4.8, 3], [4.8, 'me']],
    gusts: [2, 6],
    people: [
      { kind: 'hat', who: 'お父さん', x: -1.4, z: 4.5, gusts: [2, 6], to: { x: -0.95, z: 2.6 } },
      { kind: 'dog', who: '犬', x: 0.6, z: 2.6, off: 0.42 },
      { kind: 'phone', who: 'いとこ', x: 0.75, z: 4.5, pings: [1, 7] },
      { kind: 'sleep', who: 'じいちゃん', x: 1.35, z: 3.7, sit: true, at: 2, hold: 4 },
    ],
  },
  {
    id: 'gakkou', name: '同窓会', bg: 'gakkou', me: { x: 0, z: 4.6 },
    way: [[0.9, 1], [1, 'cam'], [2.7, 0], [3.9, 3], [3.9, 4], [4, 'me']],
    tilt: { at: 4, hold: 5.5 },
    people: [
      { kind: 'phone', who: '社長', x: -1.6, z: 4.6, pings: [2, 5] },
      { kind: 'chat', who: '山田さん', x: -0.8, z: 4.6, with: 2, at: 1, hold: 4 },
      { kind: 'chat', who: '田山さん', x: 0.85, z: 4.6, with: 1, at: 1, hold: 4 },
      { kind: 'sleep', who: '先生', x: -0.4, z: 3.6, sit: true, at: 1.5, hold: 4.5 },
      { kind: 'face', who: '委員長', x: 0.75, z: 3.5, tall: 1.45, sit: true, at: 2.6, hold: 3 },
    ],
  },
  {
    id: 'kekkon', name: '結婚式', bg: 'kekkon', me: { x: -1.6, z: 4.6 },
    way: [[2.3, 3], [2.4, 4], [3.6, 2], [3.7, 0], [3.7, 1], [3.8, 3], [3.8, 'me']],
    people: [
      { kind: 'face', who: '花むこ', x: -0.45, z: 4.4, at: 3.2, hold: 5 },
      { kind: 'face', who: '花よめ', x: 0.4, z: 4.4, at: 2.4, hold: 4 },
      { kind: 'sleep', who: 'じいちゃん', x: 1.4, z: 3.8, sit: true, at: 1.4, hold: 5 },
      { kind: 'baby', who: '赤ちゃん', x: -0.95, z: 3.5, at: 1.6, hold: 4.5 },
      { kind: 'cat', who: 'ねこ', x: 0.55, z: 3.5, at: 2, hold: 4.5, to: { x: 0.95, z: 2.3 } },
    ],
  },
  {
    id: 'hashi', name: '大みそかの橋', bg: 'hashi', me: { x: 0.35, z: 4.7 },
    way: [[1.4, 0], [1.5, 'cam'], [1.5, 3], [1.6, 4], [1.6, 2], [1.7, 'me']],
    gusts: [5],
    tilt: { at: 3, hold: 6 },
    people: [
      { kind: 'chat', who: '赤いおばさん', x: -0.45, z: 4.7, with: 1, at: 1.2, hold: 4 },
      { kind: 'chat', who: '青いおばさん', x: 1.15, z: 4.7, with: 0, at: 1.2, hold: 4 },
      { kind: 'hat', who: 'お父さん', x: -1.45, z: 4.7, gusts: [5], to: { x: -1.05, z: 2.8 } },
      { kind: 'sleep', who: 'じいちゃん', x: -0.95, z: 3.7, sit: true, at: 2, hold: 4.5 },
      { kind: 'face', who: '弟', x: 0.05, z: 3.5, tall: 1.15, at: 2.4, hold: 3.5 },
      { kind: 'dog', who: '犬', x: 1.25, z: 2.9, off: 0.45 },
      { kind: 'still', who: '部長', x: 1.1, z: 3.4, tall: 0.4 },
    ],
  },
  {
    id: 'hinode', name: '初日の出の浜', bg: 'hinode', me: { x: -0.35, z: 4.6 }, sun: 3,
    way: [[2.7, 0], [3.2, 4], [5.1, 3], [6.2, 1], [6.2, 2], [6.3, 'me']],
    gusts: [5],
    people: [
      { kind: 'sun', who: 'いとこ', x: -1.55, z: 4.6, at: 3, hold: 5.5 },
      { kind: 'hat', who: 'お父さん', x: 0.55, z: 4.6, gusts: [5], to: { x: 0.8, z: 3 } },
      { kind: 'sun', who: 'お母さん', x: 1.55, z: 4.6, at: 3.4, hold: 5 },
      { kind: 'sun', who: '弟', x: -0.8, z: 3.6, tall: 1.15, at: 3.2, hold: 4 },
      { kind: 'sleep', who: 'ばあちゃん', x: 0.05, z: 3.6, sit: true, at: 1.5, hold: 7 },
      { kind: 'still', who: '部長', x: -0.75, z: 2.7, tall: 0.4 },
    ],
  },
  {
    id: 'ima', name: '元日の居間', bg: 'ima', me: { x: 0.35, z: 4.5 },
    way: [[1.1, 5], [1.1, 1], [1.2, 3], [1.2, 0], [1.3, 5], [1.3, 4], [1.4, 'me']],
    people: [
      { kind: 'yawn', who: 'お父さん', x: -1.45, z: 4.5, at: 1.5, hold: 5, near: [1, 3] },
      { kind: 'yawn', who: 'お母さん', x: -0.5, z: 4.5, hold: 4, near: [0, 2] },
      { kind: 'yawn', who: 'いとこ', x: 1.5, z: 4.5, hold: 3, near: [1] },
      { kind: 'yawn', who: '弟', x: -0.75, z: 3.5, tall: 1.15, hold: 4, near: [0] },
      { kind: 'sleep', who: 'じいちゃん', x: 0.75, z: 3.6, sit: true, at: 3, hold: 5 },
      { kind: 'baby', who: '赤ちゃん', x: 0.05, z: 3.4, at: 3.4, hold: 5 },
      { kind: 'still', who: '部長', x: -0.55, z: 2.1, tall: 0.4 },
    ],
  },
  {
    id: 'homu', name: '帰る日のホーム', bg: 'homu', me: { x: 0.35, z: 4.6 },
    way: [[1.5, 1], [1.6, 5], [1.7, 4], [1.8, 3], [1.8, 2], [2.6, 'me']],
    people: [
      { kind: 'warau', who: 'おじさん', x: 1.15, z: 4.5, hold: 2 },
      { kind: 'chat', who: '赤いおばさん', x: -1.45, z: 4.5, with: 2, at: 1.2, hold: 5.5 },
      { kind: 'chat', who: '青いおばさん', x: -0.45, z: 4.5, with: 1, at: 1.2, hold: 5.5 },
      { kind: 'sleep', who: 'じいちゃん', x: 1.3, z: 3.5, sit: true, at: 2, hold: 4.5 },
      { kind: 'face', who: '弟', x: -0.75, z: 3.5, tall: 1.15, at: 2.4, hold: 5 },
      { kind: 'baby', who: '赤ちゃん', x: 0.05, z: 3.4, at: 3.4, hold: 5 },
    ],
  },
];
