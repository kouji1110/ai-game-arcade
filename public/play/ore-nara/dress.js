/* 案で店の品が変わったら、看板・係・台の上・事件の言葉も変わる（おにぎりにしろ、で、焼きそばの看板のままだった）。計算には使わない */
/** plan.turns: { spot, name, job, goods, words: [[前, あと]] }。前の言葉は、変えてはいけない文（「焼きそばが食べたかった」など）に当たらない長さで書く */
export function dress(stage, picks = []) {
  const turns = picks.map((id) => stage.plans.find((p) => p.id === id)?.turns).filter(Boolean);
  if (!turns.length) return { stage, word: (s) => s, trouble: (t) => t };
  const word = (s) => turns.reduce((v, t) => t.words.reduce((w, [a, b]) => w.replace(a, b), v), s);
  const trouble = (t) => ({ ...t, say: word(t.say), choices: t.choices.map((c) => ({ ...c, say: word(c.say), back: word(c.back) })) });
  const spots = stage.spots.map((s) => turns.filter((t) => t.spot === s.id).reduce((v, { name, job, goods }) => ({ ...v, name, job, goods }), s));
  return { stage: { ...stage, spots }, word, trouble };
}
