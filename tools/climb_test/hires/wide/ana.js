const g=require(process.argv[2]); const K=Object.keys(g); const xs=K.map(k=>g[k].off[0]), ys=K.map(k=>g[k].off[1]);
console.log('nodes',K.length,'x',Math.min(...xs),Math.max(...xs),'y',Math.min(...ys),Math.max(...ys));
// 강하게 이어진 덩어리 (출발 자리에서 갔다가 돌아올 수 있는 자리)
const start=K[0]; const fw=new Set([start]); let q=[start]; while(q.length){ const k=q.pop(); for(const e of g[k].nb||[]) if(!fw.has(e.k)){fw.add(e.k); q.push(e.k)} }
const rev={}; for(const k of K) for(const e of g[k].nb||[]) (rev[e.k]=rev[e.k]||[]).push(k);
const bw=new Set([start]); q=[start]; while(q.length){ const k=q.pop(); for(const p of rev[k]||[]) if(!bw.has(p)){bw.add(p); q.push(p)} }
let scc=K.filter(k=>fw.has(k)&&bw.has(k));
if(scc.length<50){ // 출발 자세로는 돌아오지 않을 수 있다 (자세까지 따지면): 출발에서 갈 수 있는 곳 중 가장 큰 덩어리
 const idx={},low={},on=new Set(),st=[]; let n=0; const comps=[]; const F=[...fw];
 for(const r of F){ if(idx[r]!==undefined) continue; const cs=[[r,0]]; idx[r]=low[r]=n++; st.push(r); on.add(r);
  while(cs.length){ const top=cs[cs.length-1]; const v=top[0]; const nb=(g[v].nb||[]); if(top[1]<nb.length){ const w=nb[top[1]++].k; if(!g[w]) continue; if(idx[w]===undefined){ idx[w]=low[w]=n++; st.push(w); on.add(w); cs.push([w,0]) } else if(on.has(w)) low[v]=Math.min(low[v],idx[w]) }
   else { cs.pop(); if(cs.length){ const u=cs[cs.length-1][0]; low[u]=Math.min(low[u],low[v]) } if(low[v]===idx[v]){ const c=[]; let w; do{ w=st.pop(); on.delete(w); c.push(w) }while(w!==v); comps.push(c) } } } }
 comps.sort((a,b)=>b.length-a.length); for(const c of comps.slice(0,5)){ const x=c.map(k=>g[k].off[0]),y=c.map(k=>g[k].off[1]); console.log(" comp",c.length,Math.min(...x),Math.max(...x),Math.min(...y)) } scc=comps[0]; if(process.env.COMPS) require("fs").writeFileSync(process.env.COMPS,JSON.stringify(comps.slice(0,4))) } const sx=scc.map(k=>g[k].off[0]), sy=scc.map(k=>g[k].off[1]);
console.log('scc',scc.length,'x',Math.min(...sx),Math.max(...sx),'y',Math.min(...sy),Math.max(...sy));
const S=new Set(scc); const deg={}; for(const k of scc){ const d=new Set((g[k].nb||[]).filter(e=>S.has(e.k)).map(e=>e.m+':'+e.h)).size; deg[d]=(deg[d]||0)+1 } console.log('choices in scc',JSON.stringify(deg));
const unexp=K.filter(k=>!g[k].nb).length; console.log('unexpanded',unexp);
if(process.argv[3]) require('fs').writeFileSync(process.argv[3],JSON.stringify(scc));
