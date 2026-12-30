// 사람처럼 눌러 보기: 화면과 같은 규칙 (막다른 곳 표로 거른 수만, 방금 뗀 홀드 제한 없음)
global.CLIMB_DATA=require("/home/claude/hires/data_node.js"); const C=require("/home/claude/hires/climb.js");
const W=require(process.env.TRAVWALL).map(h=>{const c=[h[0],h[1]]; if(h[2]) c.s=1; return c});
const s=C.start(); C.setFixed(true); const plans=JSON.parse(process.argv[2]||'[["L",80],["R",160],["U",80],["rand",80]]');
let st=s.st, r0=+(process.env.SEED||3); const rnd=()=>(r0=(r0*16807)%2147483647)/2147483647; const T=[]; let empty=0, fb=0, moves=0; const N=[];
const ext={minx:0,maxx:0,miny:0};
for(const [mode,n] of plans){ for(let i=0;i<n;i++){ const t=Date.now(); const R0=C.reachable({...st,past:[]},W); const d0=C.travDist(st.holds); const f=R0.filter(c=>{ if(!C.inScc(c.holds)) return false; if(!d0) return true; const d1=C.travDist(c.holds); if(!d1) return false; c.go=[0,1,2].map(k=>d0[k]>0&&d1[k]>=0&&d1[k]<d0[k]); const m=c.moved[0], dx=c.holds[m][0]-st.holds[m][0], dy=c.holds[m][1]-st.holds[m][1]; const k=(Math.abs(dx)>=Math.abs(dy))?(dx<-10?0:dx>10?1:-1):(dy<-10?2:-1); return k<0||d0[k]<=0||c.go.some(Boolean) });
  if(!R0.length){ empty++; break } let cand=f; if(!f.length){ fb++; cand=R0 } N.push(cand.length);
  const hx=c=>c.holds[c.moved[0]][0], hy=c=>c.holds[c.moved[0]][1]; let c;
  if(mode==='L') c= rnd()<.7? cand.slice().sort((a,b)=>hx(a)-hx(b))[0] : cand[Math.floor(rnd()*cand.length)];
  else if(mode==='R') c= rnd()<.7? cand.slice().sort((a,b)=>hx(b)-hx(a))[0] : cand[Math.floor(rnd()*cand.length)];
  else if(mode==='U') c= rnd()<.7? cand.slice().sort((a,b)=>hy(a)-hy(b))[0] : cand[Math.floor(rnd()*cand.length)];
  else if(mode==='BL') c= cand.slice().sort((a,b)=>a.off[0]-b.off[0])[0]; else if(mode==='BR') c= cand.slice().sort((a,b)=>b.off[0]-a.off[0])[0]; else if(mode==='BU') c= cand.slice().sort((a,b)=>a.off[1]-b.off[1])[0];
  else if(mode==='TL'||mode==='TR'||mode==='TU'){ const d=mode==='TL'?[-1,0]:mode==='TR'?[1,0]:[0,-1]; const pr=x=>{ const m=x.moved[0], o=st.holds[m], h=x.holds[m]; return (h[0]-o[0])*d[0]+(h[1]-o[1])*d[1] }; const back=x=>{ const m=x.moved[0], o=st.holds[m]; return -(o[0]*d[0]+o[1]*d[1]) };
   const cls=x=>{const m=x.moved[0],dx=x.holds[m][0]-st.holds[m][0],dy=x.holds[m][1]-st.holds[m][1]; return (Math.abs(dx)>=Math.abs(dy))?(dx<-10?'TL':dx>10?'TR':''):(dy<-10?'TU':'')}; const fw=cand.filter(x=>cls(x)===mode); c= fw.length? (rnd()<.6? fw.slice().sort((a,b)=>back(b)-back(a))[0] : fw[Math.floor(rnd()*fw.length)]) : cand[Math.floor(rnd()*cand.length)] }
  else if(mode==='AL'||mode==='AR'||mode==='AU'){ const k={AL:0,AR:1,AU:2}[mode]; const a=cand.filter(x=>x.go&&x.go[k]); c=(a.length?a:cand)[Math.floor(rnd()*(a.length?a:cand).length)] }
  else c=cand[Math.floor(rnd()*cand.length)];
  st=C.advance(st,c); moves++; ext.minx=Math.min(ext.minx,st.off[0]); ext.maxx=Math.max(ext.maxx,st.off[0]); ext.miny=Math.min(ext.miny,st.off[1]) }
 console.log(mode,'now',st.off.map(Math.round).join(','),'inScc',C.inScc(st.holds)) }
T.sort((a,b)=>a-b); N.sort((a,b)=>a-b); console.log('moves',moves,'empty',empty,'fallback',fb,'ms med',T[T.length>>1],'p90',T[Math.floor(T.length*.9)],'max',T[T.length-1],'choices med',N[N.length>>1],'min',N[0],'ext',JSON.stringify(ext));
