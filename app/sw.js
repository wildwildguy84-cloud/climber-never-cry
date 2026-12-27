/* 클라이머 네버 크라이 서비스 워커 — tools/build_app.py가 VERSION을 채워 app/sw.js로 만든다.
   - 게임 화면(index.html)은 네트워크 우선: 온라인이면 실행할 때마다 최신 버전을 받고, 오프라인이면 저장본으로 바로 연다.
   - 아이콘·설치 정보는 캐시 우선. 버전이 바뀌면 옛 캐시는 지운다. */
const VERSION='e77b5318d3c0';
const CACHE='cnc-'+VERSION;
const CORE=['./','./index.html','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png','./icons/maskable-512.png','./icons/apple-touch-icon.png'];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('cnc-')&&k!==CACHE).map(k=>caches.delete(k))))
    .then(()=>self.clients.claim()));
});
function withTimeout(p,ms){return new Promise((res,rej)=>{const t=setTimeout(()=>rej(new Error('timeout')),ms);
  p.then(v=>{clearTimeout(t);res(v)},e=>{clearTimeout(t);rej(e)});});}
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.origin!==self.location.origin)return;
  if(url.pathname.endsWith('climb-version.txt'))return;   // 시험판 판 번호는 늘 새로 받는다(저장본 안 씀)
  const isHome=url.pathname.endsWith('/')||url.pathname.endsWith('index.html');
  const isPage=req.mode==='navigate'||isHome;
  if(isPage){
    e.respondWith(withTimeout(fetch(req,{cache:'no-store'}),4000).then(res=>{
      // 게임 첫 화면만 저장본으로 남긴다 (시험판 같은 다른 페이지가 게임 저장본을 덮어쓰지 않게)
      if(isHome&&res&&res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put('./index.html',copy));}
      return res;
    }).catch(()=>isHome?caches.match('./index.html',{ignoreSearch:true}):caches.match(req,{ignoreSearch:true})));
    return;
  }
  e.respondWith(caches.match(req,{ignoreSearch:true}).then(hit=>hit||fetch(req).then(res=>{
    if(res&&res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(req,copy));}
    return res;
  })));
});
