"""climber-never-cry.html(단일 실행 파일)로 설치형 웹앱(app/)을 만든다.
사용: python3 tools/build_app.py   (저장소 루트에서)
- app/index.html: 게임 + 설치 정보 링크 + 서비스 워커 등록
- app/sw.js: 내용 해시로 VERSION을 채운다. 게임을 고치고 다시 빌드하면 버전이 바뀌어 다음 실행 때 새 버전이 뜬다."""
import hashlib, pathlib, sys
root = pathlib.Path(__file__).resolve().parent.parent
src = (root / 'climber-never-cry.html').read_text(encoding='utf-8')
head = '''<link rel="manifest" href="manifest.webmanifest">
<meta name="theme-color" content="#14101f">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="클라이머">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<link rel="icon" href="icons/icon-192.png">
'''
reg = '''<script>
/* 설치형 웹앱: 서비스 워커 등록. 플레이 중에는 새로고침하지 않고, 새 버전은 다음 실행 때 적용된다. */
if('serviceWorker' in navigator&&location.protocol!=='file:'){
  window.addEventListener('load',()=>{
    const hadController=!!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').catch(()=>{});
    navigator.serviceWorker.addEventListener('controllerchange',()=>{
      if(hadController&&typeof toast==='function')toast('새 버전이 준비됐어요. 다음 실행 때 적용돼요');
    });
  });
}
</script>
'''
assert src.count('</title>') == 1 and src.count('</body>') == 1
out = src.replace('</title>', '</title>\n' + head, 1).replace('</body>', reg + '</body>', 1)
app = root / 'app'
(app / 'index.html').write_text(out, encoding='utf-8')
h = hashlib.sha256(out.encode())
for p in sorted([app / 'manifest.webmanifest', *sorted((app / 'icons').glob('*.png'))]):
    h.update(p.read_bytes())
version = h.hexdigest()[:12]
sw = (root / 'tools' / 'sw.template.js').read_text(encoding='utf-8').replace('__VERSION__', version)
(app / 'sw.js').write_text(sw, encoding='utf-8')
print('app built, version', version)
