// 화면에 보이는 홀드가 생겼다 없어졌다 하는지 센다 (12-29 사용자 '홀드 겁나 반짝거리고'). 게임처럼: 시작 1.5초 깔기, 한 수마다 쉬는 동안 뒤에서 깔기(120ms마다 2수), 누를 때 깔기.
// node flicker.js <dir>  → 화면 안(사람 기준 위 260, 아래 120 도트)에서 사라진 홀드·새로 생긴 홀드 수
const dir = process.argv[2]; global.CLIMB_DATA = require(dir + '/data_node.js'); const C = require(dir + '/climb.js');
const key = h => Math.round(h[0]) + ',' + Math.round(h[1]);
let gone = 0, born = 0, moves = 0; const ex = [];
for (let sd = 1; sd <= +(process.env.GAMES || 4); sd++) {
  let seed = sd; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 };
  const s = C.start(); C.setFixed(false); const F = C.makeField(s.st, s.wall, rnd); C.extendField(F, -500, 3000, 1500); C.setFixed(true);
  let st = s.st;
  const inView = h => h[1] > st.off[1] + 100 - 260 && h[1] < st.off[1] + 100 + 180;
  for (let i = 0; i < 30; i++) {
    for (let t = 0; t < +(process.env.TICKS || 10); t++) {   // 쉬는 동안
      const before = new Set(F.holds.filter(inView).map(key));
      F.keep = st.holds; F.view = [st.off[1] + 100 - 210, st.off[1] + 100 + 140]; if (Math.min(...F.walkers.map(w => w.st.off[1])) > st.off[1] - 900) { F.bg = true; C.extendField(F, st.off[1] - 1300, 2, 30); F.bg = false }
      const after = new Set(F.holds.filter(inView).map(key));
      for (const k of before) if (!after.has(k)) { gone++; if (ex.length < 5) ex.push('gone ' + k + ' @' + st.off[1]) }
      for (const k of after) if (!before.has(k)) { born++; if (ex.length < 5) ex.push('born ' + k + ' @' + st.off[1]) }
    }
    F.keep = st.holds; F.view = [st.off[1] + 100 - 210, st.off[1] + 100 + 140]; if (Math.min(...F.walkers.map(w => w.st.off[1])) > st.off[1] - 300) C.extendField(F, st.off[1] - 1300, 150, 120);
    let r = C.reachable(st, F.holds); if (!r.length) r = C.rescue(st, F.holds, rnd).cand; if (!r.length) break;
    st = C.advance(st, rnd() < 0.7 ? r.slice().sort((a, b) => a.off[1] - b.off[1])[0] : r[Math.floor(rnd() * r.length)]); moves++;
  }
}
console.log(JSON.stringify({ moves, gone, born, ex }));
