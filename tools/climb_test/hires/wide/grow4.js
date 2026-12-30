// 벽 채우기 4: 사람처럼 한쪽으로 가려고 눌러 보며, 그쪽으로 뻗을 홀드가 없거나 오래 제자리면 그 자리에서 그쪽으로 가는 홀드를 깐다
global.CLIMB_DATA=require("/home/claude/hires/data_node.js"); process.env.NOFUT='1'; const C=require("/home/claude/hires/climb.js");
const fs=require('fs'),hyp=Math.hypot; const FARS=(dx,dy)=>hyp(dx/22,dy/16);
const X0=-440,X1=550,Y0=-640,Y1=262; let r0=+(process.env.SEED||1)*7919+1; const rnd=()=>(r0=(r0*16807)%2147483647)/2147483647;
const W=JSON.parse(fs.readFileSync(process.env.WALL)).map(h=>{const c=[h[0],h[1]]; if(h[2]) c.s=1; return c});
const okNew=h=>h[0]>X0&&h[0]<X1&&h[1]>Y0&&h[1]<Y1&&W.every(q=>FARS(q[0]-h[0],q[1]-h[1])>=1);
const D={L:[-1,0],R:[1,0],U:[0,-1]}; let added=0; const t0=Date.now(); C.setFixed(true);
const pr=(st,c,d)=>{ const m=c.moved[0], o=st.holds[m], h=c.holds[m]; return (h[0]-o[0])*d[0]+(h[1]-o[1])*d[1] };
function genForward(st,d,minGain){ C.setFixed(false); const gg=C.steps({...st,past:[]},W); C.setFixed(true);
 const fw=gg.filter(c=>pr(st,c,d)>minGain).sort((a,b)=>(pr(st,b,d)-pr(st,a,d))+(rnd()-.5)*20);
 for(const c of fw){ const nh=[]; let ok=true; for(const m of c.moved){const h=c.holds[m]; if(!W.some(q=>hyp(q[0]-h[0],q[1]-h[1])<1)){ if(!okNew(h)) ok=false; nh.push(h)}} if(!ok||!nh.length) continue;
  const add=nh.map(h=>{const q=[h[0],h[1]]; q.s=1; return q}); for(const q of add) W.push(q);
  const r2=C.reachable({...st,past:[]},W); const hit=r2.find(x=>x.moved[0]===c.moved[0]&&hyp(x.holds[x.moved[0]][0]-c.holds[c.moved[0]][0],x.holds[x.moved[0]][1]-c.holds[c.moved[0]][1])<1);
  if(!hit){ W.splice(W.length-add.length,add.length); continue } added+=add.length; return hit }
 return null }
const PLAYS=+(process.env.PLAYS||12), LEN=+(process.env.LEN||160);
for(let p=0;p<PLAYS;p++) for(const dn of ['L','R','U']){ const d=D[dn]; const s=C.start(); let st={...s.st,past:[]}; let best=0, stall=0;
 for(let i=0;i<LEN;i++){ const r=C.reachable({...st,past:[]},W); const prog=st.off[0]*d[0]+st.off[1]*d[1];
  if((dn==='L'&&st.off[0]<X0+60)||(dn==='R'&&st.off[0]>X1-160)||(dn==='U'&&st.off[1]<Y0+80)) break;
  let fw=r.filter(c=>pr(st,c,d)>10); let c=null;
  if(!fw.length || stall>12){ c=genForward(st,d,10); if(c) stall=0 }
  if(!c){ if(!fw.length) fw=r; if(!fw.length) break; const back=x=>-(st.holds[x.moved[0]][0]*d[0]+st.holds[x.moved[0]][1]*d[1]); c= rnd()<.6? fw.slice().sort((a,b)=>back(b)-back(a))[0] : fw[Math.floor(rnd()*fw.length)] }
  st=C.advance(st,c); st.past=[]; st.hist=[st.pose]; const np=st.off[0]*d[0]+st.off[1]*d[1]; if(np>best+2){best=np; stall=0} else stall++ }
 console.error('play',p,dn,'reached',Math.round(best),'holds',W.length,'added',added,Math.round((Date.now()-t0)/1000)+'s'); fs.writeFileSync(process.env.OUT,JSON.stringify(W.map(h=>[h[0],h[1],h.s?1:0]))) }
console.log('done holds',W.length,'added',added);
