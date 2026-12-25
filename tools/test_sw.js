// 서비스 워커 동작 모의 시험: 설치 캐시, 옛 버전 캐시 삭제, 온라인 최신 우선, 오프라인 저장본 실행
const assert=require('assert'),fs=require('fs'),vm=require('vm'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','app','sw.js'),'utf8');
const ORIGIN='https://example.test/app/';
function makeEnv(){
  const stores=new Map(),handlers={};let online=true,served={};
  const key=r=>new URL(typeof r==='string'?r:r.url,ORIGIN).href.split('?')[0].replace(/\/$/,'/index.html');
  const caches={open:async n=>{if(!stores.has(n))stores.set(n,new Map());const m=stores.get(n);
      return{addAll:async l=>{for(const u of l)m.set(key(u),{ok:true,body:'v:'+served.ver+':'+u,clone(){return this}})},
             put:async(r,res)=>{m.set(key(r),res)}};},
    keys:async()=>[...stores.keys()],delete:async n=>stores.delete(n),
    match:async r=>{for(const m of stores.values())if(m.has(key(r)))return m.get(key(r));}};
  const fetch=async(r)=>{if(!online)throw new Error('offline');return{ok:true,body:'net:'+served.ver+':'+new URL(r.url||r,ORIGIN).pathname,clone(){return this}}};
  const self={location:{origin:'https://example.test'},addEventListener:(t,f)=>handlers[t]=f,skipWaiting:async()=>{},clients:{claim:async()=>{}}};
  return{stores,handlers,caches,fetch,self,setOnline:v=>online=v,served};
}
async function run(env,ver){
  env.served.ver=ver;
  vm.runInNewContext(src,{self:env.self,caches:env.caches,fetch:env.fetch,URL,setTimeout,clearTimeout,Promise});
  let p;env.handlers.install({waitUntil:x=>p=x});await p;
  env.handlers.activate({waitUntil:x=>p=x});await p;
}
async function request(env,url,mode){let r;
  env.handlers.fetch({request:{method:'GET',url:new URL(url,ORIGIN).href,mode},respondWith:x=>r=x});return r&&await r;}
(async()=>{
  const env=makeEnv();
  env.stores.set('cnc-oldversion',new Map([['x',{}]]));
  await run(env,'1');
  assert.ok(!env.stores.has('cnc-oldversion'),'old version cache deleted');
  assert.strictEqual(env.stores.size,1,'one cache');
  const online=await request(env,'./','navigate');
  assert.ok(online.body.startsWith('net:'),'online launch gets the newest page from network');
  env.setOnline(false);
  const offline=await request(env,'./?x=1','navigate');
  assert.ok(offline&&offline.ok,'offline launch opens saved page');
  const icon=await request(env,'./icons/icon-192.png','no-cors');
  assert.ok(icon&&icon.ok,'offline icon from cache');
  const ext=await request(env,'https://other.test/a.js','no-cors');
  assert.strictEqual(ext,undefined,'other sites not intercepted');
  console.log('service worker tests passed');
})().catch(e=>{console.error(e);process.exit(1)});
