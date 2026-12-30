// 되돌아오는 길: 한쪽으로만 이어진 덩어리 B의 자리에서 시작해, 덩어리 A의 자리에 닿을 때까지 홀드를 놓는다 (그 수가 실제로 나오고, 몸 둘레 못 고르는 홀드 T개 이하)
global.CLIMB_DATA=require("/home/claude/hires/data_node.js");const C=require("/home/claude/hires/climb.js");
const fs=require('fs'),hyp=Math.hypot; const FARS=(dx,dy)=>hyp(dx/22,dy/16); process.env.NOFUT='1';
const [wF,gF,cF,oF]=process.argv.slice(2); const base=JSON.parse(fs.readFileSync(wF)).map(h=>{const c=[h[0],h[1]]; c.s=1; return c}); const g=JSON.parse(fs.readFileSync(gF)); const cs=JSON.parse(fs.readFileSync(cF));
const A=new Set(cs[+process.env.CA]), B=new Set(cs[+process.env.CB]); const T=+(process.env.T||10), NODES=+(process.env.NODES||1500), CAP=300; let r0=(+(process.env.SEED||1))*7919; const rnd=()=>(r0=(r0*16807)%2147483647)/2147483647;
const bkey=st=>st.pose.split('~')[0]+'#'+st.holds.map(h=>h?h[0]+','+h[1]:'-').join('|'); const skey=st=>st.pose+'|'+st.holds.map(h=>h?Math.round(h[0]/3)+','+Math.round(h[1]/3):'-').join('|');
const stOf=k=>({pose:g[k].pose,off:g[k].off,holds:k.split('#').pop().split('|').map(s=>s==='-'?null:s.split(',').map(Number)),hist:[g[k].pose],past:[]});
// 목표: A→B로 넘어오는 수의 출발 자리들 (A 쪽 이음새)
const tgt=[]; for(const k of A) for(const e of g[k].nb||[]) if(B.has(e.k)) tgt.push(g[k].off); const Bj=[]; for(const k of A) for(const e of g[k].nb||[]) if(B.has(e.k)) Bj.push(e.k);
if(process.env.TGTALL){ tgt.length=0; for(const k of A) tgt.push(g[k].off) } const dT=st=>{ let m=1e9; for(const o of tgt){ const d=hyp(st.off[0]-o[0],st.off[1]-o[1]); if(d<m) m=d } return m };
const R=(st,W)=>C.reachable({...st,past:[]},W);
function dirty(st,W,rr){ const r=rr||R(st,W); const tg=new Set(); for(const q of r) for(const m of q.moved) tg.add(q.holds[m][0]+','+q.holds[m][1]); const held=new Set(st.holds.filter(Boolean).map(h=>h[0]+','+h[1])); const cx=st.off[0]+100, cy=st.off[1]+90; let n=0; for(const h of W) if(Math.abs(h[0]-cx)<85&&Math.abs(h[1]-cy)<105){ const k=h[0]+','+h[1]; if(!held.has(k)&&!tg.has(k)) n++ } return n }
// 시작: 이음새 B 쪽 자리들 + 그 둘레 B 자리
const starts=process.env.TGTALL? [...B] : [...B].filter(k=>tgt.some(o=>hyp(g[k].off[0]-o[0],g[k].off[1]-o[1])<+(process.env.RAD||60))); console.error('starts',starts.length,'targets',tgt.length);
const open=starts.map(k=>({st:stOf(k),add:[]})); const seen=new Set(open.map(o=>skey(o.st))); let n=0, best=null; const t=Date.now();
while(open.length&&n<NODES){ open.sort((a,b)=>dT(a.st)+a.add.length*8-dT(b.st)-b.add.length*8+(rnd()-.5)*6); const cur=open.shift(); n++;
 if(A.has(bkey(cur.st))){ best=cur; break }
 C.ensureKey(cur.st.pose); const W=base.concat(cur.add); C.setFixed(false); const gg=C.steps({...cur.st,past:[]},W); C.setFixed(true);
 const kids=[]; for(const c of R(cur.st,W)) kids.push({c,add:cur.add});
 for(const c of gg){ const nh=[]; let ok=true; for(const m of c.moved){const h=c.holds[m]; if(!W.some(q=>hyp(q[0]-h[0],q[1]-h[1])<1)){ if(!W.every(q=>FARS(q[0]-h[0],q[1]-h[1])>=1)) ok=false; nh.push(h)}} if(!ok||!nh.length) continue;
  const add=cur.add.concat(nh.map(h=>{const q=[h[0],h[1]]; q.s=1; return q})); const W2=base.concat(add);
  const R2=R(cur.st,W2); const hit=R2.find(x=>x.moved[0]===c.moved[0]&&hyp(x.holds[x.moved[0]][0]-c.holds[c.moved[0]][0],x.holds[x.moved[0]][1]-c.holds[c.moved[0]][1])<1); if(!hit) continue;
  if(dirty(cur.st,W2,R2)>T) continue; kids.push({c:hit,add}) }
 for(const {c,add} of kids){ const st=C.advance(cur.st,c); st.past=[]; st.hist=[st.pose]; const k=skey(st); if(seen.has(k)) continue; seen.add(k); open.push({st,add}) }
 if(open.length>CAP){open.sort((a,b)=>dT(a.st)-dT(b.st)); open.length=CAP}
 if(n%50===0) console.error(n,open.length,Math.round(Math.min(...open.map(o=>dT(o.st)))),Date.now()-t) }
if(best){ fs.writeFileSync(oF,JSON.stringify(base.concat(best.add).map(h=>[h[0],h[1],1]))); console.log('joined, added',best.add.length,'n',n) } else console.log('no join, n',n);
