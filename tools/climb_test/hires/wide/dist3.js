// 출발에서 갈 수 있는 모든 자리 가운데 어느 끝(왼·오·위)에든 갈 수 있는 자리만 표에 (한쪽으로만 이어진 곳 포함)
global.CLIMB_DATA=require("/home/claude/hires/data_node.js"); const C=require("/home/claude/hires/climb.js"); const fs=require('fs');
const g=JSON.parse(fs.readFileSync(process.argv[2])); const K0=Object.keys(g); const start=K0[0]; const fw=new Set([start]); let q=[start]; while(q.length){ const k=q.pop(); for(const e of g[k].nb||[]) if(g[e.k]&&!fw.has(e.k)){fw.add(e.k); q.push(e.k)} }
const K=[...fw]; const xs=K.map(k=>g[k].off[0]), ys=K.map(k=>g[k].off[1]); const mnx=Math.min(...xs), mxx=Math.max(...xs), mny=Math.min(...ys);
const rev={}; for(const k of K) for(const e of g[k].nb||[]) if(fw.has(e.k)) (rev[e.k]=rev[e.k]||[]).push(k);
function bfs(goal){ const d={}; const q=K.filter(goal); for(const k of q) d[k]=0; for(let i=0;i<q.length;i++) for(const p of rev[q[i]]||[]) if(d[p]===undefined){ d[p]=d[q[i]]+1; q.push(p) } return d }
const dL=bfs(k=>g[k].off[0]<=mnx+25), dR=bfs(k=>g[k].off[0]>=mxx-25), dU=bfs(k=>g[k].off[1]<=mny+25);
const parts=[]; let dead=0; const keep=[]; for(const k of K){ if(dL[k]===undefined&&dR[k]===undefined&&dU[k]===undefined){dead++; continue} keep.push(k); parts.push(C.holdsKey(k.split('#')[1].split('|').map(s=>s==='-'?null:s.split(',').map(Number)),k.split('#')[0])+':'+[dL[k],dR[k],dU[k]].map(v=>v===undefined?'':v.toString(36)).join('.')) }
fs.writeFileSync(process.argv[3],parts.join(',')); if(process.argv[4]) fs.writeFileSync(process.argv[4],JSON.stringify(keep)); console.log('forward',K.length,'dead',dead,'x',mnx,mxx,'top',mny,'bytes',parts.join(',').length);
