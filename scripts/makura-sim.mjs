/**
 * How hard the rooms of まくら投げは、見られている are, and whether a strong win makes the next room harder:
 *   node scripts/makura-sim.mjs [0.35]      (how often the player slips; about 3 seconds)
 */
import {start,step,act} from '../public/play/makura-nage/sim.js';
import {roomOf} from '../public/play/makura-nage/rooms.js';
export const dice=(x)=>()=>(x=(x*16807)%2147483647)/2147483647;
const copy=(s)=>({...s,me:{...s.me},foes:s.foes.map(f=>({...f})),air:s.air.map(a=>({...a})),seen:[...s.seen],record:[]});
const sum=(s)=>s.foes.reduce((n,f)=>n+f.hp,0);
// style: which throws it likes. It looks 75 steps ahead, decides every `slow` steps, slips with chance err.
export function fight({foes,peeks},{pillow=1,futon=0,lamp=0,slow=14,err=.2,rnd}){
  const s=start(foes,peeks);
  while(!s.done){
    if(s.t%slow===0){
      const e=s.dark?.75:err;
      if(rnd()<e){const r=rnd(); if(r<.25)act(s,'left');else if(r<.5)act(s,'right');else if(r<.6&&pillow)act(s,'pillow');else if(r<.6+.1*futon)act(s,'futon')}
      else if(lamp&&rnd()<lamp&&act(s,'lamp')){}
      else{
        let best=null,bv=-1e9;
        for(const k of ['','left','right','pillow','futon']){
          if(k==='pillow'&&!pillow||k==='futon'&&!futon)continue;
          const c=copy(s); if(k&&!act(c,k))continue;
          const f0=sum(c),h0=c.me.hp; for(let i=0;i<80&&!c.done;i++)step(c);
          const near=Math.min(...s.foes.filter(f=>!f.out).map(f=>Math.abs(f.lane-c.me.lane)));
          const v=(f0-sum(c))*(k==='futon'?futon:1)-(h0-c.me.hp)*3-near*.1+(k===''?0.02:0)+rnd()*.05;
          if(v>bv){bv=v;best=k}
        }
        if(best)act(s,best);
      }
    }
    step(s);
  }
  return s;
}
const STY={pillow:{},mix:{futon:.5},futon:{pillow:0,futon:1},all:{futon:1,lamp:.1}};
export function table(N=60,err=.25){
  console.log('room2: who made the foe (row) x who fights (col) : win rate / mean hearts left');
  for(const a in STY){const r=[];for(const b in STY){let w=0,h=0;for(let g=0;g<N;g++){const rnd=dice(g*7919+13);const s1=fight(roomOf(0,[]),{...STY[a],err,rnd});const s=fight(roomOf(1,[s1.record]),{...STY[b],err,rnd});if(s.done==='win'){w++;h+=s.me.hp}}r.push(b+' '+(w/N).toFixed(2)+'/'+(h/(w||1)).toFixed(1))}console.log(a.padEnd(7),r.join('  '))}
  console.log('whole run');
  for(const a in STY){const win=Array(7).fill(0),tr=Array(7).fill(0),time=Array(7).fill(0),late=Array(7).fill(0);
    for(let g=0;g<N/2;g++){const rnd=dice(g*7919+13),past=[];for(let i=0;i<7;i++){let s,k=0;do{s=fight(roomOf(i,past),{...STY[a],err,rnd});tr[i]++;if(s.done==='late')late[i]++}while(s.done!=='win'&&++k<8);if(s.done!=='win')break;win[i]++;time[i]+=s.t/60;past.push(s.record)}}
    console.log(a.padEnd(7),win.map((w,i)=>tr[i]?(w/tr[i]).toFixed(2):'-').join(' '),'| sec',time.map((t,i)=>win[i]?(t/win[i]).toFixed(0):'-').join(' '),'| late',late.join(' '))}
}
if(process.argv[1].endsWith('makura-sim.mjs'))table(60,Number(process.argv[2]??.25));
