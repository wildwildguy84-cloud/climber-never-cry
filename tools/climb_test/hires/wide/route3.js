// 옆 길잡이 (사람이 누르는 대로 나오는 수만으로): 새 홀드를 깔면, 그 자리에서 그 홀드를 눌렀을 때 실제로 그 수가 나오는지 확인
global.CLIMB_DATA=require("/home/claude/hires/data_node.js");const C=require("/home/claude/hires/climb.js");
const fs=require('fs'),hyp=Math.hypot; const FARS=(dx,dy)=>hyp(dx/22,dy/16);
const s=C.start(); let base=process.env.BASE? JSON.parse(fs.readFileSync(process.env.BASE)).map(h=>{const c=[h[0],h[1]]; c.s=1; return c}) : s.st.holds.map(h=>h.slice());
const key=st=>st.pose+'|'+st.holds.map(h=>h?Math.round(h[0]/3)+','+Math.round(h[1]/3):'-').join('|');
const dir=+process.env.DIR, GOAL=+(process.env.GOAL||430), NODES=+(process.env.NODES||4000), YP=+(process.env.YP||0.8), CAP=+(process.env.CAP||500), SEED=+(process.env.SEED||1), Y0=+(process.env.Y0||0);
let r0=SEED*7919;const rnd=()=>(r0=(r0*16807)%2147483647)/2147483647;
const UP=process.env.UP; const kf=st=>UP? st.off[1]+0.6*Math.abs(st.off[0]-(+(process.env.X0||0))) : -dir*st.off[0]+YP*Math.abs(st.off[1]-Y0);
process.env.NOFUT='1';
const same=(a,b)=>a.pose===b.pose&&a.moved[0]===b.moved[0]&&hyp(a.holds[a.moved[0]][0]-b.holds[b.moved[0]][0],a.holds[a.moved[0]][1]-b.holds[b.moved[0]][1])<1;
let n=0; const open=[{st:{...s.st,past:[]},add:[]}]; const seen=new Set([key(s.st)]); let best=open[0]; const t=Date.now();
while(open.length&&n<NODES){ open.sort((a,b)=>kf(a.st)-kf(b.st)+(rnd()-.5)*6); const cur=open.shift(); n++;
 if(kf(cur.st)<kf(best.st)) best=cur; if(UP? -cur.st.off[1]>=GOAL : dir*cur.st.off[0]>=GOAL){best=cur;break}
 const W=base.concat(cur.add); C.setFixed(false); const g=C.steps({...cur.st,past:[]},W); C.setFixed(true);
 const R=C.reachable({...cur.st,past:[]},W);
 const kids=[];
 for(const c of R) kids.push({c,add:cur.add});
 for(const c of g){ const nh=[]; let ok=true; for(const m of c.moved){const h=c.holds[m]; if(!W.some(q=>hyp(q[0]-h[0],q[1]-h[1])<1)){ if(!W.every(q=>FARS(q[0]-h[0],q[1]-h[1])>=1)) ok=false; nh.push(h)}} if(!ok||!nh.length) continue;
  const add=cur.add.concat(nh.map(h=>{const q=[h[0],h[1]]; q.s=1; return q})); const W2=base.concat(add);
  const R2=C.reachable({...cur.st,past:[]},W2); const hit=R2.find(x=>x.moved[0]===c.moved[0]&&hyp(x.holds[x.moved[0]][0]-c.holds[c.moved[0]][0],x.holds[x.moved[0]][1]-c.holds[c.moved[0]][1])<1); if(!hit) continue;
  kids.push({c:hit,add}) }
 for(const {c,add} of kids){ const st=C.advance(cur.st,c); st.past=[]; st.hist=[st.pose]; const k=key(st); if(seen.has(k)) continue; seen.add(k); open.push({st,add}) }
 if(open.length>CAP){open.sort((a,b)=>kf(a.st)-kf(b.st)); open.length=CAP}
 if(n%100===0) console.error(n,open.length,Math.round(dir*best.st.off[0]),Math.round(best.st.off[1]),Date.now()-t) }
console.log(JSON.stringify({dir,n,ms:Date.now()-t,off:best.st.off,holds:best.add.length}));
fs.writeFileSync('/tmp/spine/r3_'+(process.env.TAG||(dir<0?'L':'R'))+'_'+SEED+'.json',JSON.stringify({off:best.st.off,add:best.add.map(h=>[h[0],h[1]]),end:best.st}));
