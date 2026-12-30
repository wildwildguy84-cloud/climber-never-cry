// 손발 닿는 곳(몸 둘레)에 있는데 고를 수 없는 홀드가 화면에 몇 개인가
global.CLIMB_DATA=require('/home/claude/hires/data_node.js'); const C=require('/home/claude/hires/climb.js'); const s=C.start(); C.setFixed(true); const W=s.wall; let st=s.st; let r0=7; const rnd=()=>(r0=(r0*16807)%2147483647)/2147483647; const A=[],B=[],V=[];
for(let i=0;i<120;i++){ const c=C.reachable({...st,past:[]},W).filter(c=>C.inScc(c.holds,c.pose)); if(!c.length) break; const tg=new Set(); for(const q of c) for(const m of q.moved) tg.add(q.holds[m][0]+','+q.holds[m][1]); const held=new Set(st.holds.filter(Boolean).map(h=>h[0]+','+h[1]));
 const cx=st.off[0]+100, cy=st.off[1]+90; const near=W.filter(h=>Math.abs(h[0]-cx)<85&&Math.abs(h[1]-cy)<105&&!held.has(h[0]+','+h[1])); A.push(near.length); B.push(near.filter(h=>tg.has(h[0]+','+h[1])).length);
 V.push(W.filter(h=>Math.abs(h[0]-cx)<97&&h[1]>cy-210+90&&h[1]<cy+140+90-90).length); st=C.advance(st,c[Math.floor(rnd()*c.length)]) }
const med=a=>a.slice().sort((x,y)=>x-y)[a.length>>1]; console.log('holds',W.length,'near(med)',med(A),'pickable near(med)',med(B),'not pickable near(med)',med(A.map((a,i)=>a-B[i])),'screen holds(med)',med(V));
