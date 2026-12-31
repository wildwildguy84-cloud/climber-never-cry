const dir='/home/claude/hires', fs=require('fs'), hyp=Math.hypot;
const NC=require('/home/claude/headless/node_modules/@napi-rs/canvas'); const {createCanvas,loadImage}=NC; global.Image=NC.Image; global.CLIMB_MKCANVAS=(w,h)=>createCanvas(w,h);
global.CLIMB_DATA=require(dir+'/data_node.js'); const D=CLIMB_DATA, C=require(dir+'/climb.js'), Dr=require(dir+'/draw.js');
const DEMO=JSON.parse(fs.readFileSync('/tmp/demo/demo3.json')), which=+process.argv[2], from=+(process.argv[3]||0), cnt=+(process.argv[4]||6);
(async()=>{ const img={pose:{},holds:[],holdTop:D.holdTop}; img.wall=await loadImage(fs.readFileSync('/tmp/wall_src.txt','utf8'));
 for(const [i,u] of D.holds.entries()) img.holds[i]=await loadImage(u); for(const k in D.img) img.pose[k]=await loadImage(D.img[k]);
 C.setFixed(true); const d=DEMO[which]; for(const s of d.seq) C.ensureKey(s.pose); const W=d.wall.map(h=>{const c=[h[0],h[1]]; c.s=1; return c});
 let st={pose:d.seq[0].pose,off:d.seq[0].off,holds:d.seq[0].holds,hist:[d.seq[0].pose],past:[]};
 const warm=createCanvas(Dr.W,Dr.H); Dr.draw(warm.getContext('2d'),{st,wall:W,cand:[],cam:[0,0]},img,100000); await new Promise(r=>setTimeout(r,300));
 const rows=[], bad=[]; let frames=0;
 const render=(S,tag)=>{ global.CLIMB_DBG=[]; const cv=createCanvas(Dr.W,Dr.H); Dr.draw(cv.getContext('2d'),S,img,100000); for(const q of global.CLIMB_DBG) if(q.n>10||q.n<1) bad.push(tag+' '+q.pose+' n'+q.n); global.CLIMB_DBG=null; frames++; return cv };
 for(let i=0;i+1<d.seq.length;i++){ const b=d.seq[i+1]; const c=C.reachable(st,W).find(c=>c.pose===b.pose&&c.holds.every((h,k)=>(!h&&!b.holds[k])||(h&&b.holds[k]&&hyp(h[0]-b.holds[k][0],h[1]-b.holds[k][1])<1)));
  if(!c){ bad.push('illegal '+i); break }
  const fr=C.betweenFrames(st,c), st2=C.advance(st,c), cam=[c.off[0]+Dr.PEL[0],c.off[1]+Dr.PEL[1]-40];
  const seq=[['전',{st,wall:W,cand:[],cam}]];
  for(const f of fr){ const hs=st2.holds.slice(); if(f.free!=null) hs[f.free]=null; seq.push(['사이',{st:Object.assign({},st2,{pose:f.pose,off:f.off,holds:hs}),wall:W,cand:[],cam,snapOff:f.off}]) }
  if(!fr.length) for(const a of [0.5]) seq.push(['밀림',{st:st2,wall:W,cand:[],cam,tween:{from:st.off,to:c.off,a}}]);
  seq.push(['후',{st:st2,wall:W,cand:[],cam}]);
  const cvs=seq.map(([t,S])=>render(S,i+':'+t)); if(i>=from&&rows.length<cnt) rows.push([i,c.moved.join(''),cvs]); st=st2 }
 const cw=330,ch=470,cols=Math.max(...rows.map(r=>r[2].length),1); const big=createCanvas(cols*cw,rows.length*ch), g=big.getContext('2d'); g.imageSmoothingEnabled=false;
 rows.forEach(([i,m,cvs],r)=>{ cvs.forEach((cv,j)=>g.drawImage(cv,30,200,cw,ch,j*cw,r*ch,cw,ch)); g.fillStyle='#ff0'; g.font='bold 22px sans-serif'; g.fillText(i+' 손발'+m,6,r*ch+26) });
 fs.writeFileSync('/tmp/demo/shot_'+which+'_'+from+'.png',big.toBuffer('image/png'));
 console.log(d.btn,'moves',d.seq.length-1,'frames',frames,'bad',bad.length,bad.slice(0,5).join(' | ')) })();
