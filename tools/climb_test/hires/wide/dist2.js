// 끝까지 남은 수: 왼쪽 끝·오른쪽 끝·꼭대기까지 (출발 덩어리 안에서). 표: 잡은 홀드 넷 → [왼, 오, 위]
global.CLIMB_DATA=require("/home/claude/hires/data_node.js"); const C=require("/home/claude/hires/climb.js"); const fs=require('fs');
const g=JSON.parse(fs.readFileSync(process.argv[2])); const scc=new Set(JSON.parse(fs.readFileSync(process.argv[3])));
const K=[...scc]; const xs=K.map(k=>g[k].off[0]), ys=K.map(k=>g[k].off[1]); const mnx=Math.min(...xs), mxx=Math.max(...xs), mny=Math.min(...ys);
const rev={}; for(const k of K) for(const e of g[k].nb||[]) if(scc.has(e.k)) (rev[e.k]=rev[e.k]||[]).push(k);
function bfs(goal){ const d={}; const q=K.filter(goal); for(const k of q) d[k]=0; for(let i=0;i<q.length;i++) for(const p of rev[q[i]]||[]) if(d[p]===undefined){ d[p]=d[q[i]]+1; q.push(p) } return d }
const dL=bfs(k=>g[k].off[0]<=mnx+25), dR=bfs(k=>g[k].off[0]>=mxx-25), dU=bfs(k=>g[k].off[1]<=mny+25);
const parts=[]; let miss=0; for(const k of K){ if(dL[k]===undefined||dR[k]===undefined||dU[k]===undefined) miss++; parts.push(C.holdsKey(k.split('|').map(s=>s==='-'?null:s.split(',').map(Number)))+':'+[dL[k],dR[k],dU[k]].map(v=>v===undefined?'':v.toString(36)).join('.')) }
fs.writeFileSync(process.argv[4],parts.join(',')); console.log('states',K.length,'miss',miss,'x',mnx,mxx,'top',mny,'start d',dL[K.find(k=>g[k].off[0]===0&&g[k].off[1]===0)],'bytes',parts.join(',').length);
