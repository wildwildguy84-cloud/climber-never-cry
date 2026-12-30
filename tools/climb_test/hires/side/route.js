// 옆길 미리 찾기: 출발 자리에서 왼쪽·오른쪽으로 가는 길(홀드 목록)을 오래 찾아 둔다
global.CLIMB_DATA=require("/home/claude/hires/data_node.js");const C=require("/home/claude/hires/climb.js");
const s=C.start();C.setFixed(false); if(process.env.BASEWALL){ const bw=JSON.parse(require('fs').readFileSync(process.env.BASEWALL)).add.slice(0,+(process.env.PREFIX||9999)); for(const h of bw) if(!s.wall.some(q=>Math.hypot(q[0]-h[0],q[1]-h[1])<1)) s.wall.push(h) }
const key=(st)=>st.pose+'|'+st.holds.map(h=>h?Math.round(h[0]/4)+','+Math.round(h[1]/4):'-').join('|');
const dir=+process.env.DIR, GOAL=+(process.env.GOAL||450), NODES=+(process.env.NODES||4000), YP=+(process.env.YP||0.3), CAP=+(process.env.CAP||800), SEED=+(process.env.SEED||1);
let r0=SEED*7919;const rnd=()=>(r0=(r0*16807)%2147483647)/2147483647;
const kf=st=>-dir*st.off[0]+YP*Math.abs(st.off[1]+0) ;
let n=0; const open=[{st:s.st,add:[],path:[]}]; const seen=new Set([key(s.st)]); let best=null; const t=Date.now();
while(open.length&&n<NODES){ open.sort((a,b)=>kf(a.st)-kf(b.st)+ (rnd()-0.5)*4); const cur=open.shift(); n++;
 if(!best||kf(cur.st)<kf(best.st)) best=cur; if(dir*cur.st.off[0]>=GOAL) { best=cur; break }
 const wall=s.wall.concat(cur.add);
 for(const c of C.steps(cur.st,wall)){const st=C.advance(cur.st,c),k=key(st); if(seen.has(k))continue; seen.add(k); const add=cur.add.slice(); let bad=false; for(const m of c.moved){const h=c.holds[m]; if(!wall.some(q=>Math.hypot(q[0]-h[0],q[1]-h[1])<1)){ if(process.env.KEEPC && h[0]>+process.env.KX0 && h[0]<+process.env.KX1 && h[1]<+process.env.KY) bad=true; add.push(h)}} if(bad) continue; open.push({st,add,path:cur.path.concat([c.pose+':'+c.moved])})}
 if(open.length>CAP){open.sort((a,b)=>kf(a.st)-kf(b.st)); open.length=CAP}}
console.log(JSON.stringify({dir,n,ms:Date.now()-t,off:best.st.off,holds:best.add.length,len:best.path.length}));
require('fs').writeFileSync('/tmp/work/route_'+(dir<0?'L':'R')+'_'+SEED+'_'+YP+'.json',JSON.stringify({off:best.st.off,add:best.add,path:best.path}));
