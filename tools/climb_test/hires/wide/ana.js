const g=require(process.argv[2]); const K=Object.keys(g); const xs=K.map(k=>g[k].off[0]), ys=K.map(k=>g[k].off[1]);
console.log('nodes',K.length,'x',Math.min(...xs),Math.max(...xs),'y',Math.min(...ys),Math.max(...ys));
// 강하게 이어진 덩어리 (출발 자리에서 갔다가 돌아올 수 있는 자리)
const start=K[0]; const fw=new Set([start]); let q=[start]; while(q.length){ const k=q.pop(); for(const e of g[k].nb||[]) if(!fw.has(e.k)){fw.add(e.k); q.push(e.k)} }
const rev={}; for(const k of K) for(const e of g[k].nb||[]) (rev[e.k]=rev[e.k]||[]).push(k);
const bw=new Set([start]); q=[start]; while(q.length){ const k=q.pop(); for(const p of rev[k]||[]) if(!bw.has(p)){bw.add(p); q.push(p)} }
const scc=K.filter(k=>fw.has(k)&&bw.has(k)); const sx=scc.map(k=>g[k].off[0]), sy=scc.map(k=>g[k].off[1]);
console.log('scc',scc.length,'x',Math.min(...sx),Math.max(...sx),'y',Math.min(...sy),Math.max(...sy));
const S=new Set(scc); const deg={}; for(const k of scc){ const d=new Set((g[k].nb||[]).filter(e=>S.has(e.k)).map(e=>e.m+':'+e.h)).size; deg[d]=(deg[d]||0)+1 } console.log('choices in scc',JSON.stringify(deg));
const unexp=K.filter(k=>!g[k].nb).length; console.log('unexpanded',unexp);
if(process.argv[3]) require('fs').writeFileSync(process.argv[3],JSON.stringify(scc));
