// 한쪽으로만 이어진 두 덩어리(B→A 길이 없음)를 홀드 하나로 잇는다: B 쪽 자리에서 새 홀드를 놓아 2수 안에 A 자리로 갈 수 있게
process.env.NOFUT='1'; global.CLIMB_DATA=require("/home/claude/hires/data_node.js"); const C=require("/home/claude/hires/climb.js"); const fs=require('fs'),hyp=Math.hypot; const FARS=(dx,dy)=>hyp(dx/22,dy/16);
const [wF,gF,cF,oF]=process.argv.slice(2); const W=JSON.parse(fs.readFileSync(wF)).map(h=>{const c=[h[0],h[1]]; c.s=1; return c}); const g=JSON.parse(fs.readFileSync(gF)); const cs=JSON.parse(fs.readFileSync(cF));
const A=new Set(cs[+(process.env.CA||0)]), B=new Set(cs[+(process.env.CB||1)]); const key=st=>st.pose.split('~')[0]+'#'+st.holds.map(h=>h?h[0]+','+h[1]:'-').join('|');
const stOf=k=>({pose:g[k].pose,off:g[k].off,holds:k.split('#').pop().split('|').map(s=>s==='-'?null:s.split(',').map(Number)),hist:[g[k].pose],past:[]});
// A로 넘어가는 B 자리 가까이 (A에서 B로 가는 수의 도착 자리 둘레)
const ab=[]; for(const k of A) for(const e of g[k].nb||[]) if(B.has(e.k)) ab.push(e.k); const cen=ab.map(k=>g[k].off);
const cand=[...B].filter(k=>cen.some(o=>hyp(g[k].off[0]-o[0],g[k].off[1]-o[1])<+(process.env.RAD||70))); console.error('B near junction',cand.length);
const inA=(st,Wx)=>{ for(const c of C.reachable({...st,past:[]},Wx)){ const a=C.advance(st,c); if(A.has(key(a))) return true } return false };
let found=null; for(const k of cand){ const st=stOf(k); C.ensureKey(st.pose); C.setFixed(false); const gg=C.steps({...st,past:[]},W); C.setFixed(true);
 for(const c of gg){ const nh=[]; let ok=true; for(const m of c.moved){const h=c.holds[m]; if(!W.some(q=>hyp(q[0]-h[0],q[1]-h[1])<1)){ if(!W.every(q=>FARS(q[0]-h[0],q[1]-h[1])>=1)) ok=false; nh.push(h)}} if(!ok||nh.length!==1) continue;
  const q=[nh[0][0],nh[0][1]]; q.s=1; const W2=W.concat([q]); const r=C.reachable({...st,past:[]},W2); const hit=r.find(x=>x.moved[0]===c.moved[0]&&hyp(x.holds[x.moved[0]][0]-q[0],x.holds[x.moved[0]][1]-q[1])<1); if(!hit) continue;
  const s1=C.advance(st,hit); s1.past=[]; s1.hist=[s1.pose]; if(A.has(key(s1))||inA(s1,W2)){ found=q; console.error('bridge from',g[k].pose,g[k].off,'hold',q); break } }
 if(found) break }
if(found){ W.push(found); fs.writeFileSync(oF,JSON.stringify(W.map(h=>[h[0],h[1],1]))); console.log('bridged',W.length) } else console.log('no bridge');
