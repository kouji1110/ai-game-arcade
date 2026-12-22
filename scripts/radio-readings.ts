/** How to say what VOICEVOX would misread on となり町ラジオ. Applied in order, before a line is recorded. */
export const READINGS: readonly (readonly [RegExp, string])[] = [
  [/方針/g, 'ほうしん'],
  // A person is かた; 夕方, 片方 and 休み方 stay as they are.
  [/(?<![夕片両み])方/g, 'かた'],
  [/つり人/g, 'つりびと'],
  [/空き部屋/g, 'あきべや'],
  [/柵/g, 'さく'],
  [/助けよう/g, 'たすけよう'],
  [/大なわとび/g, 'おおなわとび'],
  [/通っています/g, 'とおっています'],
  [/開いたまま/g, 'あいたまま'],
  [/開かない/g, 'あかない'],
  [/灯り/g, 'あかり'],
  [/元・/g, '元'],
  [/が1,020票/g, 'が、1020票'],
  [/1組は/g, 'いちくみは'],
  [/7人め/g, 'ななにんめ'],
  [/(?<!\d)0(?=[時度])/g, 'れい'],
];
