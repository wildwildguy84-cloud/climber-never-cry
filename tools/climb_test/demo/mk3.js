// 길 파일 → 게임 수로 맞추고 발목 n>10 자세 빼고 원래 길에 다시 붙임. node mk.js out.json name:dir:file ...
const dir='/home/claude/hires', fs=require('fs'), hyp=Math.hypot;
const NC=require('/home/claude/headless/node_modules/@napi-rs/canvas'); const {createCanvas,loadImage}=NC; global.Image=NC.Image; global.CLIMB_MKCANVAS=(w,h)=>createCanvas(w,h);
global.CLIMB_DATA=require(dir+'/data_node.js'); const D=CLIMB_DATA, C=require(dir+'/climb.js'), Dr=require(dir+'/draw.js');
const base=JSON.parse(fs.readFileSync(process.env.BASEF||'/tmp/spine/v2/demo_base2.json')).map(h=>[h[0],h[1]]);
const PRE=new RegExp(process.env.POSERE||'.'), out=process.argv[2], jobs=process.argv.slice(3).map(a=>a.split(':'));
const key=s=>s.pose+'|'+s.holds.map(h=>h?Math.round(h[0])+','+Math.round(h[1]):'-').join(';');
(async()=>{ const img={pose:{},holds:[],holdTop:D.holdTop}; img.wall=await loadImage(fs.readFileSync('/tmp/wall_src.txt','utf8'));
 for(const [i,u] of D.holds.entries()) img.holds[i]=await loadImage(u); for(const k in D.img) img.pose[k]=await loadImage(D.img[k]);
 C.setFixed(true); const cv=createCanvas(Dr.W,Dr.H), g=cv.getContext('2d'); const nc=new Map();
 const N=s=>{ const k=key(s); if(nc.has(k)) return nc.get(k); C.ensureKey(s.pose); global.CLIMB_DBG=[]; Dr.draw(g,{st:s,wall:[],cand:[],cam:[s.off[0]+Dr.PEL[0],s.off[1]+Dr.PEL[1]]},img,100000); const n=Math.max(0,...global.CLIMB_DBG.map(q=>q.n)); global.CLIMB_DBG=null; nc.set(k,n); return n };
 let warmed=false; const R=[];
 for(const [name,dr,file] of jobs){ const o=JSON.parse(fs.readFileSync(file)); const wall=base.concat(o.add||[]); const W=wall.map(h=>{const c=[h[0],h[1]]; c.s=1; return c});
  if(!warmed){ const s=o.path[0]; C.ensureKey(s.pose); Dr.draw(g,{st:s,wall:[],cand:[],cam:[0,0]},img,100000); await new Promise(r=>setTimeout(r,300)); warmed=true }
  const P=o.path; let st={pose:P[0].pose,off:P[0].off,holds:P[0].holds,hist:[P[0].pose],past:[]}; const seq=[P[0]]; let i=0, why='';
  const ok=s=>PRE.test(s.pose)&&N(s)<=10;
  while(i+1<P.length){ const b=P[i+1]; const hit=C.reachable(st,W).find(c=>c.pose===b.pose&&c.holds.every((h,k)=>(!h&&!b.holds[k])||(h&&b.holds[k]&&hyp(h[0]-b.holds[k][0],h[1]-b.holds[k][1])<1)));
   if(hit){ const s2=C.advance(st,hit); if(ok(s2)){ st=s2; seq.push({pose:hit.pose,off:hit.off,holds:hit.holds}); i++; continue } }
   const later=new Map(); for(let j=i+2;j<P.length;j++) if(ok(P[j])) later.set(key(P[j]),j);
   let fr=[{st,path:[]}], found=null; const vis=new Set([key(st)]);
   for(let dep=0;dep<+(process.env.DEP||7)&&!found;dep++){ const nf=[]; for(const n of fr){ for(const c of C.reachable(n.st,W)){ const s2=C.advance(n.st,c), k=key(s2); if(vis.has(k)) continue; vis.add(k); if(!ok(s2)) continue; const p=n.path.concat([c]); if(later.has(k)){ found={p,j:later.get(k)}; break } nf.push({st:s2,path:p}) } if(found) break } fr=nf.slice(0,+(process.env.BW||3000)) }
   if(!found){ why='stuck at '+i+'/'+(P.length-1); break }
   for(const c of found.p){ st=C.advance(st,c); seq.push({pose:c.pose,off:c.off,holds:c.holds}) } i=found.j }
  const used=new Set(); for(const s of seq) for(const h of s.holds) if(h) used.add(Math.round(h[0])+','+Math.round(h[1]));
  const labs={}; for(const p of seq){ const l=p.pose.split(/[-+~]/)[0]; labs[l]=(labs[l]||0)+1 }
  console.log(name,dr,why,'moves',seq.length-1,'dx',Math.round(seq.at(-1).off[0]-seq[0].off[0]),JSON.stringify(labs));
  R.push({btn:(dr<0?'◀ ':'')+name+(dr>0?' ▶':''), name:name+'로 '+(dr<0?'왼쪽':'오른쪽')+'으로', wall:wall.filter(h=>used.has(Math.round(h[0])+','+Math.round(h[1]))).map(h=>[h[0],h[1],1]), fullwall:wall.map(h=>[h[0],h[1],1]), seq}) }
 fs.writeFileSync(out,JSON.stringify(R)) })();
