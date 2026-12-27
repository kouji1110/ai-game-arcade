/*
 * 「番台になる」の11軒めから（ban-more.js）の候補をさがして、1行に1つ出す。何も書きかえない。
 *   node scripts/sekken-ban-more.mjs one 0 480    残るのが1人で、その人のそばへ行っても解けない（番号を変えると別の候補。秒）
 *   node scripts/sekken-ban-more.mjs wall 0 480   青い輪の関取を動かし、はね返りを使う
 * wins は、5きざみの立ち所を全部ためして解けた数（n か所のうち）。sim.js を変えたら、えらび直す。
 */
const R='../public/play/sekken-suberi/';
const {GRID,TOP,FOOT,canStand,drop,got,isUp,isWon,need,bathOf}=await import(R+'bandai.js');
const {KINDS,W,breakOf,open,shoot,step,over}=await import(R+'sim.js');
const [mode,worker,secs]=[process.argv[2],+process.argv[3],+process.argv[4]];
const S=[150,424], TUB=[[0,0,300,64]];
const KIND={o:'otona',k:'kodomo',t:'toshiyori',s:'sumo',e:'oke'};
const LOOKS={o:[0,1,3,4,6,7,12,13],k:[8,9],t:[2,5],s:[10],e:[11]};
let seed=1; const rnd=()=>((seed=(Math.imul(seed,1103515245)+12345)&0x7fffffff)/0x80000000);
const snap=v=>Math.round(v/GRID)*GRID, int=n=>Math.floor(rnd()*n);
const spot=()=>[snap(16+rnd()*(W-32)),snap(TOP+6+rnd()*(FOOT-TOP-30))];
function put(level,i,gap){for(let n=0;n<80;n++){const [x,y]=spot();if(!canStand({...level,move:[i]},[[-900,-900]],0,x,y))continue;if(level.people.some((p,j)=>j!==i&&(p.at[0]-x)**2+(p.at[1]-y)**2<gap*gap))continue;level.people[i]={...level.people[i],at:[x,y]};return true}return false}
function crowd(kinds){const level={start:S,tubs:TUB,people:[],move:[],keep:-1,shot:[0,0]};const used={};for(const k of kinds){used[k]=(used[k]??-1)+1;level.people.push({kind:KIND[k],look:LOOKS[k][used[k]%LOOKS[k].length],at:[-900-level.people.length*99,-900]})}for(let i=0;i<level.people.length;i++)if(!put(level,i,34))return null;return level}
const score=l=>{const w=drop(l,[]);return got(l,w)-(l.keep>=0&&!isUp(w.people[l.keep])?0.6:0)};
function solve(kinds,keep){let level=crowd(kinds);if(!level)return null;const a=(rnd()-0.5)*1.5,p=66+rnd()*30;level.shot=[Math.round((-a/(1+a*a*0.2))*p*0.8),Math.round(p*(1-a*a*0.25))];level.keep=keep;let best=score(level);for(let n=0;n<300&&best<need(level);n++){const next={...level,people:level.people.slice()};if(!put(next,int(next.people.length),32))continue;const v=score(next);if(v>=best)[level,best]=[next,v]}return best===need(level)?level:null}
function trace(l,at){const w=open(bathOf(l,at));shoot(w,...l.shot);let biku=0;const log=[];while(w.t<7200&&!over(w)){step(w);for(const e of w.events){if(e.k==='biku')biku++;if(e.k==='slip')log.push(e.p.id+':'+e.by)}}return{w,biku,log}}
function all(l){const wins=[];let n=0;for(let x=10;x<=290;x+=GRID)for(let y=Math.ceil(TOP/GRID)*GRID;y<=FOOT;y+=GRID){if(!canStand(l,l.from,0,x,y))continue;n++;const t=trace(l,[[x,y]]);if(isWon(l,t.w))wins.push([x,y,t.biku])}return{wins,n}}
function clusters(wins){const left=new Set(wins.map(q=>q[0]+','+q[1])),out=[];while(left.size){const q=[left.values().next().value];left.delete(q[0]);for(let i=0;i<q.length;i++){const [x,y]=q[i].split(',').map(Number);for(let dx=-2;dx<=2;dx++)for(let dy=-2;dy<=2;dy++){const k=(x+dx*GRID)+','+(y+dy*GRID);if(left.delete(k))q.push(k)}}out.push(q.map(s=>s.split(',').map(Number)))}return out.sort((a,b)=>b.length-a.length)}
function player(level,from){let at=from.map(q=>[...q]),w=drop(level,at),best=got(level,w);for(let n=1;n<=60;n++){if(isWon(level,w))return n;const cut=breakOf(w);const k=0;const c=cut&&rnd()<0.75?[cut.x+(cut.tx-cut.x)*rnd(),cut.y+(cut.ty-cut.y)*rnd(),26]:[...at[k],60];let to=null;for(let i=0;i<40&&!to;i++){const x=snap(c[0]+(rnd()-0.5)*2*c[2]),y=snap(c[1]+(rnd()-0.5)*2*c[2]);if(canStand(level,at,k,x,y))to=[x,y]}if(!to)continue;const next=[to];const v=drop(level,next);if(got(level,v)>=best-(rnd()<0.3?2:0))[at,w,best]=[next,v,got(level,v)]}return 61}
const until=Date.now()+secs*1000;
for(let t=0;Date.now()<until;t++){
  seed=(worker+1)*1000003+t*7919+17;
  const kinds= mode==='one'?['ootokoto','oototoko','ootkotook','ootoko','ootokot','ootokotoo'][t%6]:['sootok','sootoko','sooktoto'][t%3];
  const keep= mode==='one'?-1:0;
  const level=solve(kinds,keep); if(!level)continue;
  const cands= mode==='one'?level.people.map((_,i)=>i):[0];
  for(const i of cands){
    const L1={...level,move:[i]}; const ans=level.people[i].at;
    if(mode==='wall'){const a=trace(L1,[ans]);if(!a.biku)continue;
      const no={...L1,people:L1.people.slice(1),keep:-1,move:[]};const w=drop(no,[]);if(isWon(no,w))continue;
      if(got(no,w)>need(L1)-2)continue;}
    // 近所でも解ける
    let room=0;for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++){const q=[ans[0]+a*GRID,ans[1]+b*GRID];if((a||b)&&canStand(L1,[ans],0,...q)&&isWon(L1,drop(L1,[q])))room++}
    if(room<4)continue;
    let from=null,left=null,first=0;
    for(let n=0;n<60&&!from;n++){const q=spot();if((q[0]-ans[0])**2+(q[1]-ans[1])**2<90*90||!canStand(L1,[ans],0,...q))continue;const tr=trace(L1,[q]);const g=got(L1,tr.w);
      if(mode==='one'){if(g!==need(L1)-1)continue;const l=tr.w.people.findIndex(p=>isUp(p));if(l===i)continue;const P=L1.people[l].at;if(Math.hypot(P[0]-ans[0],P[1]-ans[1])<130)continue;left=l;}
      else {if(!isUp(tr.w.people[0])||g>need(L1)-2||g<2||tr.biku)continue;}
      from=q;first=g}
    if(!from)continue;
    const F={...L1,from:[from],people:L1.people.map((p,j)=>j===i?{...p,at:from}:p)};
    const {wins,n}=all(F);
    if(wins.length<5||wins.length>(mode==='one'?70:60))continue;
    let near=null;
    if(mode==='one'){const P=F.people[left].at;near=Math.min(...wins.map(q=>Math.hypot(q[0]-P[0],q[1]-P[1])));if(near<110)continue}
    else if(wins.some(q=>!q[2]))continue;
    const cl=clusters(wins); if(cl[0].length<6)continue;
    const took=[];for(let k=0;k<21;k++)took.push(player(F,[from]));took.sort((a,b)=>a-b);
    const c=cl[0],mx=c.reduce((s,q)=>s+q[0],0)/c.length,my=c.reduce((s,q)=>s+q[1],0)/c.length;
    const answer=c.slice().sort((a,b)=>Math.hypot(a[0]-mx,a[1]-my)-Math.hypot(b[0]-mx,b[1]-my))[0];
    console.log(JSON.stringify({t,worker,first,need:need(F),left,near:near&&Math.round(near),wins:wins.length,n,cl:cl.map(c=>c.length),room,took:took[10],fast:took.filter(x=>x<=3).length,biku:trace(F,[answer]).biku,log:trace(F,[answer]).log.join(' '),level:{start:S,tubs:TUB,people:F.people,move:F.move,from:[from],answer:[answer],keep:F.keep,shot:F.shot}}));
  }
}
