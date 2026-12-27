// 시험판 화면: 반짝이는 홀드를 누르면 그 손발이 옮겨 가고, 몸이 자세를 바꿔 따라온다. 홀드는 움직이지 않는다.
(function () {
  const C = window.CLIMB, Dr = window.CLIMB_DRAW, cv = document.getElementById('cv'), ctx = cv.getContext('2d');
  const img = { pose: {}, holds: [], wall: null }; let loading = 0;
  function load(src, cb) { loading++; const im = new Image(); im.onload = () => { loading--; cb(im) }; im.src = src }
  for (const k of C.KEYS) load(C.img[k], im => img.pose[k] = im);
  C.holdImgs.forEach((u, i) => load(u, im => img.holds[i] = im));
  load(window.WALL_SRC, im => img.wall = im);
  let S = null, moves = 0, busy = false;
  const NAME = { base: '기본 오르기', stem: '스테밍', cross: '크로스', leg1: '한 발 서기', leg2: '한 발 서기', leg3: '두 발 모으기', leg4: '무릎 올리기', leg5: '무릎 올리기', leg6: '무릎 올리기', stemh: '스테밍 준비', leg1h: '한 발 서기 준비', leg2h: '한 발 서기 준비' };
  // 벽에는 홀드가 미리 쫙 깔려 있다. 길잡이가 규칙대로 먼저 올라가며 오를 길을 깔고, 사이사이를 홀드로 채운다.
  // 사람은 깔린 홀드만 딛는다. 위로 올라가면 화면 밖 위쪽으로 이어서 깐다.
  let F = null;
  function reset() {
    const s = C.start();
    C.setFixed(false); F = C.makeField(s.st, s.wall, Math.random); C.extendField(F, -900, 3000); C.setFixed(true);
    S = { anim: null, st: s.st, wall: F.holds, cand: [], tween: null, cam: [s.st.off[0] + Dr.PEL[0], s.st.off[1] + Dr.PEL[1]] }; moves = 0; refresh();
  }
  function refresh() {
    busy = true;
    setTimeout(() => {
      if (Math.min(...F.walkers.map(w => w.st.off[1])) > S.st.off[1] - 900) C.extendField(F, S.st.off[1] - 1300, 150);
      S.wall = F.holds;
      S.cand = C.choices(S.st, F.holds, 4);
      if (!S.cand.length) {   // 깔린 홀드로 갈 곳이 없을 때만: 지금 규칙대로 새 홀드를 놓아 길을 잇는다
        C.setFixed(false); S.cand = C.choices(S.st, F.holds, 3);
        for (const c of S.cand) for (const m of c.moved) { const h = c.holds[m]; if (!F.holds.some(q => Math.hypot(q[0] - h[0], q[1] - h[1]) < 1)) F.holds.push(h) }
        C.setFixed(true);
      }
      busy = false; hud();
    }, 0);
  }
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
    S.st = C.advance(S.st, c); S.cand = []; moves++;
    if (fr.length) { S.anim = { frames: fr, t0: performance.now() }; S.tween = null }
    else { S.anim = null; S.tween = { from, to: c.off.slice(), a: 0 } }
    // 손발이 홀드에 닿으면 몸무게가 실려 살짝(2도트) 내려앉았다가 버틴다
    S.settle = performance.now() + (fr.length ? fr.length * BTW_MS : 220);
    const lab = C.label(c.pose); toastMsg = NAME[lab] || ''; toastT = performance.now();
    refresh();
  }
  function toWorld(px, py) {
    const r = cv.getBoundingClientRect(), x = (px - r.left) / r.width * Dr.W, y = (py - r.top) / r.height * Dr.H;
    const cx = Dr.ev(Math.round(S.cam[0])), cy = Dr.ev(Math.round(S.cam[1]));
    return [x + cx - Dr.W / 2, y - 4 + cy - Dr.H * 0.6];
  }
  cv.addEventListener('pointerdown', e => {
    if (busy || !S.cand.length || (S.tween && S.tween.a < 1) || S.anim) return;
    const [wx, wy] = toWorld(e.clientX, e.clientY); let best = null, bd = 40;
    for (const c of S.cand) for (const m of c.moved) { const h = c.holds[m], d = Math.hypot(h[0] - wx, h[1] - wy); if (d < bd) { bd = d; best = c } }
    if (best) pick(best);
  });
  document.getElementById('reset').onclick = reset;
  window.__climbTest = { get S() { return S } };   // 자동 시험용
  let last = performance.now();
  function frame(t) {
    const dt = Math.min(50, t - last); last = t;
    if (!loading && S) {
      if (S.tween && S.tween.a < 1) S.tween.a = Math.min(1, S.tween.a + dt / 220);
      const tgt = [S.st.off[0] + Dr.PEL[0], S.st.off[1] + Dr.PEL[1] - 40];
      S.cam[0] += (tgt[0] - S.cam[0]) * Math.min(1, dt / 300); S.cam[1] += (tgt[1] - S.cam[1]) * Math.min(1, dt / 300);
      let D = S;
      if (S.anim) {
        const i = Math.max(0, Math.floor((t - S.anim.t0) / BTW_MS));
        if (i >= 0 && i < S.anim.frames.length) { const f = S.anim.frames[i]; D = Object.assign({}, S, { st: Object.assign({}, S.st, { pose: f.pose, off: f.off }), tween: null }) }
        else if (i >= S.anim.frames.length) S.anim = null;
      }
      if (D === S && S.settle && t >= S.settle) {
        const p = (t - S.settle) / SETTLE_MS;
        if (p < 1) { const dy = Dr.ev(Math.round(4 * Math.sin(Math.PI * p))); if (dy) D = Object.assign({}, S, { st: Object.assign({}, S.st, { off: [S.st.off[0], S.st.off[1] + dy] }) }) }
        else S.settle = null;
      }
      Dr.draw(ctx, D, img, t);
      const tt = t - toastT; const el = document.getElementById('toast');
      el.textContent = toastMsg; el.style.opacity = tt < 900 ? 1 : 0;
    }
    requestAnimationFrame(frame);
  }
  const wait = setInterval(() => { if (!loading) { clearInterval(wait); reset() } }, 30);
  requestAnimationFrame(frame);
})();
