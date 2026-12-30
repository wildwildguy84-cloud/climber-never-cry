// 벽 전체를 미리 따라가 본다: 출발 자리에서 누를 수 있는 수로 갈 수 있는 자리를 모두 (일꾼 4개)
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads'); const fs=require('fs');
if(!isMainThread){ process.env.NOFUT='1'; global.CLIMB_DATA=require("/home/claude/hires/data_node.js"); const C=require("/home/claude/hires/climb.js");
 const W=JSON.parse(fs.readFileSync(workerData.wall)).map(h=>{const c=[h[0],h[1]]; if(h[2]) c.s=1; return c}); C.setFixed(true);
 parentPort.on('message', sts=>{ const out=[]; for(const st of sts){ const r=C.reachable({pose:st.pose,off:st.off,holds:st.holds,hist:[st.pose],past:[]},W); out.push(r.map(c=>({pose:c.pose,off:c.off,holds:c.holds,m:c.moved[0],h:c.holds[c.moved[0]]}))) } parentPort.postMessage(out) }); return }
const wall=process.argv[2], outf=process.argv[3], MAX=+(process.env.MAX||60000);
const key=st=>st.pose.split('~')[0]+'#'+st.holds.map(h=>h?h[0]+','+h[1]:'-').join('|');
global.CLIMB_DATA=require("/home/claude/hires/data_node.js"); process.env.NOFUT='1'; const C=require("/home/claude/hires/climb.js"); const s=C.start();
const nodes=new Map(), q=[]; const add=st=>{ const k=key(st); if(!nodes.has(k)){ nodes.set(k,{st:{pose:st.pose,off:st.off,holds:st.holds},nb:null}); q.push(k) } return k };
add(s.st); let qi=0; const ws=[...Array(4)].map(()=>new Worker(__filename,{workerData:{wall}})); const t0=Date.now(); let busy=0;
function pump(){ while(busy<ws.length && qi<q.length && nodes.size<MAX){ const batch=q.slice(qi,qi+20); qi+=batch.length; const w=ws.find(w=>!w.busy); w.busy=true; busy++;
  w.once('message', res=>{ w.busy=false; busy--; batch.forEach((k,i)=>{ nodes.get(k).nb=res[i].map(c=>({k:add(c),m:c.m,h:c.h})) }); if(nodes.size%2000<25) console.error(nodes.size,qi,Math.round((Date.now()-t0)/1000)+'s'); pump() }); w.postMessage(batch.map(k=>nodes.get(k).st)) }
 if(busy===0){ const o={}; for(const [k,v] of nodes) o[k]={off:v.st.off,pose:v.st.pose,nb:v.nb}; fs.writeFileSync(outf,JSON.stringify(o)); console.log('nodes',nodes.size,'expanded',qi,'s',Math.round((Date.now()-t0)/1000)); process.exit(0) } }
pump();
