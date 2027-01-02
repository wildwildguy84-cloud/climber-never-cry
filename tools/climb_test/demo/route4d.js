// 깨끗한 길: 새 홀드는 (1) 그 수가 실제로 나오고 (2) 되돌아가는 수가 있고 (3) 지나온 자리들에서 '닿는 곳에 있는데 못 고르는 홀드'가 T개 이하일 때만 깐다
global.CLIMB_DATA=require("/home/claude/hires/data_node.js");const C=require("/home/claude/hires/climb.js");
const fs=require('fs'),hyp=Math.hypot; const FARS=(dx,dy)=>hyp(dx/22,dy/16);
const s=C.start(); let base=process.env.BASE? JSON.parse(fs.readFileSync(process.env.BASE)).map(h=>{const c=[h[0],h[1]]; c.s=1; return c}) : s.st.holds.map(h=>h.slice());
const key=st=>st.pose+'|'+st.holds.map(h=>h?Math.round(h[0]/3)+','+Math.round(h[1]/3):'-').join('|');
const dir=+process.env.DIR||0, GOAL=+(process.env.GOAL||400), NODES=+(process.env.NODES||3000), CAP=+(process.env.CAP||300), SEED=+(process.env.SEED||1), T=+(process.env.T||6), UP=process.env.UP;
let r0=SEED*7919;const rnd=()=>(r0=(r0*16807)%2147483647)/2147483647;
const kf=st=>UP? st.off[1]+0.6*Math.abs(st.off[0]-(+(process.env.X0||0))) : -dir*st.off[0]+(+(process.env.YP||0.8))*Math.abs(st.off[1]);
process.env.NOFUT='1';
const R=(st,W)=>C.reachable({...st,past:[]},W);
function dirty(st,W,rr){ const r=rr||R(st,W); const tg=new Set(); for(const q of r) for(const m of q.moved) tg.add(q.holds[m][0]+','+q.holds[m][1]); const held=new Set(st.holds.filter(Boolean).map(h=>h[0]+','+h[1])); const cx=st.off[0]+100, cy=st.off[1]+90; let n=0; for(const h of W) if(Math.abs(h[0]-cx)<85&&Math.abs(h[1]-cy)<105){ const k=h[0]+','+h[1]; if(!held.has(k)&&!tg.has(k)) n++ } return n }
const back=(r,prev,strict)=>r.some(q=>(!process.env.STRICT||!strict||q.pose.split('~')[0]===prev.pose.split('~')[0])&&q.holds.every((h,i)=>(!h&&!prev.holds[i])||(h&&prev.holds[i]&&hyp(h[0]-prev.holds[i][0],h[1]-prev.holds[i][1])<1)));
let n=0; const st0=process.env.STARTF? (()=>{ const o=JSON.parse(fs.readFileSync(process.env.STARTF))[+(process.env.SI||0)]; C.ensureKey(o.pose); return {pose:o.pose,off:o.off,holds:o.holds,hist:[o.pose],past:[]} })() : {...s.st,past:[]}; const open=[{st:st0,add:[],path:[st0]}]; const seen=new Set([key(st0)]); let best=open[0]; const t=Date.now();
while(open.length&&n<NODES){ open.sort((a,b)=>kf(a.st)-kf(b.st)+(rnd()-.5)*6); const cur=open.shift(); n++;
 if(kf(cur.st)<kf(best.st)) best=cur; if(UP? -cur.st.off[1]>=GOAL : dir*cur.st.off[0]>=GOAL){best=cur;break}
 const W=base.concat(cur.add); C.setFixed(false); const g=C.steps({...cur.st,past:[]},W); C.setFixed(true);
 const LABS=process.env.LABS?process.env.LABS.split(','):null; const PRE=process.env.POSERE?new RegExp(process.env.POSERE):null; const labOk=c=>(!LABS||LABS.includes(C.label(c.pose)||''))&&(!PRE||PRE.test(c.pose));
 const mono=c=>{ if(!labOk(c)) return false; if(!process.env.MONO) return true; const m=c.moved[0], dx=c.holds[m][0]-cur.st.holds[m][0], dy=c.holds[m][1]-cur.st.holds[m][1]; return UP? (dy<=-10&&Math.abs(dx)<=Math.abs(dy)*(+(process.env.MK||1.2))) : (process.env.SM==="2"? dir*dx>=-12 : (dir*dx>12 || (Math.abs(dx)<=12&&Math.abs(dy)<=12))) };
 const kids=[]; for(const c of R(cur.st,W)) if(mono(c)) kids.push({c,add:cur.add});
 for(const c of g){ const nh=[]; let ok=true; for(const m of c.moved){const h=c.holds[m]; if(!W.some(q=>hyp(q[0]-h[0],q[1]-h[1])<1)){ if(!W.every(q=>FARS(q[0]-h[0],q[1]-h[1])>=1)) ok=false; nh.push(h)}} if(!ok||!nh.length) continue;
  if(!labOk(c)) continue;
  if(process.env.MONO){ const m=c.moved[0], dx=c.holds[m][0]-cur.st.holds[m][0], dy=c.holds[m][1]-cur.st.holds[m][1]; if(UP? !(dy<=-10&&Math.abs(dx)<=Math.abs(dy)*(+(process.env.MK||1.2))) : !(process.env.SM==="2"? dir*dx>=-12 : (dir*dx>12 || (Math.abs(dx)<=12&&Math.abs(dy)<=12)))) continue }   // 12-31 눈에 보이는 쪽으로만: 위 길은 손발이 위로, 옆 길은 그쪽 옆으로 가는 홀드만 놓는다
  const add=cur.add.concat(nh.map(h=>{const q=[h[0],h[1]]; q.s=1; return q})); const W2=base.concat(add);
  const R2=R(cur.st,W2); const hit=R2.find(x=>x.moved[0]===c.moved[0]&&hyp(x.holds[x.moved[0]][0]-c.holds[c.moved[0]][0],x.holds[x.moved[0]][1]-c.holds[c.moved[0]][1])<1); if(!hit) continue;
  const ns=C.advance(cur.st,hit); ns.past=[]; ns.hist=[ns.pose]; if(seen.has(key(ns))) continue;
  if(dirty(cur.st,W2,R2)>T) continue; const rN=R(ns,W2); if(!process.env.NOBACK && !back(rN,cur.st,cur.path.length>1||!!process.env.STARTF)) continue; if(dirty(ns,W2,rN)>T) continue;
  if(process.env.PATHCHK) { let ok2=true; for(const p of cur.path.slice(-3,-1)) if(dirty(p,W2)>T){ok2=false;break} if(!ok2) continue }
  kids.push({c:hit,add}) }
 for(const {c,add} of kids){ const st=C.advance(cur.st,c); st.past=[]; st.hist=[st.pose]; const k=key(st); if(seen.has(k)) continue; seen.add(k); open.push({st,add,path:process.env.FULLPATH?cur.path.concat([st]):cur.path.slice(-5).concat([st])}) }
 if(open.length>CAP){open.sort((a,b)=>kf(a.st)-kf(b.st)); open.length=CAP}
 if(n%20===0) fs.writeFileSync('/tmp/spine/v2/r4_'+(process.env.TAG||'X')+'_'+SEED+'.json',JSON.stringify({off:best.st.off,add:best.add.map(h=>[h[0],h[1]]),partial:1,path:best.path.map(p=>({pose:p.pose,off:p.off,holds:p.holds}))}));
 if(n%20===0) console.error(n,open.length,Math.round(UP?-best.st.off[1]:dir*best.st.off[0]),best.add.length,Date.now()-t) }
console.log(JSON.stringify({dir,n,ms:Date.now()-t,off:best.st.off,holds:best.add.length}));
fs.writeFileSync('/tmp/spine/v2/r4_'+(process.env.TAG||'X')+'_'+SEED+'.json',JSON.stringify({off:best.st.off,add:best.add.map(h=>[h[0],h[1]]),path:best.path.map(p=>({pose:p.pose,off:p.off,holds:p.holds}))}));
