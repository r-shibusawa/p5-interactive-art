// ============================================
// 08 関節で命令するか、手先で命令するか ─ 「行動」の表し方
// 同じ 3 リンクのアームが同じ目標へ。行動を ① 関節角の変化 Δq（3 つの数）② 手先の変化 Δx（2 つの数、ヤコビアンで Δq に直す）
// ③ 目標の位置（2 つの数、毎回同じ。下の制御器が動かす）で表すと、動き方も、記録した行動の使い回しやすさも変わる
// 順運動学・逆運動学・ヤコビアンそのものはシリーズ 21 の 00〜02。ここではアームは「行動の表し方」をくらべる道具
// クリック 目標を置く / スペース でたらめな目標 / A 自動で次の目標 / L 記録した行動を、リンクの長さがちがう別のロボットで再生 / R はじめから
// ============================================

const LINKS = [130, 110, 80];             // ★ リンクの長さ（px）
const OTHER = [100, 150, 60];              // ★ 「別のロボット」のリンクの長さ
const Q0 = [0.9, -0.6, -0.5];             // 出発の関節角
const MAXDQ = 0.03, MAXDX = 3;            // ★ 1 歩で動ける量（関節 rad、手先 px）
const MODES = [
  { name: '① 関節角の変化 Δq', dims: 3 }, { name: '② 手先の変化 Δx', dims: 2 }, { name: '③ 目標の位置 x*', dims: 2 }];
let goal = [150, -150], arms = [], replay = null, base = [0, 0], sc = 1, autoNext = true, doneAt = -1;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  seedRng(78); restart();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart() { arms = MODES.map((m) => ({ q: Q0.slice(), path: [fk(LINKS, Q0)], acts: [], done: false })); replay = null; }
// ★ 順運動学：関節角 q → 手先の位置
function fk(ls, q) { let x = 0, y = 0, a = 0; for (let i = 0; i < ls.length; i++) { a += q[i]; x += ls[i] * Math.cos(a); y += ls[i] * Math.sin(a); } return [x, y]; }
function jointsXY(ls, q) { let pts = [[0, 0]], x = 0, y = 0, a = 0; for (let i = 0; i < ls.length; i++) { a += q[i]; x += ls[i] * Math.cos(a); y += ls[i] * Math.sin(a); pts.push([x, y]); } return pts; }
// ★ ヤコビアン J（2 × 3）：関節 i を少し回すと手先がどちらへ動くか
function jacobian(ls, q) {
  let J = [[0, 0, 0], [0, 0, 0]], a = 0, cum = [];
  for (let i = 0; i < ls.length; i++) { a += q[i]; cum.push(a); }
  for (let i = 0; i < ls.length; i++) for (let k = i; k < ls.length; k++) { J[0][i] -= ls[k] * Math.sin(cum[k]); J[1][i] += ls[k] * Math.cos(cum[k]); }
  return J;
}
// ★ 減衰つき最小二乗（DLS）：Δq = Jᵀ (J Jᵀ + λ² I)⁻¹ Δx。手先を Δx 動かす関節の動かし方
function dlsStep(ls, q, dx, lam) {
  let J = jacobian(ls, q), a = J[0][0] ** 2 + J[0][1] ** 2 + J[0][2] ** 2 + lam * lam, b = J[0][0] * J[1][0] + J[0][1] * J[1][1] + J[0][2] * J[1][2], d = J[1][0] ** 2 + J[1][1] ** 2 + J[1][2] ** 2 + lam * lam, det = a * d - b * b;
  let y0 = (d * dx[0] - b * dx[1]) / det, y1 = (-b * dx[0] + a * dx[1]) / det;
  return [0, 1, 2].map((i) => J[0][i] * y0 + J[1][i] * y1);
}
function solveIK(ls, q, tgt) {   // 目標の関節角を DLS のくり返しで（1 回 10 px ずつ）。いちばん近い回り方に直す
  let z = q.slice(); for (let k = 0; k < 300; k++) { let p = fk(ls, z), dq = dlsStep(ls, z, clipVec([tgt[0] - p[0], tgt[1] - p[1]], 10), 5); z = z.map((v, i) => v + dq[i]); }
  return z.map((v, i) => q[i] + wrapPi(v - q[i]));
}
function clipVec(v, m) { let n = Math.hypot(...v); return n > m ? v.map((x) => (x * m) / n) : v; }
// ★ 3 つの「方策」。それぞれ違う形の行動を出す
function actJoint(ls, q, qGoal) { return clipVec(qGoal.map((g, i) => 0.08 * (g - q[i])), MAXDQ); }   // Δq（3 つ）
function actHand(ls, q, tgt) { let p = fk(ls, q); return clipVec([0.08 * (tgt[0] - p[0]), 0.08 * (tgt[1] - p[1])], MAXDX); }   // Δx（2 つ）
function actTarget(tgt) { return tgt.slice(); }                                                // x*（2 つ、毎回同じ）
// ★ 行動をロボットに渡す：Δq はそのまま、Δx はヤコビアンで Δq に、x* は下の制御器（手先を少しずつ近づける）へ
function applyAct(ls, q, mode, a) {
  let dq = mode === 0 ? a : mode === 1 ? dlsStep(ls, q, a, 5) : clipVec(dlsStep(ls, q, clipVec([0.3 * (a[0] - fk(ls, q)[0]), 0.3 * (a[1] - fk(ls, q)[1])], 12), 20), 0.06);
  return q.map((v, i) => v + dq[i]);
}
function stepArms() {
  let qGoal = arms.qGoal || (arms.qGoal = solveIK(LINKS, Q0, goal));
  arms.forEach((A, m) => {
    if (A.done) return;
    let a = m === 0 ? actJoint(LINKS, A.q, qGoal) : m === 1 ? actHand(LINKS, A.q, goal) : actTarget(goal);
    A.acts.push(a); A.q = applyAct(LINKS, A.q, m, a); let p = fk(LINKS, A.q); A.path.push(p);
    if (Math.hypot(p[0] - goal[0], p[1] - goal[1]) < 0.5 || A.acts.length > 400) A.done = true;
  });
}
function runReplay(ls, mode, acts) { let q = Q0.slice(), path = [fk(ls, q)]; for (let a of acts) { q = applyAct(ls, q, mode, a); path.push(fk(ls, q)); } return path; }

function draw() {
  background(...BG);
  stepArms();
  hudTitle('行動の表し方：関節で命令する？ 手先で命令する？ 目標だけ渡す？', 'クリック 目標を置く　スペース でたらめな目標　A 自動で次の目標 ' + (autoNext ? 'ON' : 'OFF') + '　L 記録した行動を、リンクの長さがちがう別のロボットで再生　R はじめから');
  sc = Math.min(1, (height - 140) / 2 / 330, width * 0.25 / 330); base = [width * 0.27, 100 + (height - 120) / 2];
  let cols = [PLUM, ORANGE, TEAL], T = (p) => [base[0] + p[0] * sc, base[1] + p[1] * sc];
  noStroke(); fill(...PANEL); circle(base[0], base[1], 2 * (LINKS[0] + LINKS[1] + LINKS[2]) * sc);
  if (arms.every((A) => A.done)) { if (doneAt < 0) doneAt = frameCount; if (autoNext && !replay && frameCount - doneAt > 90) randomGoal(); }
  arms.forEach((A, m) => {
    stroke(...cols[m], 170); strokeWeight(2.5); polyline(A.path.map(T));
    let js = jointsXY(LINKS, A.q).map(T); stroke(...cols[m], 120); strokeWeight(7); polyline(js);
    noStroke(); fill(...cols[m]); for (let p of js) circle(p[0], p[1], 9);
  });
  if (replay) replay.forEach((path, m) => { stroke(...cols[m]); strokeWeight(1.5); drawingContext.setLineDash([4, 5]); polyline(path.map(T)); drawingContext.setLineDash([]); let e = T(path[path.length - 1]); noFill(); circle(e[0], e[1], 14); });
  if (replay) { stroke(...DIMC, 120); strokeWeight(5); polyline(jointsXY(OTHER, Q0).map(T)); }
  noStroke(); fill(...INK); let gq = T(goal); circle(gq[0], gq[1], 8); noFill(); stroke(...INK); circle(gq[0], gq[1], 22);
  noStroke(); fill(...STEEL); rect(base[0] - 30, base[1] - 10, 60, 20, 4);
  // ---- 右：行動の中身
  let px = width * 0.55, pw = width - px - 40;
  MODES.forEach((md, m) => {
    let y = 110 + m * ((height - 260) / 3), A = arms[m], last = A.acts[A.acts.length - 1] || [];
    note(md.name + '　（' + md.dims + ' つの数）', px, y, cols[m], 16);
    note('いまの行動：[' + last.map((v) => fmtN(v, m === 0 ? 3 : 1)).join(', ') + ']　' + A.acts.length + ' 歩' + (A.done ? '（着いた）' : ''), px, y + 22, INK, 13);
    let g = { x: px + 40, y: y + 36, w: pw - 40, h: (height - 260) / 3 - 70, x0: 0, x1: Math.max(60, A.acts.length), y0: m === 0 ? -MAXDQ : m === 1 ? -MAXDX : -300, y1: m === 0 ? MAXDQ : m === 1 ? MAXDX : 300 };
    plotAxes(g, '', '', [], [g.y0, 0, g.y1]);
    for (let d = 0; d < md.dims; d++) drawCurve(g, A.acts.map((a) => a[d]), [cols[m][0] * (0.5 + 0.25 * d), cols[m][1] * (0.5 + 0.25 * d), cols[m][2] * (0.5 + 0.25 * d)], 1.5);
  });
  let ny = height - 110;
  if (replay) note('別のロボット（リンク ' + OTHER.join('・') + '）で同じ行動の列を再生（点線）。目標からのずれ：' + replay.map((p, m) => ['①', '②', '③'][m] + ' ' + fmtN(Math.hypot(p[p.length - 1][0] - goal[0], p[p.length - 1][1] - goal[1]), 1) + ' px').join('　'), px, ny, INK, 13);
  else note('L：ここで記録した行動を、体のちがう別のロボットで再生してみる', px, ny, DIMC, 13);
  note('① は体の形にしばられる。③ は「手先の言葉」なので、ほかの体でも意味が通じる', px, ny + 24, DIMC, 13);
  note('（いろいろなロボットのデータを集めて学ぶ話 → シリーズ 74・77）', px, ny + 46, DIMC, 13);
  drawSelfTest();
}

function newGoal(g) { goal = g; restart(); doneAt = -1; }
function randomGoal() { let a = -Math.PI * rnd(), r = 90 + 180 * rnd(); newGoal([r * Math.cos(a), r * Math.sin(a)]); }
function mousePressed() {
  let p = [(mouseX - base[0]) / sc, (mouseY - base[1]) / sc], r = Math.hypot(p[0], p[1]);
  if (mouseX < width * 0.52 && mouseY > 90 && r > 60 && r < LINKS[0] + LINKS[1] + LINKS[2] - 10) newGoal(p);
}
function keyPressed() {
  if (key === ' ') randomGoal();
  if (key === 'a' || key === 'A') autoNext = !autoNext;
  if ((key === 'l' || key === 'L') && arms.every((A) => A.done)) replay = arms.map((A, m) => runReplay(OTHER, m, A.acts));
  if (key === 'r' || key === 'R') { restart(); doneAt = -1; }
  return false;
}

// やってみよう
// 1. 3 つの手先の道（線）をくらべよう。どれがまっすぐ？ ① はなぜ曲がる？
// 2. 全部着いたら L。別の体で同じ行動を再生すると、どの表し方が目標に届く？
// 3. MAXDQ を 0.01 にすると ① はどうなる？ MAXDX を 10 にすると ② は？
// 4. 行動の数の多さ（3 つ・2 つ）と、記録のしやすさ・学びやすさの関係を考えよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(780);
  let okJ = true;
  for (let k = 0; k < 20; k++) {
    let q = [rnd() * 6 - 3, rnd() * 6 - 3, rnd() * 6 - 3], J = jacobian(LINKS, q), h = 1e-6;
    for (let i = 0; i < 3; i++) { let qp = q.slice(), qm = q.slice(); qp[i] += h; qm[i] -= h; let a = fk(LINKS, qp), b = fk(LINKS, qm); if (Math.abs((a[0] - b[0]) / (2 * h) - J[0][i]) > 1e-5 || Math.abs((a[1] - b[1]) / (2 * h) - J[1][i]) > 1e-5) okJ = false; }
  }
  check('ヤコビアン = 中心差分（20 個のでたらめな姿勢）', okJ);
  check('順運動学：全部 0 度なら手先は (130 + 110 + 80, 0)', near(fk(LINKS, [0, 0, 0])[0], 320, 1e-12) && near(fk(LINKS, [0, 0, 0])[1], 0, 1e-12));
  let okD = true;
  for (let k = 0; k < 30; k++) { let q = [rnd() * 2, -rnd() * 2, -rnd() * 2], p = fk(LINKS, q), t = [p[0] + 20 * (rnd() - 0.5), p[1] + 20 * (rnd() - 0.5)], q2 = q.map((v, i) => v + dlsStep(LINKS, q, [t[0] - p[0], t[1] - p[1]], 5)[i]), p2 = fk(LINKS, q2); if (Math.hypot(p2[0] - t[0], p2[1] - t[1]) >= Math.hypot(p[0] - t[0], p[1] - t[1])) okD = false; }
  check('DLS の 1 歩で、手先は目標に近づく（30 回）', okD);
  let keepG = goal; goal = [150, -150]; restart();
  for (let k = 0; k < 400 && !arms.every((A) => A.done); k++) stepArms();
  let errs = arms.map((A) => { let p = A.path[A.path.length - 1]; return Math.hypot(p[0] - goal[0], p[1] - goal[1]); });
  check('3 つの表し方とも目標に着く（ずれ < 1 px）', errs.every((e) => e < 1));
  let s0 = arms[1].path[0], dev = 0, L = Math.hypot(goal[0] - s0[0], goal[1] - s0[1]);
  for (let p of arms[1].path) dev = Math.max(dev, Math.abs((p[0] - s0[0]) * (goal[1] - s0[1]) - (p[1] - s0[1]) * (goal[0] - s0[0])) / L);
  check('② 手先の変化で命令すると、手先はほぼまっすぐ進む（直線からのずれ ' + fmtN(dev, 2) + ' px < 距離の 2%）', dev < 0.02 * L);
  check('記録した行動の数 = 歩いた数（各表し方）', arms.every((A) => A.acts.length === A.path.length - 1));
  let rp = arms.map((A, m) => runReplay(OTHER, m, A.acts)), miss = rp.map((p) => Math.hypot(p[p.length - 1][0] - goal[0], p[p.length - 1][1] - goal[1]));
  check('別の体で再生：① 関節の行動は外れ（' + fmtN(miss[0], 1) + ' px > 10）、③ 目標の位置は届く（< 2 px）', miss[0] > 10 && miss[2] < 2);
  goal = keepG;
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
