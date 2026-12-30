global.CLIMB_DATA=require("/home/claude/hires/data_node.js");const C=require("/home/claude/hires/climb.js");
const fs=require('fs'); const w=JSON.parse(fs.readFileSync(process.env.SW)).holds; const s=C.start(); C.setFixed(true);
const out={holds:w}; const marks=JSON.parse(process.env.MARKS||'[120,440]');
for(const dir of [-1,1]){ let st=s.st,best=0; const seen=new Set(); let mi=0;
 for(let i=0;i<260 && mi<marks.length;i++){ const r=C.reachable(st,w); if(!r.length)break; r.sort((a,b)=>dir*(b.off[0]-a.off[0])); let c=r.find(c=>!seen.has(c.pose+c.off+c.holds))||r[0]; seen.add(c.pose+c.off+c.holds); st=C.advance(st,c);
  if(dir*st.off[0]>=marks[mi]){ out[(dir<0?'L':'R')+mi]={pose:st.pose,off:st.off,holds:st.holds}; console.log(dir,mi,st.pose,st.off); mi++ } } }
fs.writeFileSync('/tmp/work/sidewall_final.json',JSON.stringify(out));
