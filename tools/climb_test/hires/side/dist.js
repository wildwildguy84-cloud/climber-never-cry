const g=require('/tmp/band/graph.json'); const K=Object.keys(g); const xs=K.map(k=>g[k].off[0]); const mn=Math.min(...xs), mx=Math.max(...xs);
console.log('x range',mn,mx);
const rev={}; for(const k of K){ for(const n of g[k].nb||[]) (rev[n]=rev[n]||[]).push(k) }
function bfs(goal){ const d={}; const q=K.filter(goal); for(const k of q) d[k]=0; for(let i=0;i<q.length;i++){ for(const p of rev[q[i]]||[]) if(d[p]===undefined){d[p]=d[q[i]]+1;q.push(p)} } return d }
const dL=bfs(k=>g[k].off[0]<=mn+15), dR=bfs(k=>g[k].off[0]>=mx-15);
let noL=0,noR=0,unexp=0; for(const k of K){ if(dL[k]===undefined)noL++; if(dR[k]===undefined)noR++; if(!g[k].nb)unexp++ }
console.log('nodes',K.length,'noL',noL,'noR',noR,'unexpanded',unexp,'start dL',dL[K[0]],'dR',dR[K[0]]);
// 가는 수 고르기: 한 자리에서 왼쪽 끝이나 오른쪽 끝에 가까워지는 수 몇 개?
const cnt={}; for(const k of K){ const n=(g[k].nb||[]).filter(x=>(dL[x]!==undefined&&dL[x]<dL[k])||(dR[x]!==undefined&&dR[x]<dR[k])).length; cnt[n]=(cnt[n]||0)+1 } console.log('progress moves per state',cnt);
const all={}; for(const k of K){ const n=(g[k].nb||[]).length; all[n]=(all[n]||0)+1 } console.log('all moves per state',all);
require('fs').writeFileSync('/tmp/band/dist.json',JSON.stringify({dL,dR}));
