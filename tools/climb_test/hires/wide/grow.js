// 넓은 벽 깔기: 서 볼 수 있는 자리마다 손발 하나로 갈 수 있는 홀드가 여러 개 되게, 그 자리에서 자세 그림이 닿는 곳에만 홀드를 깐다
global.CLIMB_DATA=require("/home/claude/hires/data_node.js");const C=require("/home/claude/hires/climb.js");
const fs=require('fs'),hyp=Math.hypot; const FARS=(dx,dy)=>hyp(dx/22,dy/16);
const X0=+(process.env.X0||-430), X1=+(process.env.X1||540), Y0=+(process.env.Y0||-1250), Y1=+(process.env.Y1||262);
const TGT=+(process.env.TGT||5), ITER=+(process.env.ITER||3000), SEED=+(process.env.SEED||1), CELL=60;
let r0=SEED*7919+1; const rnd=()=>(r0=(r0*16807)%2147483647)/2147483647;
process.env.NOFUT='1';
const s0=C.start(); const W=process.env.SEED_WALL? JSON.parse(fs.readFileSync(process.env.SEED_WALL)).map(h=>{const c=[h[0],h[1]]; if(h[2]) c.s=1; return c}) : s0.st.holds.map(h=>h.slice());
const key=st=>st.pose+'|'+st.holds.map(h=>h?h[0]+','+h[1]:'-').join('|');
const Q=[], seen=new Map(), cov=new Map(); const ck=st=>Math.floor((st.off[0]+100)/CELL)+','+Math.floor((st.off[1]+100)/CELL);
function push(st){ const k=key(st); if(seen.has(k)) return; const n={st:{pose:st.pose,off:st.off,holds:st.holds,hist:st.hist,past:[]},k,vis:0}; seen.set(k,n); Q.push(n); const c=ck(st); cov.set(c,(cov.get(c)||0)+1) }
push(s0.st);
const okNew=h=>h[0]>X0&&h[0]<X1&&h[1]>Y0&&h[1]<Y1&&W.every(q=>FARS(q[0]-h[0],q[1]-h[1])>=1);
const t0=Date.now(); let added=0;
for(let it=0;it<ITER;it++){
 // 덜 가 본 칸에 있는 자리를 먼저 (옆·위로 고루 퍼지게)
 const DX=+(process.env.DIRX||0); let best=null,bs=1e9; for(let j=0;j<24;j++){ const n=Q[Math.floor(rnd()*Q.length)]; const sc=n.vis*3+(cov.get(ck(n.st))||0)+rnd()*2-(+(process.env.LAT||0))*Math.abs(n.st.off[0])+(+(process.env.UPP||0))*Math.max(0,-n.st.off[1]-150)-(DX? DX*n.st.off[0]*0.4 - n.vis*20 : 0)-(DX? 0: 0); if(sc<bs){bs=sc;best=n} }
 const n=best; n.vis++; const st=n.st;
 C.setFixed(true); let r=C.reachable(st,W);
 if(r.length<TGT){ C.setFixed(false); const g=C.steps({...st,past:[]},W).filter(c=>c.moved.every(m=>{const h=c.holds[m]; return W.some(q=>hyp(q[0]-h[0],q[1]-h[1])<1)||okNew(h)}));
  // 고르게: 손발마다, 방향마다 섞어서
  for(let i=g.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1)); [g[i],g[j]]=[g[j],g[i]]}
  const have=new Set(r.map(c=>c.moved[0])); let need=TGT-r.length;
  g.sort((a,b)=>(have.has(a.moved[0])?1:0)-(have.has(b.moved[0])?1:0)); if(DX) g.sort((a,b)=>DX*(b.holds[b.moved[0]][0]-a.holds[a.moved[0]][0])+(rnd()-.5)*10);
  for(const c of g){ if(need<=0) break; let ok=true; const nh=[]; for(const m of c.moved){const h=c.holds[m]; if(!W.some(q=>hyp(q[0]-h[0],q[1]-h[1])<1)){ if(!okNew(h)||nh.some(q=>FARS(q[0]-h[0],q[1]-h[1])<1)) ok=false; nh.push(h)}}
   if(!ok||!nh.length) continue; for(const h of nh){const q=[h[0],h[1]]; q.s=1; W.push(q); added++} need--; have.add(c.moved[0]) }
  C.setFixed(true); r=C.reachable(st,W) }
 for(const c of r){ const a=C.advance(st,c); push(a) }
 if(it%250===0){ const xs=Q.map(q=>q.st.off[0]), ys=Q.map(q=>q.st.off[1]); console.error(it,'holds',W.length,'states',Q.length,'x',Math.min(...xs)|0,Math.max(...xs)|0,'y',Math.min(...ys)|0,Math.max(...ys)|0,Math.round((Date.now()-t0)/1000)+'s'); fs.writeFileSync('/tmp/grow/wall_'+(process.env.OUT||SEED)+'.json',JSON.stringify(W.map(h=>[h[0],h[1]]))) }
}
fs.writeFileSync('/tmp/grow/wall_'+(process.env.OUT||SEED)+'.json',JSON.stringify(W.map(h=>[h[0],h[1]])));
console.log('done holds',W.length,'states',Q.length);
{ const qs=Q.map(n=>n.st).sort((a,b)=>(+(process.env.DIRX||-1))*(b.off[0]-a.off[0])); fs.writeFileSync('/tmp/grow/ext_'+(process.env.OUT||SEED)+'.json',JSON.stringify(qs.slice(0,10))) }
