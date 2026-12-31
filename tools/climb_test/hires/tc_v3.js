// 12-31 보이는 쪽 = 실제로 가는 쪽 (tc_v) + 어느 끝으로 가는 수가 그쪽으로 보이는 게 하나도 없으면, 그 끝에 실제로 가까워지는 수를 보여 준다 (끝마다 갈 수 있는 수가 늘 하나는 보이게)
const C=require('/home/claude/hires/climb.js');
module.exports=function(st,r){ const f=r.filter(c=>C.inScc(c.holds,c.pose)); const d0=C.travDist(st.holds,st.pose); if(!d0) return f;
 const vis=c=>{ const m=c.moved[0],dx=c.holds[m][0]-st.holds[m][0],dy=c.holds[m][1]-st.holds[m][1]; const ks=[]; if(Math.abs(dx)>=Math.abs(dy)){ if(dx<-12) ks.push(0); if(dx>12) ks.push(1) } else { if(dy<-12) ks.push(2); if(dy>12) ks.push(3) } return ks };
 for(const c of f){ const d1=C.travDist(c.holds,c.pose); c.go=d1?[0,1,2,3].map(k=>d0[k]>0&&d1[k]>=0&&d1[k]<d0[k]):[false,false,false,false]; c.ks=vis(c) }
 const show=new Set(f.filter(c=>c.ks.length?c.ks.some(k=>c.go[k]):c.go.some(Boolean)));
 for(let k=0;k<4;k++){ if(d0[k]<=0) continue; const p=f.filter(c=>c.go[k]); if(p.length&&!p.some(c=>show.has(c)&&c.ks.includes(k))) for(const c of p) show.add(c) }
 const g=f.filter(c=>show.has(c)); return g.length?g:f }
