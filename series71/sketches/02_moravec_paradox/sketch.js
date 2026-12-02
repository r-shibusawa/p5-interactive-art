// ============================================
// 02 簡単なことほど難しい ─ モラベックのパラドックス
// 左：三目並べ（チェスの小さな親戚）を先読み（ミニマックス + αβ 枝刈り）で指す。数千の局面を読むだけで、一度も負けない
// 右：でこぼこの物を押して、丸い的に入れる。子どもでもできるのに、摩擦・接触・見まちがいで何度も失敗する
// スペース 一時停止 / F 早送り / ↑↓ 物の位置を見るセンサのノイズ / R 数え直し
// ============================================

const GOAL_P = [80, 50], GOAL_R = 4;      // ★ 的の位置と半径（cm）
const PUSH_SPEED = 20;                    // ★ 押し棒の速さ（cm/秒）
const TRIAL_STEPS = 240 * 8;              // 1 回の試行は 8 秒まで
let sensSd = 1.5;                         // ★ 物の位置を見るときのノイズ（cm）
let board, turn, gameOver = '', ttt = { win: 0, draw: 0, lose: 0, moves: 0, nodes: 0 }, lastNodes = 0, gameWait = 0, FULL_TREE = 0;
let tr = null, pushTally = { ok: 0, n: 0, steps: 0 }, running = true, fast = false, recent = [];
const LINES3 = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  seedRng(71); resetAll();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll() { ttt = { win: 0, draw: 0, lose: 0, moves: 0, nodes: 0 }; newGame(); pushTally = { ok: 0, n: 0, steps: 0 }; recent = []; tr = newTrial(); }
// ---- 三目並べ：1 = AI（×）、2 = でたらめに打つ相手（○）
function newGame() { board = new Array(9).fill(0); turn = ttt.win + ttt.draw + ttt.lose; turn = turn % 2 === 0 ? 1 : 2; gameOver = ''; gameWait = 0; }
function winnerOf(b) { for (let [a, c, d] of LINES3) if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a]; return b.every((v) => v) ? 3 : 0; }
let nodeCount = 0;
// ★ ミニマックス：自分の番は最大、相手の番は最小の値を選ぶ（勝ち +1、引き分け 0、負け −1）。prune = αβ 枝刈りを使うか
function minimax(b, who, alpha, beta, prune) {
  nodeCount++;
  let w = winnerOf(b); if (w === 1) return 1; if (w === 2) return -1; if (w === 3) return 0;
  let best = who === 1 ? -2 : 2;
  for (let i = 0; i < 9; i++) {
    if (b[i]) continue;
    b[i] = who; let v = minimax(b, 3 - who, alpha, beta, prune); b[i] = 0;
    if (who === 1) { best = Math.max(best, v); alpha = Math.max(alpha, v); } else { best = Math.min(best, v); beta = Math.min(beta, v); }
    if (prune && alpha >= beta) break;    // この先は読まなくても答えが変わらない
  }
  return best;
}
function bestMove(b) {
  nodeCount = 0; let best = -1, bv = -2;
  for (let i = 0; i < 9; i++) { if (b[i]) continue; b[i] = 1; let v = minimax(b, 2, -2, 2, true); b[i] = 0; if (v > bv) { bv = v; best = i; } }
  return best;
}
function gameTick() {
  if (gameOver) { if (++gameWait > 40) newGame(); return; }
  let mv;
  if (turn === 1) { mv = bestMove(board); lastNodes = nodeCount; ttt.moves++; ttt.nodes += nodeCount; }
  else { let free = []; for (let i = 0; i < 9; i++) if (!board[i]) free.push(i); mv = free[rndInt(0, free.length - 1)]; }
  board[mv] = turn; turn = 3 - turn;
  let w = winnerOf(board);
  if (w) { gameOver = w === 1 ? 'AI の勝ち' : w === 2 ? 'AI の負け' : '引き分け'; if (w === 1) ttt.win++; else if (w === 2) ttt.lose++; else ttt.draw++; }
}
const PUSH_DT = 1 / 240;                // ★ 物理の 1 歩（秒）
function polyProps(vs) {               // 多角形の面積・重心・慣性モーメント（密度 1、重心まわり）
  let A = 0, cx = 0, cy = 0, I = 0;
  for (let i = 0; i < vs.length; i++) { let [x0, y0] = vs[i], [x1, y1] = vs[(i + 1) % vs.length], cr = x0 * y1 - x1 * y0; A += cr; cx += (x0 + x1) * cr; cy += (y0 + y1) * cr; I += cr * (x0 * x0 + x0 * x1 + x1 * x1 + y0 * y0 + y0 * y1 + y1 * y1); }
  A /= 2; cx /= 6 * A; cy /= 6 * A; I = I / 12 - A * (cx * cx + cy * cy);
  return { area: A, cx, cy, inertia: I };
}
function makeObject(r) {               // でこぼこの物：5〜7 角形を種つきの乱数で（重心が原点になるように動かす）
  let n = rndInt(5, 7), vs = [];
  for (let i = 0; i < n; i++) { let a = (i + 0.3 * (rnd() - 0.5)) * 2 * Math.PI / n, rr = r * (0.65 + 0.6 * rnd()); vs.push([rr * Math.cos(a), rr * Math.sin(a)]); }
  let p = polyProps(vs); vs = vs.map(([x, y]) => [x - p.cx, y - p.cy]);
  let mass = 1, inertia = p.inertia / p.area * mass;   // 質量 1 にそろえる
  return { vs, x: 0, y: 0, th: 0, vx: 0, vy: 0, om: 0, mass, inertia, rmax: Math.max(...vs.map(([x, y]) => Math.hypot(x, y))) };
}
function worldVerts(o) { let c = Math.cos(o.th), s = Math.sin(o.th); return o.vs.map(([x, y]) => [o.x + c * x - s * y, o.y + s * x + c * y]); }
function insidePoly(ws, px, py) { let inn = false; for (let i = 0, j = ws.length - 1; i < ws.length; j = i++) { let [xi, yi] = ws[i], [xj, yj] = ws[j]; if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inn = !inn; } return inn; }
function closestOnPoly(ws, px, py) {   // 多角形の辺の上で (px, py) にいちばん近い点
  let best = null, bd = Infinity;
  for (let i = 0; i < ws.length; i++) { let [ax, ay] = ws[i], [bx, by] = ws[(i + 1) % ws.length], dx = bx - ax, dy = by - ay, t = clampv(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1), qx = ax + t * dx, qy = ay + t * dy, d = Math.hypot(px - qx, py - qy); if (d < bd) { bd = d; best = [qx, qy]; } }
  return { q: best, d: bd };
}
// ★ 1 歩：押し棒（円、速度 (pvx, pvy) で動く）と物の接触 → 床の摩擦 → 位置を進める
function pushStep(o, pu, mu, muC, gAcc) {
  let ws = worldVerts(o), cp = closestOnPoly(ws, pu.x, pu.y), inn = insidePoly(ws, pu.x, pu.y), pen = inn ? pu.r + cp.d : pu.r - cp.d, touching = false;
  if (pen > 0 && cp.d > 1e-9) {
    touching = true;
    let nx = (cp.q[0] - pu.x) / cp.d, ny = (cp.q[1] - pu.y) / cp.d; if (inn) { nx = -nx; ny = -ny; }   // n = 押し棒 → 物
    let rx = cp.q[0] - o.x, ry = cp.q[1] - o.y, vcx = o.vx - o.om * ry - pu.vx, vcy = o.vy + o.om * rx - pu.vy, vn = vcx * nx + vcy * ny;
    let rn = rx * ny - ry * nx, kn = 1 / o.mass + (rn * rn) / o.inertia;
    if (vn < 0) {
      let jn = -vn / kn, tx = -ny, ty = nx, vt = vcx * tx + vcy * ty, rt = rx * ty - ry * tx, kt = 1 / o.mass + (rt * rt) / o.inertia, jt = clampv(-vt / kt, -muC * jn, muC * jn);
      o.vx += (jn * nx + jt * tx) / o.mass; o.vy += (jn * ny + jt * ty) / o.mass; o.om += (rn * jn + rt * jt) / o.inertia;
    }
    o.x += nx * pen * 0.8; o.y += ny * pen * 0.8;   // めりこみを戻す
  }
  // 床の摩擦（クーロン）：速さを μ g dt だけ減らす。0 を通りこして逆向きにはしない
  let sp = Math.hypot(o.vx, o.vy), dv = mu * gAcc * PUSH_DT;
  if (sp <= dv) { o.vx = 0; o.vy = 0; } else { o.vx -= (o.vx / sp) * dv; o.vy -= (o.vy / sp) * dv; }
  let dw = (mu * gAcc * PUSH_DT * o.mass * 0.6 * o.rmax) / o.inertia; o.om = Math.abs(o.om) <= dw ? 0 : o.om - Math.sign(o.om) * dw;
  o.x += o.vx * PUSH_DT; o.y += o.vy * PUSH_DT; o.th += o.om * PUSH_DT;
  return touching;
}
// ---- 押す試行：物の形・床の摩擦・接触の摩擦・置き場所を毎回乱数で
function newTrial() {
  let o = makeObject(7); o.x = 25 + 10 * rnd(); o.y = 30 + 40 * rnd(); o.th = rnd() * 2 * Math.PI;
  return { o, mu: 0.2 + 0.7 * rnd(), muC: 0.2 + 0.6 * rnd(), pu: { x: 8, y: 50, r: 2.5, vx: 0, vy: 0 }, k: 0, phase: 0, ox: o.x, oy: o.y, done: '', wait: 0, path: [] };
}
// ★ 押し方（見る → 決める → 動く）：物の後ろに回りこみ、的の方向へ押す。ずれたら回りこみ直す
function trialStep(t) {
  let o = t.o, pu = t.pu;
  if (t.k % 24 === 0) { t.ox = o.x + sensSd * randn(); t.oy = o.y + sensSd * randn(); }   // 見る（10 Hz、ノイズつき）
  let dx = GOAL_P[0] - t.ox, dy = GOAL_P[1] - t.oy, dl = Math.hypot(dx, dy) || 1, ux = dx / dl, uy = dy / dl, back = o.rmax + pu.r + 3;
  let bx = t.ox - ux * back, by = t.oy - uy * back, tx, ty, ax = t.ox - pu.x, ay = t.oy - pu.y, al = Math.hypot(ax, ay) || 1, cosA = (ax * ux + ay * uy) / al;
  if (t.phase === 0) { tx = bx; ty = by; if (Math.hypot(bx - pu.x, by - pu.y) < 1.5) t.phase = 1; }
  else { tx = t.ox + ux * 5; ty = t.oy + uy * 5; if (cosA < 0.85) t.phase = 0; }
  if (t.phase === 0) {   // 回りこむ：物にぶつからないよう、円の外を回る
    let ex = pu.x - t.ox, ey = pu.y - t.oy, el = Math.hypot(ex, ey) || 1, sg = Math.sign(ex * -uy + ey * ux) || 1;
    if (el < back - 0.5) { tx = t.ox + (ex / el) * (back + 1); ty = t.oy + (ey / el) * (back + 1); }
    else if ((ex * ux + ey * uy) / el > -0.3) { tx = t.ox - uy * sg * (back + 1); ty = t.oy + ux * sg * (back + 1); }
  }
  let vx = tx - pu.x, vy = ty - pu.y, vl = Math.hypot(vx, vy), sp = Math.min(PUSH_SPEED, vl * 8);
  pu.vx = vl > 1e-9 ? (vx / vl) * sp : 0; pu.vy = vl > 1e-9 ? (vy / vl) * sp : 0; pu.x += pu.vx * PUSH_DT; pu.y += pu.vy * PUSH_DT;
  pushStep(o, pu, t.mu, t.muC, 981); t.k++;
  if (t.k % 12 === 0) t.path.push([o.x, o.y]);
  if (Math.hypot(o.x - GOAL_P[0], o.y - GOAL_P[1]) < GOAL_R && Math.hypot(o.vx, o.vy) < 1) t.done = 'ok';
  else if (o.x < 0 || o.x > 100 || o.y < 0 || o.y > 100) t.done = '外へ出た';
  else if (t.k >= TRIAL_STEPS) t.done = '時間切れ';
}

function draw() {
  background(...BG);
  if (running) {
    if (frameCount % (fast ? 2 : 14) === 0) gameTick();
    let nSteps = fast ? 60 : 4;
    for (let k = 0; k < nSteps && !tr.done; k++) trialStep(tr);
    if (tr.done && ++tr.wait > (fast ? 2 : 40)) { pushTally.n++; pushTally.steps += tr.k; if (tr.done === 'ok') pushTally.ok++; recent.push(tr.done === 'ok'); if (recent.length > 40) recent.shift(); tr = newTrial(); }
  }
  hudTitle('モラベックのパラドックス：「頭を使う」ことより「体を使う」ことのほうが難しい', 'スペース 一時停止　F 早送り ' + (fast ? 'ON' : 'OFF') + '　↑↓ センサのノイズ ' + fmtN(sensSd, 1) + ' cm　R 数え直し');
  let half = width / 2;
  // ---- 左：三目並べ
  let cs = Math.min(90, (height - 330) / 3), bx = half / 2 - cs * 1.5, by = 130;
  note('三目並べ：AI（×）は先読みで指す。相手（○）はでたらめ', 40, by - 14, INK, 16);
  stroke(...INK); strokeWeight(3);
  for (let k = 1; k < 3; k++) { line(bx + k * cs, by, bx + k * cs, by + 3 * cs); line(bx, by + k * cs, bx + 3 * cs, by + k * cs); }
  for (let i = 0; i < 9; i++) {
    let cx = bx + (i % 3) * cs + cs / 2, cy = by + Math.floor(i / 3) * cs + cs / 2, r = cs * 0.3;
    if (board[i] === 1) { stroke(...ORANGE); strokeWeight(6); line(cx - r, cy - r, cx + r, cy + r); line(cx - r, cy + r, cx + r, cy - r); }
    if (board[i] === 2) { noFill(); stroke(...STEEL); strokeWeight(5); circle(cx, cy, 2 * r); }
  }
  note(gameOver || (turn === 1 ? 'AI が考え中…' : '相手の番'), bx, by + 3 * cs + 28, gameOver ? ORANGE : DIMC, 15);
  note('いまの 1 手で読んだ局面：' + lastNodes, bx, by + 3 * cs + 54, INK, 14);
  note('ルールは完全にわかっていて、見まちがいも手のすべりもない。', 40, by + 3 * cs + 86, DIMC, 13);
  note('だから「全部の先を読む」計算だけで、一度も負けない。', 40, by + 3 * cs + 106, DIMC, 13);
  // ---- 右：押す仕事
  let asz = Math.min(half - 80, height - 330), ax = half + 40, ay = 130, s = asz / 100, o = tr.o;
  note('押して的に入れる：形・床の摩擦・接触の摩擦は毎回ちがう', ax, ay - 14, INK, 16);
  noStroke(); fill(250, 248, 244); rect(ax, ay, asz, asz); stroke(...LINEC); strokeWeight(1); noFill(); rect(ax, ay, asz, asz);
  noStroke(); fill(...TEAL, 60); circle(ax + GOAL_P[0] * s, ay + GOAL_P[1] * s, GOAL_R * 2 * s); stroke(...TEAL); strokeWeight(2); noFill(); circle(ax + GOAL_P[0] * s, ay + GOAL_P[1] * s, GOAL_R * 2 * s);
  stroke(...DIMC, 140); strokeWeight(1.5); polyline(tr.path.map(([x, y]) => [ax + x * s, ay + y * s]));
  let ws = worldVerts(o); fill(...(tr.done === 'ok' ? TEAL : tr.done ? CRIM : GOLD)); stroke(...INK); strokeWeight(1.5);
  beginShape(); for (let [x, y] of ws) vertex(ax + x * s, ay + y * s); endShape(CLOSE);
  noFill(); stroke(...STEEL); strokeWeight(1.5); circle(ax + tr.ox * s, ay + tr.oy * s, 10);   // センサが見た位置
  noStroke(); fill(...ORANGE); circle(ax + tr.pu.x * s, ay + tr.pu.y * s, tr.pu.r * 2 * s);
  note('床の摩擦 μ = ' + fmtN(tr.mu, 2) + '　青い輪 = センサが見た位置　' + (tr.done ? (tr.done === 'ok' ? '成功！' : '失敗：' + tr.done) : fmtN(tr.k * PUSH_DT, 1) + ' 秒'), ax, ay + asz + 24, tr.done === 'ok' ? TEAL : tr.done ? CRIM : DIMC, 14);
  // ---- 下：くらべる表
  let ty = Math.max(by + 3 * cs + 60, ay + asz + 50), games = ttt.win + ttt.draw + ttt.lose;
  panelBox(30, ty, width - 60, 112);
  let col = [40, 330, 790, 960].map((v) => 30 + ((width - 60) * v) / 1220);
  note('', 0, 0); fill(...DIMC); textSize(13);
  ['', '1 回の計算（1 手 / 1 試行）', '成功の割合', 'これまで'].forEach((h, i) => note(h, col[i], ty + 26, DIMC, 13));
  note('三目並べ（頭を使う）', col[0], ty + 56, ORANGE, 16);
  note('平均 ' + (ttt.moves ? Math.round(ttt.nodes / ttt.moves) : 0) + ' 局面を先読み（αβ なしの全部は ' + FULL_TREE + '）', col[1], ty + 56, INK, 14);
  note(games ? fmtN((100 * (ttt.win + ttt.draw)) / games, 0) + ' %' : '—', col[2], ty + 56, INK, 18);
  note(games + ' 局：勝ち ' + ttt.win + '・引き分け ' + ttt.draw + '・負け ' + ttt.lose, col[3], ty + 56, INK, 14);
  note('押して入れる（体を使う）', col[0], ty + 90, STEEL, 16);
  note('平均 ' + (pushTally.n ? Math.round(pushTally.steps / pushTally.n) : 0) + ' 歩の物理（接触と摩擦）を計算', col[1], ty + 90, INK, 14);
  note(pushTally.n ? fmtN((100 * pushTally.ok) / pushTally.n, 0) + ' %' : '—', col[2], ty + 90, INK, 18);
  note(pushTally.n + ' 回：成功 ' + pushTally.ok + '・失敗 ' + (pushTally.n - pushTally.ok), col[3], ty + 90, INK, 14);
  for (let i = 0; i < recent.length; i++) { noStroke(); fill(...(recent[i] ? TEAL : CRIM)); rect(col[3] + i * 7, ty + 98, 5, 8); }
  note('チェスや計算は「ルールが全部わかっている世界」。押す・つかむは、見えない摩擦や形のちがいと毎回つきあう', 30, ty + 140, DIMC, 13);
  drawSelfTest();
}

function keyPressed() {
  if (key === ' ') running = !running;
  if (key === 'f' || key === 'F') fast = !fast;
  if (key === UP_ARROW) sensSd = Math.min(3, sensSd + 0.5);
  if (key === DOWN_ARROW) sensSd = Math.max(0, sensSd - 0.5);
  if (key === 'r' || key === 'R') resetAll();
  return false;
}

// やってみよう
// 1. F で早送りして 50 回ずつためそう。センサのノイズを 0 にすると成功の割合は？ 3 cm では？
// 2. minimax の prune を false にすると、読む局面の数は何倍になる？（それでも一瞬で終わる）
// 3. GOAL_R（的の半径）を 2 にすると？ 人間なら的が小さくても、ゆっくり押せば入れられる
// 4. 失敗した試行の軌跡を見て、何が起きたか（回りすぎ・押しすぎ・見まちがい）を言葉にしよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(720);
  let b = new Array(9).fill(0);
  nodeCount = 0; let vFull = minimax(b, 1, -2, 2, false), nFull = nodeCount; nodeCount = 0; let vAB = minimax(b, 1, -2, 2, true), nAB = nodeCount;
  FULL_TREE = nFull;
  check('三目並べの空の盤の値 = 0（両者が最善なら引き分け）：全部読んでも αβ でも同じ', vFull === 0 && vAB === 0);
  check('αβ 枝刈りは読む局面を減らす：' + nFull + ' → ' + nAB + '（1/10 未満）', nAB * 10 < nFull);
  let okSame = true;
  for (let k = 0; k < 30; k++) {
    let bb = new Array(9).fill(0), who = 1, moves = rndInt(1, 5);
    for (let m = 0; m < moves && !winnerOf(bb); m++) { let free = []; for (let i = 0; i < 9; i++) if (!bb[i]) free.push(i); bb[free[rndInt(0, free.length - 1)]] = who; who = 3 - who; }
    if (minimax(bb, who, -2, 2, true) !== minimax(bb, who, -2, 2, false)) okSame = false;
  }
  check('でたらめな 30 の局面で、αβ の値 = 全部読んだ値', okSame);
  let pp = polyProps([[-1, -1], [1, -1], [1, 1], [-1, 1]]);
  check('多角形の道具：2×2 の正方形は 面積 4・重心 (0, 0)・慣性モーメント 8/3', near(pp.area, 4, 1e-12) && near(pp.cx, 0, 1e-12) && near(pp.cy, 0, 1e-12) && near(pp.inertia, 8 / 3, 1e-12));
  let sq = { vs: [[-3, -3], [3, -3], [3, 3], [-3, 3]], x: 50, y: 50, th: 0, vx: 200, vy: 0, om: 0, mass: 1, inertia: 6, rmax: 4.25 }, far = { x: -100, y: -100, r: 1, vx: 0, vy: 0 }, x0 = sq.x;
  for (let k = 0; k < 2400 && (sq.vx !== 0 || sq.vy !== 0); k++) pushStep(sq, far, 0.5, 0.5, 981);
  let dExact = (200 * 200) / (2 * 0.5 * 981);
  check('床の摩擦ですべる物は v²/(2μg) = ' + fmtN(dExact, 3) + ' cm で止まる（2% 以内）', Math.abs(sq.x - x0 - dExact) / dExact < 0.02);
  let fr = { vs: sq.vs, x: 50, y: 50, th: 0, vx: 12, vy: -5, om: 0.3, mass: 1, inertia: 6, rmax: 4.25 };
  for (let k = 0; k < 100; k++) pushStep(fr, far, 0, 0, 981);
  check('摩擦 0・接触なし：速度と回転はそのまま（運動量の保存）', fr.vx === 12 && fr.vy === -5 && fr.om === 0.3);
  let sq2 = { vs: sq.vs, x: 50, y: 50, th: 0, vx: 0, vy: 0, om: 0, mass: 1, inertia: 6, rmax: 4.25 }, pu = { x: 45, y: 50, r: 2.5, vx: 20, vy: 0 };
  for (let k = 0; k < 240; k++) { pu.x += pu.vx * PUSH_DT; pushStep(sq2, pu, 0.5, 0.5, 981); }
  check('正方形の真ん中をまっすぐ押すと、回らずに前へ進む', Math.abs(sq2.om) < 1e-12 && Math.abs(sq2.th) < 1e-12 && sq2.x > 60);
  reportSelfTest();
}

// ==================================================
// ここから下は「フィジカル AI の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（工房の朝：明るい灰色の作業台、信号のオレンジ = 行動・命令、鋼の青 = 知覚・センサ）
const BG = [236, 233, 227];             // 背景（あたたかい明るい灰色）
const INK = [34, 36, 42];               // 文字（濃い墨色）
const ORANGE = [226, 100, 28], STEEL = [44, 98, 150], TEAL = [20, 130, 112], PLUM = [132, 72, 156], GOLD = [184, 134, 10], CRIM = [200, 50, 60];
const DIMC = [112, 108, 102], PANEL = [224, 220, 212], LINEC = [184, 178, 168], OKC = [34, 136, 70];
function clampv(v, a, b) { return v < a ? a : v > b ? b : v !== v ? a : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function wrapPi(a) { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; }   // 角度を −π〜π に
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { noStroke(); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 実験をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数（mulberry32）
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndInt(a, b) { return a + Math.floor(rnd() * (b - a + 1)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
function sampleFrom(p) { let u = rnd() * sumOf(p), c = 0; for (let i = 0; i < p.length; i++) { c += p[i]; if (u < c) return i; } return p.length - 1; }   // 確率 p[i] で i を返す
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); noFill(); rect(g.x, g.y, g.w, g.h);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(+v.toPrecision(4), g.x - 5, gY(g, v));
  textAlign(LEFT, BASELINE); fill(...INK); textSize(13);
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 32); text(yl, g.x, g.y - 8);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く（空の beginShape を作らない）
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xOf) {   // arr[i] を x = xOf(i)（なければ i）に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xOf ? xOf(i) : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { noStroke(); fill(...c); rect(x, y - 5, 16, 10, 2); fill(...INK); text(s, x + 22, y); y += 20; }
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印
  let L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 7;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  push(); noStroke(); fill(drawingContext.strokeStyle); triangle(x2, y2, x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5, x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5); pop();
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function noNaN(v) { return Array.isArray(v) || ArrayBuffer.isView(v) ? Array.from(v).every(noNaN) : !(typeof v === 'number' && v !== v); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : CRIM)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
