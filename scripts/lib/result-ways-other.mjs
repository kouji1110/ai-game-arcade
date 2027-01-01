/**
 * The OTHER ending of the games, for scripts/look-results.mjs (run with WAYS=$PWD/scripts/lib/result-ways-other.mjs).
 * result-ways.mjs, or the clumsy hand, shows one end screen of each game; here is the second one: a loss (or bad result)
 * where the other is a win, a win (or best result) where a clumsy hand always loses. Same shape as result-ways.mjs.
 * The screen has to be one a visitor can really get: true numbers, a round that could have been played.
 */
export const WAYS = {
  aiaigasa: { file: "game.js", code: "start(0); await wait(500); st.you = 0.92; st.me = 0.94; st.seen = 7; finish();" }, // loss
  'cake-wa-buji': { file: "game.js", code: "begin({i:NIGHTS.length-1}); let n=0; while(!g.over && n++<4000) walk(g,{x:n%16<8?120:-120,y:n%24<12?400:0},0.05); arrive(); lift(); finish();" }, // loss
  'engawa-ohajiki': { file: "game.js", code: "save.who.forEach((w) => { w.won = 1; w.lost = 3; }); start(3, 5); await wait(2500); g.got = [Array(1).fill(g.w.pieces[0].color), Array(6).fill(g.w.pieces[1].color)]; g.winner = 1; finish();" }, // loss
  'futon-made': { file: "game.js", code: "save.taught=true; const z=NIGHTS.length-2; start(z); mode=''; save.nights[z].tries=5; save.nights[z].home=false; save.nights[z].heard=[]; w.road=Array.from({length:300},(_,j)=>0.5+0.4*Math.sin(j/8)); w.over='woke'; w.why={why:'hasty'}; lost();" }, // loss
  gesokuban: { file: "game.js", code: "set(5, 11); app.dataset.screen = 'play'; $('sheet').hidden = true; let n = 0; while (!w.over && n++ < 40000) { step(w, 0.05); if (w.arrival) { const e = w.boxes.filter((b) => !b.who); press(w, e[(w.log.length * 7) % e.length]); } else if (w.queue.length) { const q = w.queue[0]; const wrong = w.done > 5 && w.boxes.find((b) => b.who && b !== q.box); press(w, wrong || q.box); } w.events.length = 0; } result();" }, // loss
  'hiza-neko': { file: "game.js", code: "begin(STAGES.length - 1); await wait(500); g.over = 'done'; g.most = 0.62; g.mostBy = 'robobump'; backs = 12; shots = []; ended();" }, // win
  'imouto-sugoroku': { file: "game.js", code: "start({ kind: 'stage', i: STAGES.length - 1 }); await wait(500); const want = Object.values(q.a); const turned = [...want.slice(1), want[0]]; Object.keys(q.a).forEach((s, j) => { const k = q.cards.findIndex((x, n) => x === turned[j] && !where[n]); where[k] = Number(s); }); refresh(); tray(); await wait(300); $('roll').click(); while (phase !== 'end') await wait(200); await wait(500);" }, // loss
  'ippo-juunen': { file: "game.js", code: "start({kind:'stage',i:7}); await wait(300); past.push(s, s, s); stuck('まわりがぜんぶ町になった', 'もうどこへも出られない。');" }, // loss
  'jutai-wo-kesu': { file: "game.js", code: "start(STAGES[2], false); ready = null; for (let n = 0; n < 30000 && !done(run); n++) { down = false; tick(); if (run.over) break; } finish();" }, // loss
  kagefumi: { file: "game.js", code: "begin(3); await wait(100); ready = true; let n = 0; while (!g.over && n++ < 30000) { tick(g, 1 / 60, { x: 0, y: 0 }); tape.note(g); } finish(); await wait(1500);" }, // loss
  'kinou-no-jibun': { file: "game.js", code: "begin(); show(); await wait(600); S.day = LAST_DAY; S.lives = 3; S.margin = 3; S.won = true; S.sent = 123; S.got = 118; S.idle = 3; S.won9 = { day: 4, margin: 12, plan: S.plan }; S.margins = [3, 9, 2, 12, 5, 4, 1, 6, 8, 3]; S.phase = 'result'; result(); await wait(500);" }, // win
  'kotatsu-kara': { file: "game.js", code: "newGame(true); await wait(300); S.score = [1, 12, 11, 10]; S.hist = ['none', 'none', 'none']; finish();" }, // loss
  'kotei-yukigassen': { file: "game.js", code: "start(0); w.won=false; w.bell=true; w.thrown=14; w.hit=1; w.gift=13; finish();" }, // loss
  'maigo-kakari': { file: "game.js", code: "begin(3); await wait(800); ready = true; g.home = 2; g.most = 2; g.safe = Array.from({ length: 2 }, (_, n) => ({ kind: 'futsu', hat: n % 6 })); save.times[3].best = 0; save.times[3].tries = 0; finish(); await wait(1200);" }, // loss
  'mochi-wo-kaesu': { file: "game.js", code: "begin({ i: 2 }); let n = 0; while (!g.over && n++ < 20000) tick(g, 1 / 60); finish();" }, // loss
  'mofu-no-toriai': { file: "game.js", code: "const { turnOf } = await import('./logic.js'); save.seen = true; start(RIVALS[3]); night++; await wait(300); const g0 = g; for (let k = 0; k < 300; k++) { g = g0; while (!isOver(g)) g = play(g, choose(g, RIVALS[turnOf(g) === 0 ? 0 : 3], Math.random)); if (g.score[0] < g.score[1] && !g.neko) break; } shown = g.pos.slice(); panel(); finish();" }, // loss
  'monkiri-gata': { file: "game.js", code: "start({kind:'stage',i:STAGES.length-2}); const other=STAGES.find((s)=>s.n===spec.n&&s!==spec); p=made(other); cuts=other.cuts.slice(); $('openIt').onclick();" }, // loss
  nagadenwa: { file: "index.html", before: "</script>\n  </body>", code: "startCall(); for(let i=0;i<60000&&state!=='over';i++){ update(0.05); }" }, // loss
  'nagashi-somen': { file: "game.js", code: "startEndless(); await wait(300); cur.settings = cur.p.solution.slice(); cur.moves = cur.least; cur.elapsed = 34000; game.cleared = 128; game.least = 117; game.time = 5999; solve();" }, // win
  norimaki: { file: "game.js", code: "begin(STAGES.length - 1); await wait(300); g.bars = g.stage.way.map(([id, a]) => ({ id, a, b: a })); g.rolls = 11; cut(); await wait(9000);" }, // win
  'oyasumi-danchi': { file: "game.js", code: "set(5); app.dataset.screen = 'play'; $('sheet').hidden = true; let n = 0; while (!g.over && n++ < 100000) { step(g); drain(); } closing = 0; finish();" }, // loss
  oyayubi: { file: "game.js", code: "ride(2); await wait(300); s.idle = true; s.caught = 13; s.why = [0, 0]; s.key = false; mode = 'mado'; result(false, peeked(s.day, s.seen), '料理長');" }, // loss
  'santa-no-shitami': { file: "game.js", code: "begin({ kind: 'round', i: 1 }); await wait(500); go('night'); tread(g.at.x, g.at.y - 24); await wait(1500); g.over = 'awake'; caught(); await wait(4000);" }, // loss
  'suberu-koto-ni': { file: "game.js", code: "begin(LEVELS.length - 1); await wait(200); tries = 4; open(); fast = true; for (let i = 0; i < 300 && mode === 'run'; i++) await wait(200);" }, // loss
  takoage: { file: "game.js", code: "open(DAYS-1,7); D.work.parts.forEach((q,k)=>{ const l=letter(q,force); paths[k]=l.tehon.map(a=>[a[0],a[1]]); strokes[k]=thin(l.tehon.map(a=>[a[0],a[1],6,0])); marks[k]={score:k?23:31,read:q.c}; }); F=fitIn(D.work,strokes); n=D.work.parts.length-1; setPhase('read'); finish();" }, // low score
  'yofuke-oden': { file: "index.html", before: "    </script>\n  </body>", code: "startGame(); S.yen=0; S.served=0; S.peaks=0; S.endReason='lanterns'; finishNight('lanterns');" }, // loss
  yomawari: { file: "game.js", code: "set(2, 3); $('sheet').hidden = true; let n = 0, last = 0; while (!w.over && n++ < 100000) { step(w, DT); if (w.t - last > 9) { clap(w); last = w.t; } w.events.length = 0; } finish();" }, // loss
  'mou-nai-mise': { file: "game.js", code: "begin(true); await wait(300); run.at = STREETS.length - 1; run.side = []; run.wrong = 0; run.asked = 0; finish(); await wait(2000);" }, // the other result
  'moto-wa': { file: "game.js", code: "enter(ROOMS.length - 1); await wait(300); n = 0; build(); miss = 0; found();" }, // the other result
  'sekigae': { file: "game.js", before: "K.publishRecord();\n})();", code: "startDaily(); game.results=[{m:0,h:0,t:41},{m:0,h:0,t:68}]; game.idx=2; startPuzzle(dailyPuzzle(2)); cur.pos=cur.puzzle.solution.slice(); cur.misses=0; cur.hints=0; cur.elapsed=93000; solved();" }, // the other result
  'super-sniper': { file: "game.js", code: "begin(SCENES[1]); await wait(300); g.found = g.s.words.map((w) => w.id); g.hints = 0; g.wrong = 0; found(g.s.last.id); await wait(5000);" }, // the other result
  'tape-no-hashi': { file: "game.js", code: "newRun(); next(0); await wait(300); run.sec = 92.3; run.waste = 41; run.folded = 9; at = JOBS.length - 1; finish();" }, // the other result
  'yuki-no-ashiato': { file: "game.js", code: "const date=jstYmd(); game={mode:'daily',date,idx:2,results:[{t:35,m:0,h:0},{t:58,m:0,h:0}],replay:false}; begin(dailyPuzzle(date,2)); cur.order=cur.puzzle.order.slice(); cur.set=cur.order.length; cur.ms=91000; decide(); skip(); await wait(900); skip();" }, // the other result
};
