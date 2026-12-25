// 효과음 파라미터 시험: 가짜 오디오로 ZzFX를 돌려 샘플이 유한하고 길이가 적당한지 확인한다(실제 소리는 폰에서 들어 봐야 한다).
const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert');
let last=null;
class FakeCtx{constructor(){this.destination={};this.state='running'}
  createBufferSource(){return{connect(){},start(){},buffer:null}}
  createBuffer(c,n,r){const d=new Float32Array(n);last={n,r,d};return{getChannelData:()=>d}}}
const ctx={window:{AudioContext:FakeCtx},Math};vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname,'..','prototype','vendor','zzfx.js'),'utf8')+';this.zzfx=zzfx;',ctx);
const g=fs.readFileSync(path.join(__dirname,'..','prototype','game.js'),'utf8');
const m=g.match(/const SFX=\{([\s\S]*?)\n\};/);assert.ok(m,'SFX table found');
const SFX=vm.runInNewContext('({'+m[1].replace(/\/\/.*$/gm,'')+'})');
for(const [k,a] of Object.entries(SFX)){
  ctx.zzfx(...a);const secs=last.n/last.r;let peak=0,bad=0;
  for(const v of last.d){if(!Number.isFinite(v))bad++;peak=Math.max(peak,Math.abs(v));}
  assert.strictEqual(bad,0,k+' finite samples');assert.ok(secs>.02&&secs<1.5,k+' length '+secs.toFixed(2)+'s');
  assert.ok(peak>.01&&peak<=1.01,k+' audible, not clipping: peak '+peak.toFixed(2));
  console.log(k.padEnd(6),secs.toFixed(2)+'s','peak',peak.toFixed(2));
}
console.log('sfx tests passed');
