const fs=require('fs'); const NC=require('/home/claude/headless/node_modules/@napi-rs/canvas'); const {createCanvas,loadImage}=NC; global.Image=NC.Image; global.CLIMB_MKCANVAS=(w,h)=>createCanvas(w,h);
global.CLIMB_DATA=require('/home/claude/hires/data_node.js'); const D=CLIMB_DATA, C=require('/home/claude/hires/climb.js'), Dr=require('/home/claude/hires/draw.js');
const rows=JSON.parse(process.argv[2]); const AN=[-18,-12,-6,0,6,12,18]; const CW=200, CH=200;
(async()=>{ const img={pose:{},holds:[],holdTop:D.holdTop}; img.wall=await loadImage(fs.readFileSync('/tmp/wall_src.txt','utf8'));
 for(const [i,u] of D.holds.entries()) img.holds[i]=await loadImage(u);
 const big=createCanvas(AN.length*CW, rows.length*CH); const bg=big.getContext('2d');
 for(const [r,[k,m]] of rows.entries()){ if(!img.pose[k]) img.pose[k]=await loadImage(D.img[k]);
  for(const [j,a] of AN.entries()){ const key=C.bent(k, m===1?a:0, m===3?a:0); if(!key) continue; const Q=C.P[key];
   const holds=Q.tips.map((t,i)=>t? [t[0],t[1]] : null); const st={pose:key,off:[0,0],holds};
   const cv=createCanvas(Dr.W,Dr.H); const S={st,wall:holds.filter(Boolean),cand:[],cam:[C.P[k].tips[m][0], C.P[k].tips[m][1]-25]}; Dr.draw(cv.getContext('2d'),S,img,1e6);
   bg.imageSmoothingEnabled=false; bg.drawImage(cv, Dr.W/2-CW/2, Dr.H*0.6-CH/2, CW, CH, j*CW, r*CH, CW, CH) } }
 fs.writeFileSync(process.argv[3], big.toBuffer('image/png')); console.log('ok') })();
