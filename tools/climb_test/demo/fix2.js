// 발목이 길게 늘어나는 자세(n>10)와 게임에서 못 고르는 수를 빼고, 게임 수만으로 원래 길에 다시 붙인다
const dir='/home/claude/hires', fs=require('fs'), hyp=Math.hypot;
const NC=require('/home/claude/headless/node_modules/@napi-rs/canvas'); const {createCanvas,loadImage}=NC; global.Image=NC.Image; global.CLIMB_MKCANVAS=(w,h)=>createCanvas(w,h);
global.CLIMB_DATA=require(dir+'/data_node.js'); const D=CLIMB_DATA, C=require(dir+'/climb.js'), Dr=require(dir+'/draw.js');
const DEMO=JSON.parse(fs.readFileSync('/tmp/demo/demo3.json'));
const LABS={'무릎 올리기':['base','leg4','leg5','leg6'],'한 발 서기':['base','leg1','leg2','leg1h','leg2h'],'스테밍':['base','stem','stemh']};
const key=s=>s.pose+'|'+s.holds.map(h=>h?Math.round(h[0])+','+Math.round(h[1]):'-').join(';');
(async()=>{ const img={pose:{},holds:[],holdTop:D.holdTop}; img.wall=await loadImage(fs.readFileSync('/tmp/wall_src.txt','utf8'));
 for(const [i,u] of D.holds.entries()) img.holds[i]=await loadImage(u); for(const k in D.img) img.pose[k]=await loadImage(D.img[k]);
 C.setFixed(true); const cv=createCanvas(Dr.W,Dr.H), g=cv.getContext('2d');
 const N=(s,W)=>{ C.ensureKey(s.pose); global.CLIMB_DBG=[]; Dr.draw(g,{st:s,wall:W,cand:[],cam:[s.off[0]+Dr.PEL[0],s.off[1]+Dr.PEL[1]]},img,100000); const n=Math.max(0,...global.CLIMB_DBG.map(q=>q.n)); global.CLIMB_DBG=null; return n };
 { const s=DEMO[0].seq[0]; C.ensureKey(s.pose); Dr.draw(g,{st:s,wall:[],cand:[],cam:[0,0]},img,100000); await new Promise(r=>setTimeout(r,300)) }
 for(const d of DEMO){ const W=d.wall.map(h=>{const c=[h[0],h[1]]; c.s=1; return c}); const labs=LABS[d.name.split('로 ')[0]];
  let st={pose:d.seq[0].pose,off:d.seq[0].off,holds:d.seq[0].holds,hist:[d.seq[0].pose],past:[]}; const seq=[d.seq[0]]; let i=0, why='';
  while(i+1<d.seq.length){ const b=d.seq[i+1]; const hit=C.reachable(st,W).find(c=>c.pose===b.pose&&c.holds.every((h,k)=>(!h&&!b.holds[k])||(h&&b.holds[k]&&hyp(h[0]-b.holds[k][0],h[1]-b.holds[k][1])<1)));
   if(hit){ const s2=C.advance(st,hit); if(N(s2,W)<=10){ st=s2; seq.push({pose:hit.pose,off:hit.off,holds:hit.holds}); i++; continue } }
   const later=new Map(); for(let j=i+2;j<d.seq.length;j++) if(N(d.seq[j],W)<=10) later.set(key(d.seq[j]),j);
   let fr=[{st,path:[]}], found=null; const vis=new Set([key(st)]);
   for(let dep=0;dep<5&&!found;dep++){ const nf=[]; for(const n of fr){ for(const c of C.reachable(n.st,W)){ if(!labs.includes(C.label(c.pose)||'')) continue; const s2=C.advance(n.st,c), k=key(s2); if(vis.has(k)) continue; vis.add(k); if(N(s2,W)>10) continue; const p=n.path.concat([c]); if(later.has(k)){ found={p,j:later.get(k)}; break } nf.push({st:s2,path:p}) } if(found) break } fr=nf.slice(0,1500) }
   if(!found){ why='stuck at '+i; break }
   for(const c of found.p){ st=C.advance(st,c); seq.push({pose:c.pose,off:c.off,holds:c.holds}) } i=found.j }
  d.seq=seq; const used=new Set(); for(const s of seq) for(const h of s.holds) if(h) used.add(Math.round(h[0])+','+Math.round(h[1]));
  const labsN={}; for(const p of seq){ const l=C.label(p.pose); labsN[l]=(labsN[l]||0)+1 }
  console.log(d.btn,why,'moves',seq.length-1,'dx',Math.round(seq.at(-1).off[0]-seq[0].off[0]),JSON.stringify(labsN)) }
 fs.writeFileSync('/tmp/demo/demo4.json',JSON.stringify(DEMO)) })();
