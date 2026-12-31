// 페이지 travCand 그대로 (page.js에서 잘라 와서) node 걷기 시험에 쓴다
const C=require('/home/claude/hires/climb.js'); const src=require('fs').readFileSync('/home/claude/hires/page.js','utf8');
const a=src.indexOf('  function travCand(st, r) {'), b=src.indexOf('  var travHist = [];'); const body=src.slice(a,b);
const mk=new Function('C','travHist', body+'\nreturn travCand;'); const H=[]; const tc=mk(C,H);
module.exports=function(st,r){ H.push(C.holdsKey(st.holds,st.pose)); if(H.length>40) H.shift(); return tc(st,r) };
