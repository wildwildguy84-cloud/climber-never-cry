global.CLIMB_DATA=require("/home/claude/hires/data_node.js");const C=require("/home/claude/hires/climb.js");
const S={};
function travStep(st, c) { const me = C.travInfo(st), n = C.travInfo(C.advance(st, c)); if (!me || !n) return null; return { l: me[0] > 0 && n[0] >= 0 && n[0] < me[0], r: me[1] > 0 && n[1] >= 0 && n[1] < me[1] } }
function travCand(st, r) { if (!C.travInfo(st)) return r; const f = r.filter(c => { const k = travStep(st, c); return k && (S.dir < 0 ? k.l : S.dir > 0 ? k.r : (k.l || k.r)) }); return f.length ? f : r }
const out=[];
for(const [pol,want,seed] of [['far',-1,1],['far',1,1],['rand',0,3],['rand',0,5],['rand',0,8],['rand',0,13],['near',-1,2],['near',1,2]]){ let r0=seed; const rnd=()=>(r0=(r0*16807)%2147483647)/2147483647;
 const s=C.start(); C.setFixed(true); let st=s.st; S.dir=0; let fb=0, res='';
 for(let i=0;i<200;i++){ const R0=C.reachable(st,s.wall); const cand=travCand(st,R0); if(cand===R0&&R0.length&&C.travInfo(st)) {} if(!cand.length){res='stuck@'+i;break}
  const e=C.travInfo(st); if(!e) fb++;
  const d=want||S.dir||(rnd()<.5?-1:1); const by=c=>d*c.holds[c.moved[0]][0];
  const c= pol==='far'? cand.slice().sort((a,b)=>by(b)-by(a))[0] : pol==='near'? cand.slice().sort((a,b)=>by(a)-by(b))[0] : cand[Math.floor(rnd()*cand.length)];
  if(!S.dir){ const k=travStep(st,c); if(k&&k.l!==k.r) S.dir=k.l?-1:1 }
  st=C.advance(st,c); const e2=C.travInfo(st); if(e2&&(e2[0]===0||e2[1]===0)){ res=(e2[0]===0?'L':'R')+' end @'+(i+1)+' x'+Math.round(st.off[0]); break } }
 out.push(pol+want+':'+(res||'no end x'+Math.round(st.off[0]))+' nofb'+fb) }
console.log(out.join(' | '));
