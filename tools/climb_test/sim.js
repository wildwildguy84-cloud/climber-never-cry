// 사람이 아무거나 누른다고 치고 길게 돌려 본다: 막다른 곳, 붙은 홀드, 손발 어긋남, 같은 동작 연속을 센다.
global.CLIMB_DATA = require('./data_node.js');
const C = require('./climb.js');
let withUp = 0, multi = 0, worstHand = 0, worstFoot = 0, dead = 0, maxRunOther = 0, touch = 0, moves = 0, rise = 0, labels = {};
const GAMES = +(process.env.GAMES || 10), MOVES = +(process.env.MOVES || 400);
for (let game = 0; game < GAMES; game++) {
  let { st, wall } = C.start(); let run = 1, prevLab = 'base'; let seed = game * 9973 + 1;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 };
  for (let i = 0; i < MOVES; i++) {
    const ch = C.choices(st, wall, 3, rnd);
    if (!ch.length) { dead++; break }
    for (const c of ch) wall = C.wallWith(wall, c);      // 고를 수 있게 보인 홀드는 벽에 남는다 (안 골라도)
    const upc = ch.filter(c => c.off[1] - st.off[1] < -20); if (upc.length) withUp++;
    const s = process.env.PICK === 'greedy' ? ch.slice().sort((a, b) => Math.min(...C.newHolds(a).map(h => h[1])) - Math.min(...C.newHolds(b).map(h => h[1])))[0] : ch[Math.floor(rnd() * ch.length)];
    // 잡고 있던 손발이 새 자세에서 얼마나 어긋나나
    const tb = C.P[s.pose].tips;
    for (let j = 0; j < 4; j++) {
      const h = s.holds[j]; if (!h || !tb[j]) continue;
      const d = Math.hypot(tb[j][0] + s.off[0] - h[0], tb[j][1] + s.off[1] - h[1]);
      if (j === 0 || j === 2) worstHand = Math.max(worstHand, d); else worstFoot = Math.max(worstFoot, d);
    }
    if (s.moved.length !== 1) multi++;
    const lab = C.label(s.pose); labels[lab] = (labels[lab] || 0) + 1;
    if (lab === prevLab) run++; else run = 1; prevLab = lab; if (lab !== 'base') maxRunOther = Math.max(maxRunOther, run);
    st = C.advance(st, s); moves++;
  }
  rise += -st.off[1];
  for (let a = 0; a < wall.length; a++) for (let b = a + 1; b < wall.length; b++) {
    const d = C.FAR(wall[a][0] - wall[b][0], wall[a][1] - wall[b][1]); if (d < 1) touch++;
  }
}
console.log(JSON.stringify({ shownWithHandUp: +(withUp / moves).toFixed(2), multiLimbMoves: multi, games: GAMES, moves, deadEnds: dead, worstHand: +worstHand.toFixed(1), worstFoot: +worstFoot.toFixed(1), closeHoldPairs: touch, maxRunSameMove: maxRunOther, avgRisePer100: +(rise / moves * 100).toFixed(0), labels }));
// 한 번에 움직인 손발 수
