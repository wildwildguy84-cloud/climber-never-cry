const fs=require('fs'); const NC=require('/home/claude/headless/node_modules/@napi-rs/canvas'); const {createCanvas,loadImage}=NC; global.Image=NC.Image; global.CLIMB_MKCANVAS=(w,h)=>createCanvas(w,h);
global.CLIMB_DATA=require('/home/claude/hires/data_node.js'); const D=CLIMB_DATA, C=require('/home/claude/hires/climb.js'), Dr=require('/home/claude/hires/draw.js');
(async()=>{ const img={pose:{},holds:[],holdTop:D.holdTop}; img.wall=createCanvas(8,8);
 for(const [i,u] of D.holds.entries()) img.holds[i]=await loadImage(u); for(const k of C.KEYS) img.pose[k]=await loadImage(D.img[k]);
 const s=C.start(); C.setFixed(false); const W=s.st.holds.map(h=>h.slice()); let all=[]; let st=s.st; let r0=7; const rnd=()=>(r0=(r0*16807)%2147483647)/2147483647;
 for(let i=0;i<25;i++){ const g=C.steps({...st,past:[]},W); if(!g.length) break; all=all.concat(g.filter(c=>c.moved[0]===1||c.moved[0]===3).map(c=>Object.assign(c,{from:st}))); const c=g[Math.floor(rnd()*g.length)]; for(const h of c.holds) if(h&&!W.some(q=>Math.hypot(q[0]-h[0],q[1]-h[1])<1)) W.push(h); st=C.advance(st,c) }
 const R=[]; for(const c of all.slice(0,+(process.env.N||12))){ const m=c.moved[0]; const st={pose:c.pose,off:c.off,holds:c.holds};
  // 신발만 / 홀드만 따로 그려 맞닿는지 잰다
  const cam=[c.off[0]+Dr.PEL[0],c.off[1]+Dr.PEL[1]];
  const a=createCanvas(Dr.W,Dr.H); Dr.draw(a.getContext('2d'),{st,wall:[],cand:[],cam},img,1e6);
  const b=createCanvas(Dr.W,Dr.H); Dr.draw(b.getContext('2d'),{st:{pose:'N-arm5-arm5',off:[9999,9999],holds:[null,null,null,null]},wall:[c.holds[m]],cand:[],cam},img,1e6);
  const A=a.getContext('2d').getImageData(0,0,Dr.W,Dr.H).data, B=b.getContext('2d').getImageData(0,0,Dr.W,Dr.H).data;
  // 홀드 픽셀이 있는 열마다: 홀드 맨 위 y, 그 열에서 사람(신발) 맨 아래 y (홀드 위쪽에서)
  let gaps=[]; for(let x=0;x<Dr.W;x++){ let ht=-1; for(let y=0;y<Dr.H;y++) if(B[(y*Dr.W+x)*4+3]>0){ht=y;break} if(ht<0) continue; let sb=-1; for(let y=ht-1;y>ht-60&&y>=0;y--) if(A[(y*Dr.W+x)*4+3]>0){sb=y;break} if(sb>=0) gaps.push(ht-sb-1) }
  const tr=gaps.filter(g=>g<=2).length/Math.max(1,gaps.length); R.push([c.pose,m,Math.round(tr*10)/10]) } const bent=R.filter(r=>/~/.test(r[0])), un=R.filter(r=>!/~/.test(r[0])); const hist=a=>{const o={}; for(const r of a) if(r[1]===1||r[1]===3) o[r[2]]=(o[r[2]]||0)+1; return JSON.stringify(o)}; console.log('unbent',hist(un),'bent',hist(bent)); for(const r of R) if(r[2]>=20) console.log(r.join(' ')) })();
