const fs=require('fs'); const NC=require('/home/claude/headless/node_modules/@napi-rs/canvas'); const {createCanvas,loadImage}=NC; global.Image=NC.Image;
global.CLIMB_DATA=require('/home/claude/hires/data_node.js'); const D=CLIMB_DATA, C=require('/home/claude/hires/climb.js'), Dr=require('/home/claude/hires/draw.js');
const S0={dir:0};
function travStep(st, c) { const me = C.travInfo(st), n = C.travInfo(C.advance(st, c)); if (!me || !n) return null; return { l: me[0] > 0 && n[0] >= 0 && n[0] < me[0], r: me[1] > 0 && n[1] >= 0 && n[1] < me[1] } }
function travCand(st, r) { if (!C.travInfo(st)) return r; const f = r.filter(c => { const k = travStep(st, c); return k && (S0.dir < 0 ? k.l : S0.dir > 0 ? k.r : (k.l || k.r)) }); return f.length ? f : r }
(async()=>{ const img={pose:{},holds:[],holdTop:D.holdTop}; img.wall=await loadImage(fs.readFileSync('/tmp/wall_src.txt','utf8'));
 for(const [i,u] of D.holds.entries()) img.holds[i]=await loadImage(u); for(const k of C.KEYS) img.pose[k]=await loadImage(D.img[k]);
 const d=+process.env.D; const s=C.start(); C.setFixed(true); let st=s.st; const shots=[]; const at=(process.env.AT||'0,8,20,35,50').split(',').map(Number);
 for(let i=0;i<=Math.max(...at);i++){ const cand=travCand(st,C.reachable(st,s.wall));
  if(at.includes(i)){ const cv=createCanvas(Dr.W,Dr.H); const S={st,wall:s.wall,cand,cam:[st.off[0]+Dr.PEL[0],st.off[1]+Dr.PEL[1]]}; Dr.draw(cv.getContext('2d'),S,img,100000); shots.push(cv) }
  const by=c=>d*c.holds[c.moved[0]][0]; const c=cand.slice().sort((a,b)=>by(b)-by(a))[0]; if(!S0.dir){const k=travStep(st,c); if(k&&k.l!==k.r) S0.dir=k.l?-1:1} st=C.advance(st,c) }
 const big=createCanvas(shots.length*Dr.W,Dr.H); const b=big.getContext('2d'); shots.forEach((cv,i)=>b.drawImage(cv,i*Dr.W,0)); fs.writeFileSync('/tmp/band/shot_'+(d<0?'L':'R')+'.png',big.toBuffer('image/png')); console.log('ok') })();
