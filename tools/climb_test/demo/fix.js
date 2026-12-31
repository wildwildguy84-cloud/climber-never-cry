// 게임에서 고를 수 없는 수가 나오면, 그 자리부터 게임 수(C.reachable)만으로 같은 방향·같은 동작 묶음으로 이어 간다
global.CLIMB_DATA=require('/home/claude/hires/data_node.js'); const C=require('/home/claude/hires/climb.js'); const fs=require('fs'),hyp=Math.hypot;
const D=JSON.parse(fs.readFileSync('/tmp/demo/demo.json')); C.setFixed(true);
const LABS={'무릎 올리기':['base','leg4','leg5','leg6'],'한 발 서기':['base','leg1','leg2','leg1h','leg2h'],'스테밍':['base','stem','stemh']};
const key=s=>s.pose+'|'+s.holds.map(h=>h?Math.round(h[0])+','+Math.round(h[1]):'-').join(';');
for(const d of D){ const W=d.wall.map(h=>{const c=[h[0],h[1]]; c.s=1; return c}); const nm=d.name.split('로 ')[0], dir=d.name.includes('왼쪽')?-1:1, labs=LABS[nm];
 const goal=d.seq.at(-1).off[0]; let st={pose:d.seq[0].pose,off:d.seq[0].off,holds:d.seq[0].holds,hist:[d.seq[0].pose],past:[]}; const seq=[d.seq[0]], seen=new Set([key(st)]); let i=0;
 while(i+1<d.seq.length){ const b=d.seq[i+1]; const r=C.reachable(st,W); const hit=r.find(c=>c.pose===b.pose&&c.holds.every((h,k)=>(!h&&!b.holds[k])||(h&&b.holds[k]&&hyp(h[0]-b.holds[k][0],h[1]-b.holds[k][1])<1)));
  if(hit){ st=C.advance(st,hit); seq.push({pose:hit.pose,off:hit.off,holds:hit.holds}); seen.add(key(st)); i++; continue }
  // 다시 원래 길 위의 뒤쪽 상태로 합류할 수 있는 짧은 게임 수 길 찾기 (BFS 4수)
  const later=new Map(); for(let j=i+1;j<d.seq.length;j++) later.set(key(d.seq[j]),j);
  let fr=[{st,path:[]}], found=null; const vis=new Set([key(st)]);
  for(let dep=0;dep<5&&!found;dep++){ const nf=[]; for(const n of fr){ for(const c of C.reachable(n.st,W)){ const l=C.label(c.pose)||''; if(!labs.includes(l)) continue; const s2=C.advance(n.st,c), k=key(s2); if(vis.has(k)) continue; vis.add(k); const p=n.path.concat([c]); if(later.has(k)){ found={p,j:later.get(k)}; break } nf.push({st:s2,path:p}) } if(found) break } fr=nf.slice(0,4000) }
  if(!found){ console.log(d.btn,'stuck at',i,'dx',Math.round(st.off[0]-d.seq[0].off[0])); break }
  for(const c of found.p){ st=C.advance(st,c); seq.push({pose:c.pose,off:c.off,holds:c.holds}) } i=found.j }
 d.seq=seq; const labsN={}; for(const p of seq){ const l=C.label(p.pose); labsN[l]=(labsN[l]||0)+1 }
 console.log(d.btn,'moves',seq.length-1,'dx',Math.round(seq.at(-1).off[0]-seq[0].off[0]),JSON.stringify(labsN)) }
fs.writeFileSync('/tmp/demo/demo2.json',JSON.stringify(D));
