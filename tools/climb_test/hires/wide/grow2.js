// 벽 채우기 2: 돌아올 수 없는 자리(출발 덩어리 밖)와 고를 수가 적은 자리부터, 손발 하나로 갈 수 있는 홀드를 늘린다
global.CLIMB_DATA=require("/home/claude/hires/data_node.js"); process.env.NOFUT='1'; const C=require("/home/claude/hires/climb.js");
const fs=require('fs'),hyp=Math.hypot; const FARS=(dx,dy)=>hyp(dx/22,dy/16);
const X0=-440,X1=550,Y0=-640,Y1=262, TGT=+(process.env.TGT||6), ITER=+(process.env.ITER||3000); let r0=+(process.env.SEED||1)*7919+1; const rnd=()=>(r0=(r0*16807)%2147483647)/2147483647;
const W=JSON.parse(fs.readFileSync(process.env.WALL)).map(h=>{const c=[h[0],h[1]]; if(h[2]) c.s=1; return c});
const g=JSON.parse(fs.readFileSync(process.env.GRAPH)); const scc=new Set(JSON.parse(fs.readFileSync(process.env.SCC)));
const hk=st=>st.holds.map(h=>h?h[0]+','+h[1]:'-').join('|');
const Q=[]; const seen=new Set();
for(const [k,v] of Object.entries(g)){ const holds=k.split('|').map(s=>s==='-'?null:s.split(',').map(Number)); const st={pose:v.pose,off:v.off,holds,hist:[v.pose],past:[]}; C.ensureKey(v.pose); const deg=(v.nb||[]).filter(e=>scc.has(e.k)).length;
 Q.push({st,k,vis:0,pri: scc.has(k)? Math.max(0,4-deg)*3 : 25 }); seen.add(k) }
const okNew=h=>h[0]>X0&&h[0]<X1&&h[1]>Y0&&h[1]<Y1&&W.every(q=>FARS(q[0]-h[0],q[1]-h[1])>=1);
let added=0; const t0=Date.now();
for(let it=0;it<ITER;it++){ let best=null,bs=-1e9; for(let j=0;j<30;j++){ const n=Q[Math.floor(rnd()*Q.length)]; const sc=n.pri-n.vis*6+rnd()*4; if(sc>bs){bs=sc;best=n} }
 const n=best; n.vis++; const st=n.st; C.setFixed(true); let r=C.reachable(st,W);
 if(r.length<TGT){ C.setFixed(false); const gg=C.steps({...st,past:[]},W); C.setFixed(true);
  for(let i=gg.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1)); [gg[i],gg[j]]=[gg[j],gg[i]]}
  // 되돌아오는 쪽(출발 덩어리 안 자리와 홀드가 많이 겹치는 쪽)을 먼저
  let need=TGT-r.length;
  for(const c of gg){ if(need<=0) break; const nh=[]; let ok=true; for(const m of c.moved){const h=c.holds[m]; if(!W.some(q=>hyp(q[0]-h[0],q[1]-h[1])<1)){ if(!okNew(h)) ok=false; nh.push(h)}} if(!ok||!nh.length) continue;
   const add=nh.map(h=>{const q=[h[0],h[1]]; q.s=1; return q}); for(const q of add) W.push(q);
   const r2=C.reachable(st,W); if(!r2.some(x=>x.moved[0]===c.moved[0]&&hyp(x.holds[x.moved[0]][0]-c.holds[c.moved[0]][0],x.holds[x.moved[0]][1]-c.holds[c.moved[0]][1])<1)){ W.splice(W.length-add.length,add.length); continue }
   added+=add.length; need--; r=r2 } }
 for(const c of r){ const a=C.advance(st,c); a.past=[]; a.hist=[a.pose]; const k=hk(a); if(!seen.has(k)){ seen.add(k); Q.push({st:a,k,vis:0,pri:15}) } }
 if(it%250===0){ console.error(it,'holds',W.length,'added',added,'Q',Q.length,Math.round((Date.now()-t0)/1000)+'s'); fs.writeFileSync(process.env.OUT,JSON.stringify(W.map(h=>[h[0],h[1],h.s?1:0]))) } }
fs.writeFileSync(process.env.OUT,JSON.stringify(W.map(h=>[h[0],h[1],h.s?1:0]))); console.log('done holds',W.length,'added',added);
