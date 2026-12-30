// 벽 채우기 3 (사람처럼 눌러 보니 왼쪽 홀드를 차례로 잡아도 제자리): 서는 자리마다 손이나 발 하나를 왼쪽·오른쪽·위로 뻗을 홀드가 꼭 있게.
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
 const dirOf=c=>{ const m=c.moved[0], o=st.holds[m], h=c.holds[m]; const dx=h[0]-o[0], dy=h[1]-o[1]; return [dx<-10?'L':dx>10?'R':'', dy<-10?'U':''] };
 const have=new Set(); for(const c of r) for(const d of dirOf(c)) if(d) have.add(d);
 const need=['L','R','U'].filter(d=>!have.has(d) && !(d==='L'&&st.off[0]<X0+60) && !(d==='R'&&st.off[0]>X1-160) && !(d==='U'&&st.off[1]<Y0+60));
 if(need.length || r.length<TGT){ C.setFixed(false); const gg=C.steps({...st,past:[]},W); C.setFixed(true);
  for(let i=gg.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1)); [gg[i],gg[j]]=[gg[j],gg[i]]}
  const want=new Set(need); let extra=Math.max(0,TGT-r.length);
  for(const c of gg){ const ds=dirOf(c).filter(Boolean); const useful=ds.some(d=>want.has(d)); if(!useful && extra<=0) continue; if(!useful && want.size) continue;
   const nh=[]; let ok=true; for(const m of c.moved){const h=c.holds[m]; if(!W.some(q=>hyp(q[0]-h[0],q[1]-h[1])<1)){ if(!okNew(h)) ok=false; nh.push(h)}} if(!ok||!nh.length) continue;
   const add=nh.map(h=>{const q=[h[0],h[1]]; q.s=1; return q}); for(const q of add) W.push(q);
   const r2=C.reachable(st,W); if(!r2.some(x=>x.moved[0]===c.moved[0]&&hyp(x.holds[x.moved[0]][0]-c.holds[c.moved[0]][0],x.holds[x.moved[0]][1]-c.holds[c.moved[0]][1])<1)){ W.splice(W.length-add.length,add.length); continue }
   added+=add.length; r=r2; if(useful) for(const d of ds) want.delete(d); else extra--; if(!want.size && extra<=0) break } }
 for(const c of r){ const a=C.advance(st,c); a.past=[]; a.hist=[a.pose]; const k=hk(a); if(!seen.has(k)){ seen.add(k); Q.push({st:a,k,vis:0,pri:15}) } }
 if(it%250===0){ console.error(it,'holds',W.length,'added',added,'Q',Q.length,Math.round((Date.now()-t0)/1000)+'s'); fs.writeFileSync(process.env.OUT,JSON.stringify(W.map(h=>[h[0],h[1],h.s?1:0]))) } }
fs.writeFileSync(process.env.OUT,JSON.stringify(W.map(h=>[h[0],h[1],h.s?1:0]))); console.log('done holds',W.length,'added',added);
