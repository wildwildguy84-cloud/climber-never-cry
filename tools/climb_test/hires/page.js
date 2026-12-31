// 시험판 화면: 반짝이는 홀드를 누르면 그 손발이 옮겨 가고, 몸이 자세를 바꿔 따라온다. 홀드는 움직이지 않는다.
(function () {
  const C = window.CLIMB, Dr = window.CLIMB_DRAW, cv = document.getElementById('cv');
  // 게임은 390×700 버퍼에 그리고(도트 하나 = 2픽셀), 화면 캔버스에는 폰 화면 배율에 맞춰 도트 하나를 정수 픽셀로 옮겨 그린다 (번지거나 들쭉날쭉하지 않게)
  const buf = (typeof document !== 'undefined' && document.createElement && cv.style) ? document.createElement('canvas') : cv; if (buf !== cv) { buf.width = Dr.W; buf.height = Dr.H }
  const ctx = buf.getContext('2d'), vctx = buf !== cv ? cv.getContext('2d') : null; const VIEW = { d: 2, ox: 0, oy: 0 };
  function fit() {
    if (!vctx) return; const dpr = window.devicePixelRatio || 1, r = cv.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr)); if (cv.width !== w) cv.width = w; if (cv.height !== h) cv.height = h;
    const d = Math.max(1, Math.floor(Math.min(w / (Dr.W / Dr.Z), h / (Dr.H / Dr.Z)))); VIEW.d = d; VIEW.ox = Math.floor((w - Dr.W / Dr.Z * d) / 2); VIEW.oy = Math.floor((h - Dr.H / Dr.Z * d) / 2);
  }
  function present() {
    if (!vctx) return; fit(); vctx.imageSmoothingEnabled = false; vctx.fillStyle = '#1a1626'; vctx.fillRect(0, 0, cv.width, cv.height);
    vctx.drawImage(buf, VIEW.ox, VIEW.oy, Dr.W / Dr.Z * VIEW.d, Dr.H / Dr.Z * VIEW.d);
  }
  window.__climbView = { buf, VIEW, cv }; window.__climbS = () => ({ S, F, moves });   // 검수용 (폰 흉내 터치 시험이 지금 상태를 읽는다)
  const img = { pose: {}, holds: [], wall: null, holdTop: (window.CLIMB_DATA && CLIMB_DATA.holdTop) || null }; let loading = 0;
  function load(src, cb) { loading++; const im = new Image(); im.onload = () => { loading--; cb(im) }; im.src = src }
  for (const k of C.KEYS) load(C.img[k], im => img.pose[k] = im);
  C.holdImgs.forEach((u, i) => load(u, im => img.holds[i] = im));
  load(window.WALL_SRC, im => img.wall = im);
  let S = null, moves = 0, busy = false;
  const NAME = { base: '기본 오르기', stem: '스테밍', cross: '크로스', leg1: '한 발 서기', leg2: '한 발 서기', leg3: '두 발 모으기', leg4: '무릎 올리기', leg5: '무릎 올리기', leg6: '무릎 올리기', stemh: '스테밍 준비', leg1h: '한 발 서기 준비', leg2h: '한 발 서기 준비', drop: '드롭니', hook: '힐훅', flag: '플래깅' };
  // 벽에는 홀드가 미리 쫙 깔려 있다. 길잡이가 규칙대로 먼저 올라가며 오를 길을 깔고, 사이사이를 홀드로 채운다.
  // 사람은 깔린 홀드만 딛는다. 위로 올라가면 화면 밖 위쪽으로 이어서 깐다.
  let F = null;
  function reset() {
    const s = C.start();
    C.setFixed(false); F = C.makeField(s.st, s.wall, Math.random); C.extendField(F, -500, 3000, 1500); C.setFixed(true);
    if (typeof travHist !== 'undefined') travHist.length = 0;
    S = { anim: null, target: null, st: s.st, wall: F.holds, cand: [], tween: null, cam: [s.st.off[0] + Dr.PEL[0], s.st.off[1] + Dr.PEL[1]] }; moves = 0; plan = []; refresh();
  }
  // 12-30 넓은 벽 (사용자 '왼쪽·오른쪽·위로 자유롭게, 되돌아가기'): 막다른 곳 표(C.inScc)에 있는 자리로 가는 수만 반짝인다
  // 12-30 넓은 벽: 되돌아가기 되게 '방금 뗀 홀드' 제한 없이, 막다른 곳 표에 있는 자리로 가는 수만
  const RCH = st => C.reachable(window.CLIMB_TRAVERSE ? Object.assign({}, st, { past: [] }) : st, F.holds);
  function travStep() { return null }
  // 손발을 옮기는 쪽이 왼쪽·오른쪽·위로 보이는데 어느 끝에도 가까워지지 않는 수(그쪽으로 가는 듯하다가 막힘)는 숨긴다.
  // 남은 수마다 그 수로 실제 가까워지는 쪽(c.go = [왼쪽, 오른쪽, 위])을 표시에 작은 화살로 보여 준다 (그쪽 화살 홀드만 따라가면 끝까지 간다)
  // 12-31 (사용자 폰: '처음에만 잠깐 되고 그다음에 동작 반복이고 이동은 안된'): 보이는 쪽 = 실제로 가는 쪽.
  // 손발이 위로 가 보이는 홀드는 실제로 꼭대기에, 아래로는 바닥에, 왼쪽은 왼쪽 끝에, 오른쪽은 오른쪽 끝에 가까워질 때만 반짝인다.
  // 어느 끝으로 가는 수 가운데 그쪽으로 보이는 게 하나도 없을 때만, 그 끝에 실제로 가까워지는 수를 (그쪽 화살과 함께) 보여 준다.
  // c.go = [왼쪽, 오른쪽, 위, 아래] 끝에 실제로 가까워지는가. 화살은 앞의 셋만 그린다.
  function travCand(st, r) {
    if (!C.hasScc()) return r; const f = r.filter(c => C.inScc(c.holds, c.pose)); const d0 = C.travDist(st.holds, st.pose); if (!d0) return f.length ? f : r;
    for (const c of f) { const d1 = C.travDist(c.holds, c.pose); c.go = d1 ? [0, 1, 2, 3].map(k => d0[k] > 0 && d1[k] >= 0 && d1[k] < d0[k]) : [false, false, false, false];
      const m = c.moved[0], dx = c.holds[m][0] - st.holds[m][0], dy = c.holds[m][1] - st.holds[m][1];   // 보이는 쪽 = 더 많이 가는 축 하나 (12px 넘을 때)
      c.vk = Math.abs(dx) >= Math.abs(dy) ? (dx < -12 ? 0 : dx > 12 ? 1 : -1) : (dy < -12 ? 2 : dy > 12 ? 3 : -1) }
    const show = new Set(f.filter(c => c.vk >= 0 ? c.go[c.vk] : c.go.some(Boolean)));
    for (let k = 0; k < 4; k++) { if (!(d0[k] > 0)) continue; const p = f.filter(c => c.go[k]); if (p.length && !p.some(c => show.has(c) && c.vk === k)) for (const c of p) show.add(c) }
    let g = f.filter(c => show.has(c));
    const here = C.holdsKey(st.holds, st.pose), rec = travHist.slice(-31, -1);
    // 맴돌면(지금 자리가 최근 30수 안에 왔던 자리면) 가장 오래 안 간 자리(안 가 본 자리 먼저)로 가는 수만 보여 준다 (돌던 고리를 빠져나오게)
    if (travHist[travHist.length - 1] === here && rec.includes(here)) { const last = c => travHist.lastIndexOf(C.holdsKey(c.holds, c.pose), travHist.length - 2); const mn = Math.min(...g.map(last)); g = g.filter(c => last(c) === mn) }
    return g.length ? g : f.length ? f : r;
  }
  var travHist = [];
  function refresh() {
    busy = true;
    setTimeout(() => {
      if (window.CLIMB_DEMO) { F.keep = S.st.holds; setView(); S.wall = F.holds; S.cand = []; busy = false; hud(); return }   // 12-31 동작 시안: 표시 없이 정해진 수만
      F.keep = S.st.holds; setView(); if (Math.min(...F.walkers.map(w => w.st.off[1])) > S.st.off[1] - 300) C.extendField(F, S.st.off[1] - 1300, 150, 120);   // 길이 바로 위에서 끊길 때만 누를 때 깐다 (평소엔 아래 쉬는 동안)
      S.wall = F.holds;
      S.cand = [];   // 반짝이는 표시 없이, 벽의 아무 홀드나 찍는다
      const t0r = performance.now(); const R0 = RCH(S.st); (window.__rt = window.__rt || []).push(performance.now() - t0r);
      if (window.CLIMB_TRAVERSE) { travHist.push(C.holdsKey(S.st.holds, S.st.pose)); if (travHist.length > 80) travHist.shift(); S.cand = travCand(S.st, R0) }   // 12-30 옆이동 시험 (사용자 '옆으로 못 가'): 갈 수 있는 수 가운데, 왼쪽 끝이나 오른쪽 끝까지 이어지는 수만 반짝인다 (막다른 곳으로 가는 수는 안 보임)
      if (!R0.length) S.cand = C.rescue(S.st, F.holds, Math.random).cand;   // 갈 곳이 아예 없을 때만: 되돌아가기·조금 먼 홀드·새 홀드를 보여 준다
      busy = false; hud();
    }, 0);
  }
  // 12-29: 화면에 보이는 높이 (이 안의 홀드는 길을 깔며 지우거나 새로 깔지 않는다: 홀드가 깜빡이지 않게). 카메라가 옮겨 갈 자리(사람)도 같이
  function setView() { const c = S.cam[1], p = S.st.off[1] + Dr.PEL[1]; F.view = [Math.min(c, p) - Dr.H * 0.6 / Dr.Z, Math.max(c, p) + Dr.H * 0.4 / Dr.Z] }
  // 12-28: 쉬는 동안(움직이는 중이 아닐 때) 위쪽 길을 조금씩 이어 깐다. 누를 때마다 길을 깔면 폰에서 멈칫했다
  setInterval(() => {
    if (!F || !S || busy || planning || S.anim || (S.tween && S.tween.a < 1) || plan.length || document.hidden) return;
    if (Math.min(...F.walkers.map(w => w.st.off[1])) > S.st.off[1] - 900) { F.keep = S.st.holds; setView(); F.bg = true; C.extendField(F, S.st.off[1] - 1300, 2, 30); F.bg = false; S.wall = F.holds }
  }, 120);
  function hud() {
    document.getElementById('h').textContent = (-S.st.off[1] / 30).toFixed(1) + 'm';
    document.getElementById('n').textContent = moves + '번';
  }
  let toastT = 0, toastMsg = '';
  const SETTLE_MS = 220;   // 내려앉았다가 버티는 데 걸리는 시간
  const BTW_MS = 200;   // 올라서기 사이 프레임 한 장을 보여 주는 시간 (사용자가 0.2초로 정함)
  function pick(c) {
    const from = S.st.off.slice();
    const fr = C.betweenFrames(S.st, c);   // 다리 드는 중 → 몸 일으키는 중 (원본 자세 그림, 손은 홀드에)
    const arrive = performance.now() + (fr.length ? fr.length * BTW_MS : 220);   // 손이 홀드에 닿는 때
    S.grab = Object.assign({}, S.grab); for (const m of c.moved) if (m === 0 || m === 2) S.grab[m] = arrive;
    S.st = C.advance(S.st, c); S.cand = []; S.denyN = 0; moves++;
    if (fr.length) { S.anim = { frames: fr, t0: performance.now() }; S.tween = null }
    else { S.anim = null; S.tween = { from, to: c.off.slice(), a: 0 } }
    // 손발이 홀드에 닿으면 몸무게가 실려 살짝(2도트) 내려앉았다가 버틴다
    S.settle = performance.now() + (fr.length ? fr.length * BTW_MS : 220);
    const lab = C.label(c.pose); toastMsg = NAME[lab] || ''; toastT = performance.now();
    if (window.CLIMB_TRAVERSE && !window.CLIMB_DEMO) { const e = C.travDist(S.st.holds, S.st.pose); if (e && (e[0] === 0 || e[1] === 0 || e[2] === 0)) { toastMsg = (e[0] === 0 ? '왼쪽 끝' : e[1] === 0 ? '오른쪽 끝' : '꼭대기') + '까지 왔어요!'; toastT = performance.now() + 2500 } }
    refresh();
  }
  function toWorld(px, py) {
    const r = cv.getBoundingClientRect(); let x, y;
    if (vctx) { const dx = (px - r.left) * cv.width / r.width, dy = (py - r.top) * cv.height / r.height; x = (dx - VIEW.ox) / VIEW.d * Dr.Z; y = (dy - VIEW.oy) / VIEW.d * Dr.Z }
    else { x = (px - r.left) / r.width * Dr.W; y = (py - r.top) / r.height * Dr.H }
    const cx = Dr.ev(Math.round(S.cam[0])), cy = Dr.ev(Math.round(S.cam[1]));
    return [(x - Dr.W / 2) / Dr.Z + cx, (y - Dr.H * 0.6) / Dr.Z - 4 + cy];
  }
  // 찍은 홀드: 지금 자세에서 손이나 발 하나가 닿으면 그 한 동작만 한다. 안 닿으면 못 간다
  let plan = [], planning = false;
  function say(msg) { toastMsg = msg; toastT = performance.now() }
  function goTo(hold) {
    if (S.st.holds.some(h => h && Math.hypot(h[0] - hold[0], h[1] - hold[1]) < 1)) { say('이미 잡고 있는 홀드예요'); return }
    const all = RCH(S.st), ok = window.CLIMB_TRAVERSE ? travCand(S.st, all) : all;
    const go = ok.filter(c => c.moved.some(m => Math.hypot(c.holds[m][0] - hold[0], c.holds[m][1] - hold[1]) < 1));
    if (!go.length && window.CLIMB_TRAVERSE && all.some(c => c.moved.some(m => Math.hypot(c.holds[m][0] - hold[0], c.holds[m][1] - hold[1]) < 1))) { S.deny = { h: hold, t0: performance.now() }; say('그 홀드로 가면 길이 막혀요. 반짝이는 홀드를 골라요'); return }
    if (go.length) { pick(go[0]); return }
    S.deny = { h: hold, t0: performance.now() };
    const body = [S.st.off[0] + 102, S.st.off[1] + 100], d = Math.hypot(hold[0] - body[0], hold[1] - body[1]);
    S.denyN = (S.denyN || 0) + 1;
    if (S.denyN >= 2) {   // 두 번 연달아 못 가면 지금 손발이 닿는 홀드를 반짝여 알려 준다 (없으면 길을 열어 준다)
      const r0 = RCH(S.st), r = window.CLIMB_TRAVERSE ? travCand(S.st, r0) : r0; S.cand = r.length ? r : C.rescue(S.st, F.holds, Math.random).cand;
      say('손발이 닿는 홀드가 반짝여요'); return;
    }
    // 12-29: 닿기는 하는데 균형을 못 잡는 수면 그렇다고 알려 준다
    let fall = false; if (d <= 170) { const w = C.setPhys(false); try { fall = RCH(S.st).some(c => c.moved.some(m => Math.hypot(c.holds[m][0] - hold[0], c.holds[m][1] - hold[1]) < 1)) } finally { C.setPhys(w) } }
    say(fall ? '닿긴 하는데 무게중심이 무너져서 떨어져요' : d > 170 ? '너무 멀어요. 손발이 닿는 홀드를 골라요' : '지금 자세로는 손이나 발이 닿지 않아요');
  }
  cv.addEventListener('pointerdown', e => {
    if (!S || busy || planning) return;
    if (window.CLIMB_ADMIN && CLIMB_ADMIN.paused) return;   // 어드민에서 멈춘 동안은 홀드를 찍지 않는다
    const [wx, wy] = toWorld(e.clientX, e.clientY);
    // 반짝이는 홀드(갈 곳이 없을 때만 나옴)를 눌렀으면 그 수를 바로
    let best = null, bd = 34;
    for (const c of S.cand) for (const m of c.moved) { const h = c.holds[m], d = Math.hypot(h[0] - wx, h[1] - wy); if (d < bd) { bd = d; best = c } }
    if (best && !(S.tween && S.tween.a < 1) && !S.anim) { plan = []; S.target = null; pick(best); return }
    let hold = null, hd = 34;
    for (const q of F.holds) { const d = Math.hypot(q[0] - wx, q[1] - wy); if (d < hd) { hd = d; hold = q } }
    if (!hold) return;
    if ((S.tween && S.tween.a < 1) || S.anim) return;   // 움직이는 중에는 다음 동작을 받지 않는다
    goTo(hold);
  });
  // 12-31 검수용 폰 흉내 (주소에 ?tap=U:100,D:100 처럼 위U·아래D·왼쪽L·오른쪽R 차례와 수): 사용자처럼 가고 싶은 쪽으로 가장 많이 가 보이는 반짝이는 홀드를,
  // 그 홀드가 화면에 있는 자리에 손가락 터치(pointerType touch)로 누른다. 그쪽으로 보이는 홀드가 없으면 그쪽 화살 홀드, 그것도 없으면 아무거나. 제목에 지나온 범위를 적는다. 보통 화면에는 없음
  { const q = new URLSearchParams(location.search).get('tap'); if (q) { const plan = q.split(',').map(p => p.split(':')); let done = 0, empty = 0, minx = 0, maxx = 0, miny = 0, r0 = 7; const rnd = () => (r0 = (r0 * 16807) % 2147483647) / 2147483647;
    const toScreen = (wx, wy) => { const r = cv.getBoundingClientRect(); const cx = Dr.ev(Math.round(S.cam[0])), cy = Dr.ev(Math.round(S.cam[1])); const x = (wx - cx) * Dr.Z + Dr.W / 2, y = (wy - cy + 4) * Dr.Z + Dr.H * 0.6;
      if (vctx) { const dx = x / Dr.Z * VIEW.d + VIEW.ox, dy = y / Dr.Z * VIEW.d + VIEW.oy; return [r.left + dx * r.width / cv.width, r.top + dy * r.height / cv.height] } return [r.left + x / Dr.W * r.width, r.top + y / Dr.H * r.height] };
    setInterval(() => { if (!S || busy || S.anim || (S.tween && S.tween.a < 1)) return; let acc = 0, D = null; for (const [k, n] of plan) { acc += +n; if (done < acc) { D = k; break } }
      document.title = 'tap ' + done + ' x' + Math.round(S.st.off[0]) + ' y' + Math.round(S.st.off[1]) + ' [' + Math.round(minx) + ',' + Math.round(maxx) + ',' + Math.round(miny) + '] empty' + empty + ' shown' + S.cand.length + (D ? '' : ' DONE');
      if (!D) return; if (!S.cand.length) { empty++; return }
      const sc = c => { const m = c.moved[0], dx = c.holds[m][0] - S.st.holds[m][0], dy = c.holds[m][1] - S.st.holds[m][1]; return D === 'U' ? -dy : D === 'D' ? dy : D === 'L' ? -dx : dx };
      const v = S.cand.map(sc), mx = Math.max(...v), KI = { L: 0, R: 1, U: 2, D: 3 }[D], ar = S.cand.filter(c => c.go && c.go[KI]);
      const dom = c => { const m = c.moved[0], dx = c.holds[m][0] - S.st.holds[m][0], dy = c.holds[m][1] - S.st.holds[m][1]; return Math.abs(dx) >= Math.abs(dy) ? (dx < -12 ? 'L' : dx > 12 ? 'R' : '') : (dy < -12 ? 'U' : dy > 12 ? 'D' : '') };
      const inD = S.cand.filter(c => dom(c) === D), m2 = inD.length ? Math.max(...inD.map(sc)) : 0; void mx;
      const pool = inD.length ? inD.filter(c => sc(c) >= m2 - 8) : (ar.length ? ar : S.cand); const c = pool[Math.floor(rnd() * pool.length)], h = c.holds[c.moved[0]];
      const [px, py] = toScreen(h[0], h[1]); cv.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch', isPrimary: true, clientX: px, clientY: py }));
      done++; minx = Math.min(minx, S.st.off[0]); maxx = Math.max(maxx, S.st.off[0]); miny = Math.min(miny, S.st.off[1]) }, 450) } }
  // 12-30 검수용 (주소에 ?auto=왼쪽0·오른쪽1·위2 순서, 예: ?auto=0:40,1:80): 화면이 스스로 화살표 쪽 홀드를 눌러 가며, 걸린 시간·막힌 횟수를 제목에 적는다. 보통 화면에는 없음
  { const q = new URLSearchParams(location.search).get('auto'); if (q) { const plan = q.split(',').map(p => p.split(':').map(Number)); let done = 0, empty = 0, minx = 0, maxx = 0, miny = 0;
    setInterval(() => { if (!S || busy || S.anim || (S.tween && S.tween.a < 1)) return; let acc = 0, K = -1; for (const [k, n] of plan) { acc += n; if (done < acc) { K = k; break } }
      const rt = (window.__rt || []).slice().sort((a, b) => a - b), med = rt.length ? Math.round(rt[rt.length >> 1]) : 0, mx = rt.length ? Math.round(rt[rt.length - 1]) : 0;
      document.title = 'auto ' + done + ' x' + Math.round(S.st.off[0]) + ' y' + Math.round(S.st.off[1]) + ' [' + Math.round(minx) + ',' + Math.round(maxx) + ',' + Math.round(miny) + '] empty' + empty + ' ms' + med + '/' + mx + (K < 0 ? ' DONE' : '');
      if (K < 0) return; if (!S.cand.length) { empty++; return }
      const a = S.cand.filter(c => c.go && c.go[K]), pool = a.length ? a : S.cand; pick(pool[Math.floor(Math.random() * pool.length)]); done++;
      minx = Math.min(minx, S.st.off[0]); maxx = Math.max(maxx, S.st.off[0]); miny = Math.min(miny, S.st.off[1]) }, 450) } }
  document.getElementById('reset').onclick = reset;
  // 12-29 확인용 '균형 보기' (기본 꺼짐): 무게중심(노란 점, 아래로 중력 선), 손발마다 홀드가 밀어 주는 힘(초록 화살, 길이 = 힘 크기), 힘을 못 받는 손발(빨간 X)
  let BAL = false; { const b = document.getElementById('bal'); if (b) b.onclick = () => { BAL = !BAL; b.textContent = BAL ? '균형 끄기' : '균형 보기' } }
  function drawBal(D) {
    const st = D.st, PH = C.PH; if (!PH || !st) return;
    ctx.setTransform(Dr.Z, 0, 0, Dr.Z, 0, 0);
    const cx = Math.round(S.cam[0]), cy = Math.round(S.cam[1]), sx = x => Math.round(x - cx + Dr.W / 2 / Dr.Z), sy = y => Math.round(y - cy + Dr.H * 0.6 / Dr.Z);
    const dot = (x, y, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, 1, 1) };
    const line = (x0, y0, x1, y1, c, gap) => { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0))); for (let i = 0; i <= n; i++) if (!gap || i % 3 < 2) dot(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), c) };
    const com = C.comOf(st.pose, st.off); if (!com) return;
    const cs = C.contacts(st.holds), f = PH.spread(cs, com), X = sx(com[0]), Y = sy(com[1]);
    line(X, Y, X, Y + 40, '#ffe14d', true);
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (Math.abs(a) + Math.abs(b) <= 3) dot(X + a, Y + b, Math.abs(a) + Math.abs(b) === 3 ? '#000' : '#ffe14d');
    const live = cs.filter(Boolean); let k = 0;
    cs.forEach(c => {
      if (!c) return; const hx = sx(c.p[0]), hy = sy(c.p[1]), fi = f ? f[k] : null; k++;
      if (!PH.bears(c, com)) { for (let i = -3; i <= 3; i++) { dot(hx + i, hy + i, '#ff3b3b'); dot(hx + i, hy - i, '#ff3b3b') } return }
      if (fi) { const L = Math.hypot(fi[0], fi[1]) * 70; if (L > 1) { const ex = hx + fi[0] * 70, ey = hy + fi[1] * 70; line(hx, hy, ex, ey, '#5cff8a'); const a = Math.atan2(fi[1], fi[0]); for (const s of [2.5, -2.5]) line(ex, ey, ex - 5 * Math.cos(a + s * 0.25), ey - 5 * Math.sin(a + s * 0.25), '#5cff8a') } }
      dot(hx, hy, '#fff');
    });
    if (!f) { ctx.fillStyle = '#ff3b3b'; ctx.font = '8px sans-serif'; ctx.fillText('균형 못 잡음', X - 20, Y - 6) }
  }
  { const tip = document.getElementById('tip'); if (tip && window.CLIMB_BUILD) tip.textContent += ' · 판 ' + window.CLIMB_BUILD; }   // 폰에서 어느 판인지 보이게
  window.__climbTest = { get S() { return S } }; window.__climbImg = img;   // 자동 시험용
  let last = performance.now();
  function frame(t) {
    const dt = Math.min(50, t - last); last = t;
    if (!loading && S) {
      if (S.tween && S.tween.a < 1) S.tween.a = Math.min(1, S.tween.a + dt / 220);
      const idle = !busy && !planning && !(S.tween && S.tween.a < 1) && !S.anim && !(S.settle && t < S.settle + SETTLE_MS);
      if (idle && plan.length) { if (!S.nextAt) S.nextAt = t + 60; else if (t >= S.nextAt) { S.nextAt = 0; pick(plan.shift()); if (!plan.length) S.arrive = true } }
      if (idle && !plan.length && S.arrive) { S.arrive = false; S.target = null }
      const tgt = [S.st.off[0] + Dr.PEL[0], S.st.off[1] + Dr.PEL[1] - (window.CLIMB_DEMO ? -30 : 40)];   // 12-31 시안: 발까지 다 보이게 조금 아래
      S.cam[0] += (tgt[0] - S.cam[0]) * Math.min(1, dt / 300); S.cam[1] += (tgt[1] - S.cam[1]) * Math.min(1, dt / 300);
      let D = S;
      if (S.anim) {
        const i = Math.max(0, Math.floor((t - S.anim.t0) / BTW_MS));
        if (i >= 0 && i < S.anim.frames.length) { const f = S.anim.frames[i]; const hs = S.st.holds.slice(); if (f.free != null) hs[f.free] = null; D = Object.assign({}, S, { st: Object.assign({}, S.st, { pose: f.pose, off: f.off, holds: hs }), tween: null, snapOff: f.off }) }   // 사이 프레임: 공중에 뜬 발은 홀드에 맞추지 않는다 (12-28 다리 올릴 때 깨짐)
        else if (i >= S.anim.frames.length) S.anim = null;
      }
      if (D === S && S.settle && t >= S.settle) {
        const p = (t - S.settle) / SETTLE_MS;
        if (p < 1) { const dy = Dr.ev(Math.round(4 * Math.sin(Math.PI * p))); if (dy) D = Object.assign({}, S, { st: Object.assign({}, S.st, { off: [S.st.off[0], S.st.off[1] + dy] }), snapOff: S.st.off }) }
        else S.settle = null;
      }
      Dr.draw(ctx, D, img, t); if (BAL) drawBal(D); present();
      const tt = t - toastT; const el = document.getElementById('toast');
      el.textContent = toastMsg; el.style.opacity = tt < 900 ? 1 : 0;
    }
    requestAnimationFrame(frame);
  }
  // 12-31 옆이동 동작 시안 (사용자 '좌우로 붙어서 이동하는 모션도 여러개 만들어 시안보여주고'): 동작마다 그 동작만으로 깐 짧은 옆길에서 스스로 왼쪽·오른쪽으로 간다.
  // 위 버튼으로 동작을 고르고, 끝까지 가면 처음부터 다시 한다. 홀드는 그대로, 손발 하나씩만 움직인다 (게임과 같은 그림·같은 사이 프레임)
  if (window.CLIMB_DEMO) {
    let di = -1, dk = 0, holdT = 0; const box = document.createElement('div'); box.id = 'demo';
    box.style.cssText = 'position:absolute;top:40px;left:0;right:0;display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:0 10px;z-index:5;max-width:420px;margin:0 auto';
    for (const id of ['reset', 'bal', 'h']) { const e = document.getElementById(id); if (e) e.style.display = 'none' } setTimeout(() => { for (const b of document.querySelectorAll('button')) if (b.textContent === '관리') b.style.display = 'none' }, 500);
    const play = i => { const d = CLIMB_DEMO[i]; di = i; dk = 0; holdT = 0; for (const q of d.seq) C.ensureKey(q.pose);
      F.holds = d.wall.map(h => { const c = [h[0], h[1]]; c.s = 1; return c }); F.walkers = []; S.wall = F.holds;
      const s0 = d.seq[0]; S.st = { pose: s0.pose, off: s0.off.slice(), holds: s0.holds.map(h => h && h.slice()), hist: [s0.pose], past: [] };
      S.cam = [S.st.off[0] + Dr.PEL[0], S.st.off[1] + Dr.PEL[1]]; S.anim = null; S.tween = null; S.cand = []; S.grab = {}; moves = 0;
      for (const [j, b] of [...box.children].entries()) b.style.background = j === i ? '#f5e7d3' : '#2a2338', b.style.color = j === i ? '#1a1626' : '#f5e7d3';
      toastMsg = d.name; toastT = performance.now() + 1500; hud() };
    CLIMB_DEMO.forEach((d, i) => { const b = document.createElement('button'); b.textContent = d.btn; b.style.cssText = 'font:700 13px system-ui;padding:6px 8px;border:1px solid #f5e7d3;border-radius:6px'; b.onclick = () => play(i); box.appendChild(b) });
    document.getElementById('wrap').appendChild(box);
    window.__demo = { play, get k() { return dk }, get i() { return di } };
    const dbg = new URLSearchParams(location.search).has('dbg'); if (dbg) window.addEventListener('error', e => { document.title = 'ERR ' + e.message });
    setInterval(() => { if (dbg) document.title = 'demo ' + di + ' ' + dk + ' busy' + busy + ' anim' + !!S.anim + ' tw' + (S.tween ? S.tween.a.toFixed(2) : '-'); if (di < 0) { if (S && !busy) play(0); return } if (!S || busy || S.anim || (S.tween && S.tween.a < 1)) return;
      const d = CLIMB_DEMO[di]; if (dk + 1 >= d.seq.length) { if (!holdT) holdT = performance.now(); else if (performance.now() - holdT > 1500) play(di); return }
      const nx = d.seq[dk + 1], m = [0, 1, 2, 3].filter(i => { const a = S.st.holds[i], b = nx.holds[i]; return !((!a && !b) || (a && b && Math.hypot(a[0] - b[0], a[1] - b[1]) < 1)) });
      const same = c => c.pose === nx.pose && c.holds.every((h, k) => (!h && !nx.holds[k]) || (h && nx.holds[k] && Math.hypot(h[0] - nx.holds[k][0], h[1] - nx.holds[k][1]) < 1));
      const c = C.reachable(S.st, F.holds).find(same) || { pose: nx.pose, off: nx.off, holds: nx.holds, moved: m }; pick(c); dk++ }, 650);
  }
  const wait = setInterval(() => { if (!loading) { clearInterval(wait); const el = document.getElementById('toast'); el.textContent = '벽에 홀드를 까는 중…'; el.style.opacity = 1; setTimeout(reset, 30) } }, 30);
  requestAnimationFrame(frame);
})();
