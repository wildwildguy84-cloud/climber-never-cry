const dir='/home/claude/hires', fs=require('fs');
const NC=require('/home/claude/headless/node_modules/@napi-rs/canvas'); const {createCanvas,loadImage}=NC; global.Image=NC.Image; global.CLIMB_MKCANVAS=(w,h)=>createCanvas(w,h);
global.CLIMB_DATA=require(dir+'/data_node.js'); const D=CLIMB_DATA, C=require(dir+'/climb.js'), Dr=require(dir+'/draw.js');
(async()=>{ const img={pose:{},holds:[],holdTop:D.holdTop}; img.wall=await loadImage(fs.readFileSync('/tmp/wall_src.txt','utf8'));
 for(const [i,u] of D.holds.entries()) img.holds[i]=await loadImage(u); for(const k in D.img) img.pose[k]=await loadImage(D.img[k]);
 const cv=createCanvas(Dr.W,Dr.H), g=cv.getContext('2d'); const P=JSON.parse(fs.readFileSync(process.argv[2])).path;
 C.ensureKey(P[0].pose); Dr.draw(g,{st:P[0],wall:[],cand:[],cam:[0,0]},img,100000); await new Promise(r=>setTimeout(r,300));
 console.log(P.map((s,i)=>{ C.ensureKey(s.pose); global.CLIMB_DBG=[]; Dr.draw(g,{st:s,wall:[],cand:[],cam:[s.off[0]+Dr.PEL[0],s.off[1]+Dr.PEL[1]]},img,100000); const q=global.CLIMB_DBG.map(d=>'m'+d.m+'n'+d.n).join(','); global.CLIMB_DBG=null; return i+' '+s.pose+' '+q+' feet '+[1,3].map(m=>s.holds[m]?Math.round(s.holds[m][0]-s.off[0])+','+Math.round(s.holds[m][1]-s.off[1]):'-').join(' ') }).join('\n')) })();
