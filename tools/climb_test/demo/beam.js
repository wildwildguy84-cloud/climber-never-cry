const dir='/home/claude/hires', fs=require('fs'), hyp=Math.hypot;
const NC=require('/home/claude/headless/node_modules/@napi-rs/canvas'); const {createCanvas,loadImage}=NC; global.Image=NC.Image; global.CLIMB_MKCANVAS=(w,h)=>createCanvas(w,h);
global.CLIMB_DATA=require(dir+'/data_node.js'); const D=CLIMB_DATA, C=require(dir+'/climb.js'), Dr=require(dir+'/draw.js');
const DEMO=JSON.parse(fs.readFileSync('/tmp/demo/demo2.json')), which=+process.argv[2], BW=+(process.env.BW||60), DEP=+(process.env.DEP||40);
const LABS={'무릎 올리기':['base','leg4','leg5','leg6'],'한 발 서기':['base','leg1','leg2','leg1h','leg2h'],'스테밍':['base','stem','stemh']};
const key=s=>s.pose+'|'+s.holds.map(h=>h?Math.round(h[0])+','+Math.round(h[1]):'-').join(';');
(async()=>{ const img={pose:{},holds:[],holdTop:D.holdTop}; img.wall=await loadImage(fs.readFileSync('/tmp/wall_src.txt','utf8'));
 for(const [i,u] of D.holds.entries()) img.holds[i]=await loadImage(u); for(const k in D.img) img.pose[k]=await loadImage(D.img[k]);
 C.setFixed(true); const cv=createCanvas(Dr.W,Dr.H), g=cv.getContext('2d'); const nc=new Map();
 const N=(s)=>{ const k=key(s); if(nc.has(k)) return nc.get(k); C.ensureKey(s.pose); global.CLIMB_DBG=[]; Dr.draw(g,{st:s,wall:[],cand:[],cam:[s.off[0]+Dr.PEL[0],s.off[1]+Dr.PEL[1]]},img,100000); const n=Math.max(0,...global.CLIMB_DBG.map(q=>q.n)); global.CLIMB_DBG=null; nc.set(k,n); return n };
 { const s=DEMO[0].seq[0]; C.ensureKey(s.pose); Dr.draw(g,{st:s,wall:[],cand:[],cam:[0,0]},img,100000); await new Promise(r=>setTimeout(r,300)) }
 const d=DEMO[which]; const W=d.wall.map(h=>{const c=[h[0],h[1]]; c.s=1; return c}); const nm=d.name.split('로 ')[0], dr=d.name.includes('왼쪽')?-1:1, labs=LABS[nm], tech=labs.slice(1);
 const s0={pose:d.seq[0].pose,off:d.seq[0].off,holds:d.seq[0].holds,hist:[d.seq[0].pose],past:[]}; const x0=s0.off[0];
 let beam=[{st:s0,path:[],t:0}]; const vis=new Set([key(s0)]); let best=null;
 const sc=n=>dr*(n.st.off[0]-x0)+6*Math.min(n.t,8)-0.3*Math.abs(n.st.off[1]-s0.off[1]);
 for(let dep=0;dep<DEP;dep++){ const nb=[]; for(const n of beam) for(const c of C.reachable(n.st,W)){ const l=C.label(c.pose)||''; if(!labs.includes(l)) continue; const s2=C.advance(n.st,c), k=key(s2); if(vis.has(k)) continue; vis.add(k); if(N(s2)>10) continue; nb.push({st:s2,path:n.path.concat([c]),t:n.t+(tech.includes(l)?1:0)}) }
  if(!nb.length) break; nb.sort((a,b)=>sc(b)-sc(a)); beam=nb.slice(0,BW); for(const n of beam) if(n.t>=3&&(!best||dr*(n.st.off[0]-x0)>dr*(best.st.off[0]-x0))) best=n }
 if(!best){ console.log(d.btn,'none'); return }
 const seq=[d.seq[0]].concat(best.path.map(c=>({pose:c.pose,off:c.off,holds:c.holds}))); const labsN={}; for(const p of seq){ const l=C.label(p.pose); labsN[l]=(labsN[l]||0)+1 }
 console.log(d.btn,'moves',seq.length-1,'dx',Math.round(best.st.off[0]-x0),'dy',Math.round(best.st.off[1]-s0.off[1]),JSON.stringify(labsN));
 fs.writeFileSync('/tmp/demo/beam_'+which+'.json',JSON.stringify(seq)) })();
