global.CLIMB_DATA=require("/home/claude/hires/data_node.js");const C=require("/home/claude/hires/climb.js");
const L=JSON.parse(require('fs').readFileSync(process.env.RL||'/tmp/work/route_L_2_0.6.json')), R=JSON.parse(require('fs').readFileSync(process.env.RR||'/tmp/work/route_R_2_0.6.json'));
const s=C.start(); let wall=s.wall.map(h=>h.slice());
const add=(hs)=>{for(const h of hs) if(!wall.some(q=>Math.hypot(q[0]-h[0],q[1]-h[1])<1)) wall.push(h.slice())}; add(L.add); add(R.add);
C.setFixed(true);
function play(w,dir){ let st=s.st,best=0; const seen=new Set(); for(let i=0;i<220;i++){ const r=C.reachable(st,w); if(!r.length)break; r.sort((a,b)=>dir*(b.off[0]-a.off[0])); let c=r.find(c=>!seen.has(c.pose+c.off+c.holds))||r[0]; seen.add(c.pose+c.off+c.holds); st=C.advance(st,c); best=Math.max(best,dir*st.off[0]); if(best>=420) break } return best }
const ok=w=>play(w,-1)>=420&&play(w,1)>=420;
const ovl=w=>{const p=[];for(let i=0;i<w.length;i++)for(let j=i+1;j<w.length;j++){const a=w[i],b=w[j]; if(C.FAR(a[0]-b[0],a[1]-b[1])<1) p.push([i,j])}return p};
const skip=new Set(); for(let it=0;it<12;it++){ const p=ovl(wall).filter(([i,j])=>!skip.has(wall[i]+'|'+wall[j])); if(!p.length) break; const [i,j]=p[0]; const a=wall[i],b=wall[j]; const d=Math.hypot(a[0]-b[0],a[1]-b[1]); let done=false;
  const tries=[]; if(d<=12) tries.push(()=>{const w=wall.filter((h,k)=>k!==i&&k!==j); w.push([Math.round((a[0]+b[0])),Math.round((a[1]+b[1]))].map(v=>v/2)); return w});
  tries.push(()=>wall.filter((h,k)=>k!==j), ()=>wall.filter((h,k)=>k!==i));
  for(const t of tries){ const w=t(); if(ok(w)){ wall=w; done=true; break } }
  console.log('pair',a,b,'d',d.toFixed(1),done?'fixed':'kept'); if(!done){ skip.add(a+'|'+b) } }
console.log('holds',wall.length,'overlaps',ovl(wall).length,'L',play(wall,-1),'R',play(wall,1));
require('fs').writeFileSync(process.env.OUT||'/tmp/work/sidewall.json',JSON.stringify({holds:wall.map(h=>[h[0],h[1]])}));
