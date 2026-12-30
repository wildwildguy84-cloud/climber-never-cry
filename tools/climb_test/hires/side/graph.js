global.CLIMB_DATA=require("/home/claude/hires/data_node.js");const C=require("/home/claude/hires/climb.js");
const fs=require('fs'); const s=C.start(); C.setFixed(true);
const key=st=>st.pose+'|'+st.holds.map(h=>h?h[0]+','+h[1]:'-').join('|');
const nodes=new Map(); const q=[s.st]; nodes.set(key(s.st),{st:s.st,nb:null}); const t=Date.now(); let i=0;
while(i<q.length && nodes.size<+(process.env.MAX||20000)){ const st=q[i++]; const r=C.reachable(st,s.wall); const nb=[];
 for(const c of r){ const n=C.advance(st,c); n.hist=[n.pose]; n.past=[]; const k=key(n); nb.push(k); if(!nodes.has(k)){nodes.set(k,{st:n,nb:null}); q.push(n)} }
 nodes.get(key(st)).nb=nb; if(i%200===0) console.error(i,nodes.size,Date.now()-t) }
console.log('expanded',i,'nodes',nodes.size,'ms',Date.now()-t);
const out={}; for(const [k,v] of nodes) out[k]={nb:v.nb,off:v.st.off}; fs.writeFileSync('/tmp/band/graph.json',JSON.stringify(out));
