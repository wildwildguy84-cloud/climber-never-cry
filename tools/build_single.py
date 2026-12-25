"""prototype/vendor/*.js + prototype/game.js를 단일 실행 파일 두 개(climber-never-cry.html, prototype/index.html)에 넣는다.
사용: python3 tools/build_single.py && python3 tools/build_app.py
공개 라이브러리는 각자 <script id="vendor-..."> 태그에 따로 둔다(라이선스 머리말 보존, strict 모드가 게임 코드로 번지지 않게)."""
import pathlib,re
root=pathlib.Path(__file__).resolve().parent.parent
game=(root/'prototype'/'game.js').read_text(encoding='utf-8').rstrip('\n')
vendors=sorted((root/'prototype'/'vendor').glob('*.js'))
vend=''.join(f'<script id="vendor-{v.stem}">\n{v.read_text(encoding="utf-8").rstrip()}\n</script>\n' for v in vendors)
for p in [root/'climber-never-cry.html',root/'prototype'/'index.html']:
    s=p.read_text(encoding='utf-8')
    s=re.sub(r'<script id="vendor-[^"]+">.*?</script>\n','',s,flags=re.S)
    a=s.index('<script>'); b=s.index('</script>',a)+len('</script>')
    s=s[:a]+vend+'<script>\n'+game+'\n</script>'+s[b:]
    p.write_text(s,encoding='utf-8')
print('single files built with',[v.name for v in vendors])
