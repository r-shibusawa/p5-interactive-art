// ============================================
// 04 RANSAC で床を見つける ─ 点群の中から「床の平面」を探す。ただし床でない点（箱や棚）がたくさん混ざっている
//   最小二乗（全部の点にいちばん近い平面）は、外れ値に引っぱられて傾く
//   RANSAC：でたらめに 3 点選ぶ → 平面を作る → その平面の近く（しきい値以内）にある点を数える、をくり返し、いちばん多いものを選ぶ
//   必要な回数 N = log(1 − p) / log(1 − w³)（w = 床の点の割合、p = 一度は 3 点とも床から選べる確率）
// スペース 1 回 / A 自動 / ↑↓ 外れ値の割合 / ← → しきい値 / R 新しい点群 / ドラッグ 回す
// ============================================

const N_PTS = 500;                      // ★ 点の数
let outFrac = 0.4;                      // ★ 外れ値の割合
let thr = 0.03;                         // ★ しきい値（m）：平面からこれ以内なら「床の仲間」
const P_OK = 0.99;                      // ★ 成功させたい確率 p
const TRUE_N = vUnit([0.12, 1, -0.07]); // 本当の床の向き（少し傾いている）
let cloud3 = [], isOut = [], iter = 0, best = null, cand = null, hist = [], lsAll = null, refined = null, auto = true, seedNo = 1, yaw = -0.6, pitchV = 0.5, dragFrom = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  makeCloud();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

// ★ 点群：床の点（ノイズ 1 cm）と、床より上の外れ値（片側にかたまった箱と棚、ばらばらのごみ）
function genCloud(frac, sd) {
  seedRng(sd); let out = [], flag = [], nOut = Math.round(N_PTS * frac), ex = vUnit(vCross(TRUE_N, [0, 0, 1])), ez = vCross(ex, TRUE_N);
  for (let i = 0; i < N_PTS - nOut; i++) { let a = rndIn(-2, 2), b = rndIn(-2, 2), h = 0.01 * randn(); out.push(vAdd(vAdd(vMul(ex, a), vMul(ez, b)), vMul(TRUE_N, h))); flag.push(false); }
  for (let i = 0; i < nOut; i++) {
    let p, r = rnd();
    if (r < 0.45) p = [rndIn(0.6, 1.8), rndIn(0.2, 1.4), rndIn(0.6, 1.8)];          // 右奥の棚
    else if (r < 0.8) p = [rndIn(-1.6, -0.6), rndIn(0.1, 0.7), rndIn(0.8, 1.6)];     // 箱
    else p = [rndIn(-2, 2), rndIn(0.1, 1.6), rndIn(-2, 2)];                          // ごみ
    let base = vAdd(vMul(ex, p[0]), vMul(ez, p[2])); out.push(vAdd(base, vMul(TRUE_N, p[1]))); flag.push(true);
  }
  return { pts: out, flag };
}
function planeFrom3(a, b, c) { let n = vCross(vSub(b, a), vSub(c, a)), L = vLen(n); if (L < 1e-12) return null; n = vMul(n, 1 / L); if (n[1] < 0) n = vMul(n, -1); return { n, d: -vDot(n, a) }; }
function planeDist(pl, p) { return Math.abs(vDot(pl.n, p) + pl.d); }
function fitLS(pts) { let r = pcaNormal(pts), n = r.n[1] < 0 ? vMul(r.n, -1) : r.n; return { n, d: -vDot(n, r.mean) }; }   // 最小二乗（全部の点への距離² の和が最小 = PCA）
function countIn(pl, pts, th) { let c = 0; for (let p of pts) if (planeDist(pl, p) < th) c++; return c; }
// ★ RANSAC の 1 回
function ransacStep(pts, th, st) {
  let i = Math.floor(rnd() * pts.length), j = Math.floor(rnd() * pts.length), k = Math.floor(rnd() * pts.length);
  let pl = i !== j && j !== k && i !== k ? planeFrom3(pts[i], pts[j], pts[k]) : null, c = pl ? countIn(pl, pts, th) : 0;
  st.cand = { pl, idx: [i, j, k], c };
  if (pl && (!st.best || c > st.best.c)) st.best = { pl, c };
  return st;
}
function needIters(w, p) { return Math.ceil(Math.log(1 - p) / Math.log(1 - w * w * w)); }
function angDeg(a, b) { return (Math.acos(clampv(Math.abs(vDot(a, b)), 0, 1)) * 180) / Math.PI; }
function runRansac(pts, th, iters, sd) {   // まとめて回す（自己テスト用）→ 最後に仲間の点だけで最小二乗
  seedRng(sd); let st = { best: null }; for (let k = 0; k < iters; k++) ransacStep(pts, th, st);
  return fitLS(pts.filter((p) => planeDist(st.best.pl, p) < th));
}
function makeCloud() {
  let g = genCloud(outFrac, seedNo); cloud3 = g.pts; isOut = g.flag; lsAll = fitLS(cloud3);
  seedRng(1000 + seedNo); iter = 0; best = null; cand = null; hist = []; refined = null;
}

function draw() {
  background(...BG);
  let need = needIters(1 - outFrac, P_OK);
  if (auto && frameCount % 6 === 0 && iter < 300) doIter(need);
  hudTitle('RANSAC で床を見つける：外れ値だらけの点群から平面を選ぶ', 'スペース 1 回　A 自動 ' + (auto ? 'ON' : 'OFF') + '　↑↓ 外れ値の割合 ' + Math.round(outFrac * 100) + '%　← → しきい値 ' + fmtN(thr * 100, 0) + ' cm　R 新しい点群　ドラッグ 回す');
  let vw = makeView(yaw, pitchV, 6.5, Math.min(width, height) * 1.05, width * 0.31, height * 0.5, [0, 0.3, 0]);
  // 平面を格子で描く
  drawPlane(vw, lsAll, CORAL); if (best) drawPlane(vw, refined || best.pl, LID);
  let st = best ? (refined || best.pl) : null;
  for (let i = 0; i < cloud3.length; i++) {
    let q = viewPt(vw, cloud3[i]); if (!q) continue;
    let inl = st && planeDist(st, cloud3[i]) < thr; noStroke(); fill(...(inl ? LID : isOut[i] ? MAG : DIMC)); circle(q[0], q[1], inl ? 5 : 4);
  }
  if (cand && cand.pl) { stroke(...AMB); strokeWeight(2); let q = cand.idx.map((i) => viewPt(vw, cloud3[i])); for (let k = 0; k < 3; k++) if (q[k] && q[(k + 1) % 3]) line(q[k][0], q[k][1], q[(k + 1) % 3][0], q[(k + 1) % 3][1]); }
  // ---- 右：数字とグラフ
  let rx = width * 0.63, ry = 120;
  note('点 ' + N_PTS + ' 個：灰 = 床、マゼンタ = 外れ値、緑 = 選んだ平面の仲間', rx, ry, INK, 13);
  note('コーラルの面 = 最小二乗（全部の点）：傾きの誤差 ' + fmtN(angDeg(lsAll.n, TRUE_N), 1) + '°', rx, ry + 30, CORAL, 15);
  note('緑の面 = RANSAC ' + iter + ' 回：' + (best ? '仲間 ' + best.c + ' 個、誤差 ' + fmtN(angDeg((refined || best.pl).n, TRUE_N), 2) + '°' : 'まだ'), rx, ry + 54, LID, 15);
  if (cand) note('いまの 3 点（黄）：仲間 ' + cand.c + ' 個' + (cand.idx.every((i) => !isOut[i]) ? '（3 点とも床！）' : ''), rx, ry + 78, AMB, 14);
  let g = { x: rx + 30, y: ry + 120, w: width - rx - 70, h: 170, x0: 0, x1: Math.max(40, iter), y0: 0, y1: N_PTS };
  plotAxes(g, '回数', '仲間の数（細 = その回、太 = いちばん良い）', [0, Math.round(g.x1 / 2), g.x1], [0, 250, 500]);
  drawCurve(g, hist.map((h) => h[0]), DIMC, 1); drawCurve(g, hist.map((h) => h[1]), LID, 2.5);
  stroke(...AMB); strokeWeight(1); let xn = gX(g, need); line(xn, g.y, xn, g.y + g.h); note('必要な回数 ' + need, xn + 4, g.y + 14, AMB, 12);
  let ty = g.y + g.h + 60;
  note('N = log(1 − p) / log(1 − w³)　（p = ' + P_OK + '）', rx, ty, INK, 14);
  [0.9, 0.7, 0.6, 0.5, 0.3].forEach((w, k) => note('床の割合 w = ' + w + ' → N = ' + needIters(w, P_OK) + ' 回', rx, ty + 24 + k * 20, w === Math.round((1 - outFrac) * 10) / 10 ? AMB : DIMC, 13));
  note('3 点とも床から選べる確率は w³。外れ値が多いと急に回数が増える', rx, ty + 136, DIMC, 13);
  drawSelfTest();
}
function doIter(need) {
  let s = { best, cand }; ransacStep(cloud3, thr, s); best = s.best; cand = s.cand; iter++;
  hist.push([cand.c, best ? best.c : 0]);
  refined = iter >= need ? fitLS(cloud3.filter((p) => planeDist(best.pl, p) < thr)) : null;   // 決まったら仲間だけで最小二乗
}
function drawPlane(vw, pl, col) {
  let ex = vUnit(vCross(pl.n, [0, 0, 1])), ez = vCross(ex, pl.n), o = vMul(pl.n, -pl.d);
  stroke(...col, 190); strokeWeight(1.2);
  for (let k = -4; k <= 4; k++) {
    let s = k * 0.5;
    viewLine(vw, vAdd(o, vAdd(vMul(ex, s), vMul(ez, -2))), vAdd(o, vAdd(vMul(ex, s), vMul(ez, 2))));
    viewLine(vw, vAdd(o, vAdd(vMul(ez, s), vMul(ex, -2))), vAdd(o, vAdd(vMul(ez, s), vMul(ex, 2))));
  }
}

function mousePressed() { dragFrom = [mouseX, mouseY, yaw, pitchV]; }
function mouseDragged() { if (dragFrom) { yaw = dragFrom[2] + (mouseX - dragFrom[0]) * 0.008; pitchV = clampv(dragFrom[3] + (mouseY - dragFrom[1]) * 0.006, -0.2, 1.45); } }
function mouseReleased() { dragFrom = null; }
function keyPressed() {
  if (key === ' ') { auto = false; doIter(needIters(1 - outFrac, P_OK)); }
  if (key === 'a' || key === 'A') auto = !auto;
  if (key === 'r' || key === 'R') { seedNo++; makeCloud(); }
  if (key === UP_ARROW) { outFrac = Math.min(0.7, Math.round((outFrac + 0.1) * 10) / 10); makeCloud(); }
  if (key === DOWN_ARROW) { outFrac = Math.max(0, Math.round((outFrac - 0.1) * 10) / 10); makeCloud(); }
  if (key === RIGHT_ARROW) { thr = Math.min(0.2, Math.round((thr + 0.01) * 100) / 100); makeCloud(); }
  if (key === LEFT_ARROW) { thr = Math.max(0.01, Math.round((thr - 0.01) * 100) / 100); makeCloud(); }
  return false;
}

// やってみよう
// 1. 外れ値を 70% にすると、必要な回数は？ 本当にそのくらいで見つかるか数えよう
// 2. しきい値を 1 cm と 20 cm にすると、緑の仲間はどう変わる？（小さすぎると床でも外れ、大きすぎると箱も入る）
// 3. 最小二乗の平面（コーラル）はどちらへ傾く？ 外れ値のかたまりの位置と関係がある？
// 4. 床が 2 枚ある（段差）点群を作ると、RANSAC はどちらを選ぶ？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(720);
  let worst = 0; for (let k = 0; k < 100; k++) { let a = [randn(), randn(), randn()], b = [randn(), randn(), randn()], c = [randn(), randn(), randn()], pl = planeFrom3(a, b, c); if (pl) worst = Math.max(worst, planeDist(pl, a), planeDist(pl, b), planeDist(pl, c)); }
  check('3 点から作った平面は 3 点を通る（100 組、1e-12）', worst < 1e-12);
  let g = genCloud(0.4, 1), fit = runRansac(g.pts, 0.03, needIters(0.6, 0.99) * 3, 99), ls = fitLS(g.pts), eR = angDeg(fit.n, TRUE_N), eL = angDeg(ls.n, TRUE_N);
  check('外れ値 40%：RANSAC の床の向きの誤差 ' + fmtN(eR, 2) + '° < 2°', eR < 2);
  check('外れ値 40%：最小二乗だけでは誤差 ' + fmtN(eL, 1) + '° > 2°（外れ値に引っぱられる）', eL > 2);
  let g0 = genCloud(0, 3), ls0 = fitLS(g0.pts);
  check('外れ値がなければ最小二乗でも誤差 < 1°', angDeg(ls0.n, TRUE_N) < 1);
  let flat = []; for (let k = 0; k < 50; k++) flat.push([rndIn(-1, 1), 0.5, rndIn(-1, 1)]);
  check('ぴったり平らな点の最小二乗 = 本当の向き（1e-9）', angDeg(fitLS(flat).n, [0, 1, 0]) < 1e-6 && near(fitLS(flat).d, -0.5, 1e-9));
  check('必要な回数の式：w = 0.6, p = 0.99 → 19 回、w = 0.5 → 35 回', needIters(0.6, 0.99) === 19 && needIters(0.5, 0.99) === 35);
  let hit = 0, n3 = 20000; for (let k = 0; k < n3; k++) { if (!g.flag[Math.floor(rnd() * N_PTS)] && !g.flag[Math.floor(rnd() * N_PTS)] && !g.flag[Math.floor(rnd() * N_PTS)]) hit++; }
  check('3 点とも床から選ばれる割合 ' + fmtN(hit / n3, 3) + ' ≈ w³ = 0.216', near(hit / n3, 0.216, 0.02));
  reportSelfTest();
}

// ==================================================
// ここから下は「空間知覚の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（点群の夜：黒い夜空に、LiDAR の緑と深さのマゼンタ）
const BG = [10, 12, 17];                // 背景（ほぼ黒）
const INK = [236, 240, 245];            // 文字（白）
const LID = [70, 236, 140], MAG = [226, 72, 176], SKY = [90, 180, 245], AMB = [250, 196, 84], VIO = [160, 132, 245], CORAL = [250, 120, 100];
const DIMC = [140, 148, 162], PANEL = [24, 28, 37], LINEC = [58, 66, 82];
function clampv(v, a, b) { return v < a ? a : v > b ? b : v !== v ? a : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(tt, sub) {            // 左上の見出しと操作の説明
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(tt, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { noStroke(); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function mixCol(a, b, u) { return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; }
// ★ 深さの色：近い = マゼンタ → 紫 → 青 → 遠い = 緑（u = 0〜1）
const DEPTH_STOPS = [[255, 80, 190], [170, 90, 245], [70, 150, 245], [50, 210, 190], [90, 240, 120]];
function depthCol(u) {
  u = clampv(u, 0, 1) * (DEPTH_STOPS.length - 1); let i = Math.min(DEPTH_STOPS.length - 2, Math.floor(u));
  return mixCol(DEPTH_STOPS[i], DEPTH_STOPS[i + 1], u - i);
}
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 実験をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数（mulberry32）
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let a = rngState;
  a = Math.imul(a ^ (a >>> 15), a | 1);
  a ^= a + Math.imul(a ^ (a >>> 7), a | 61);
  return ((a ^ (a >>> 14)) >>> 0) / 4294967296;
}
function rndInt(a, b) { return a + Math.floor(rnd() * (b - a + 1)); }
function rndIn(a, b) { return a + (b - a) * rnd(); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
// ---- 3 次元のベクトルと回転（行列は 3×3 の配列 [[..],[..],[..]]）
function vAdd(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
function vSub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function vMul(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
function vDot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function vCross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function vLen(a) { return Math.hypot(a[0], a[1], a[2]); }
function vUnit(a) { let L = vLen(a) || 1; return [a[0] / L, a[1] / L, a[2] / L]; }
function mMul(A, B) { let C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) C[i][j] += A[i][k] * B[k][j]; return C; }
function mVec(A, v) { return [A[0][0] * v[0] + A[0][1] * v[1] + A[0][2] * v[2], A[1][0] * v[0] + A[1][1] * v[1] + A[1][2] * v[2], A[2][0] * v[0] + A[2][1] * v[1] + A[2][2] * v[2]]; }
function mTr(A) { return [[A[0][0], A[1][0], A[2][0]], [A[0][1], A[1][1], A[2][1]], [A[0][2], A[1][2], A[2][2]]]; }
function mDet(A) { return A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1]) - A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0]) + A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0]); }
function rotXm(a) { let c = Math.cos(a), s = Math.sin(a); return [[1, 0, 0], [0, c, -s], [0, s, c]]; }
function rotYm(a) { let c = Math.cos(a), s = Math.sin(a); return [[c, 0, s], [0, 1, 0], [-s, 0, c]]; }
function rotZm(a) { let c = Math.cos(a), s = Math.sin(a); return [[c, -s, 0], [s, c, 0], [0, 0, 1]]; }
function orthoErr(A) {                 // RᵀR と単位行列のずれ（回転なら 0）
  let P = mMul(mTr(A), A), e = 0; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) e = Math.max(e, Math.abs(P[i][j] - (i === j ? 1 : 0))); return e;
}
// ---- 見るための視点（自前の透視投影）。世界は y が上。yaw = 左右に回す、pitch = 見下ろす角度
function makeView(yaw, pitch, dist, f, cx, cy, target) {
  return { rot: mMul(rotXm(-pitch), rotYm(yaw)), dist, f, cx, cy, tg: target || [0, 0, 0] };
}
function viewCam(vw, p) { let q = mVec(vw.rot, vSub(p, vw.tg)); return [q[0], -q[1], q[2] + vw.dist]; }   // 視点のカメラ座標（z = 奥行き）
function viewPt(vw, p) {               // 画面の [x, y, 奥行き]。視点の後ろなら null
  let c = viewCam(vw, p); if (c[2] < 0.05) return null;
  return [vw.cx + (vw.f * c[0]) / c[2], vw.cy + (vw.f * c[1]) / c[2], c[2]];
}
function viewLine(vw, a, b) {          // 線分を描く（視点の手前で切る）
  let ca = viewCam(vw, a), cb = viewCam(vw, b), nz = 0.05;
  if (ca[2] < nz && cb[2] < nz) return;
  if (ca[2] < nz) { let u = (nz - ca[2]) / (cb[2] - ca[2]); ca = [ca[0] + (cb[0] - ca[0]) * u, ca[1] + (cb[1] - ca[1]) * u, nz]; }
  if (cb[2] < nz) { let u = (nz - cb[2]) / (ca[2] - cb[2]); cb = [cb[0] + (ca[0] - cb[0]) * u, cb[1] + (ca[1] - cb[1]) * u, nz]; }
  line(vw.cx + (vw.f * ca[0]) / ca[2], vw.cy + (vw.f * ca[1]) / ca[2], vw.cx + (vw.f * cb[0]) / cb[2], vw.cy + (vw.f * cb[1]) / cb[2]);
}
// ---- 小さな線形代数（連立方程式、対称行列の固有値（ヤコビ法）、2×2 の特異値分解、2 次元のカブシュ法）
function solveLin(A, b) {              // A x = b をガウスの消去法（部分ピボット）で。解けなければ null
  let n = b.length, M = A.map((r, i) => r.concat([b[i]]));
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-14) return null;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = c + 1; r < n; r++) { let f = M[r][c] / M[c][c]; if (f !== 0) for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
  }
  let x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) { let s = M[r][n]; for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k]; x[r] = s / M[r][r]; }
  return x;
}
function jacobiEig(S) {                // 対称行列 → { vals: 大きい順, vecs: vecs[k] = k 番目の固有ベクトル }
  let n = S.length, A = S.map((r) => r.slice()), V = S.map((_, i) => S.map((__, j) => (i === j ? 1 : 0)));
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += A[i][j] * A[i][j];
    if (off < 1e-30) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(A[p][q]) < 1e-300) continue;
      let th = (A[q][q] - A[p][p]) / (2 * A[p][q]), tt = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(tt * tt + 1), s = tt * c;
      for (let k = 0; k < n; k++) { let akp = A[k][p], akq = A[k][q]; A[k][p] = c * akp - s * akq; A[k][q] = s * akp + c * akq; }
      for (let k = 0; k < n; k++) { let apk = A[p][k], aqk = A[q][k]; A[p][k] = c * apk - s * aqk; A[q][k] = s * apk + c * aqk; }
      for (let k = 0; k < n; k++) { let vkp = V[k][p], vkq = V[k][q]; V[k][p] = c * vkp - s * vkq; V[k][q] = s * vkp + c * vkq; }
    }
  }
  let idx = [...Array(n).keys()].sort((a, b) => A[b][b] - A[a][a]);
  return { vals: idx.map((i) => A[i][i]), vecs: idx.map((i) => V.map((r) => r[i])) };
}
function pcaNormal(pts) {              // 点の集まりの共分散 → いちばん小さい固有値の向き = 法線（PCA）
  let m = [0, 0, 0]; for (let p of pts) m = vAdd(m, p); m = vMul(m, 1 / Math.max(1, pts.length));
  let C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let p of pts) { let d = vSub(p, m); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C[i][j] += d[i] * d[j]; }
  let e = jacobiEig(C); return { n: e.vecs[2], mean: m, vals: e.vals };
}
function svd2(a, b, c, d) {            // 2×2 行列 [[a, b], [c, d]] = U Σ Vᵀ（U・V は回転か鏡映、σ1 ≥ σ2 ≥ 0）
  let e = (a + d) / 2, f = (a - d) / 2, g = (c + b) / 2, h = (c - b) / 2;
  let q = Math.hypot(e, h), r = Math.hypot(f, g), a1 = Math.atan2(g, f), a2 = Math.atan2(h, e);
  let th = (a2 - a1) / 2, ph = (a2 + a1) / 2, s2 = q - r;
  let U = [[Math.cos(ph), -Math.sin(ph)], [Math.sin(ph), Math.cos(ph)]], V = [[Math.cos(th), Math.sin(th)], [-Math.sin(th), Math.cos(th)]];   // M = Rot(φ) Σ Rot(θ)  → V = Rot(θ)ᵀ
  if (s2 < 0) { s2 = -s2; V = [[V[0][0], -V[0][1]], [V[1][0], -V[1][1]]]; }   // 鏡映を V に入れて σ2 を正に
  return { U, S: [q + r, s2], V };
}
// ★ カブシュ法（2 次元）：対応する点の組 P[i] → Q[i] を重ねる回転 Rm と平行移動 tv（二乗誤差が最小、閉じた式）
function kabsch2(P, Q) {
  let n = P.length, pc = [0, 0], qc = [0, 0];
  for (let i = 0; i < n; i++) { pc[0] += P[i][0] / n; pc[1] += P[i][1] / n; qc[0] += Q[i][0] / n; qc[1] += Q[i][1] / n; }
  let H = [0, 0, 0, 0];                // H = Σ (p − p の平均)(q − q の平均)ᵀ
  for (let i = 0; i < n; i++) { let px = P[i][0] - pc[0], py = P[i][1] - pc[1], qx = Q[i][0] - qc[0], qy = Q[i][1] - qc[1]; H[0] += px * qx; H[1] += px * qy; H[2] += py * qx; H[3] += py * qy; }
  let sv = svd2(H[0], H[1], H[2], H[3]), U = sv.U, V = sv.V;
  let dU = U[0][0] * U[1][1] - U[0][1] * U[1][0], dV = V[0][0] * V[1][1] - V[0][1] * V[1][0], s = dU * dV < 0 ? -1 : 1;   // 鏡映にならないように
  let Rm = [[0, 0], [0, 0]];           // Rm = V diag(1, s) Uᵀ
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) Rm[i][j] = V[i][0] * U[j][0] + s * V[i][1] * U[j][1];
  let tv = [qc[0] - (Rm[0][0] * pc[0] + Rm[0][1] * pc[1]), qc[1] - (Rm[1][0] * pc[0] + Rm[1][1] * pc[1])];
  return { Rm, tv, th: Math.atan2(Rm[1][0], Rm[0][0]) };
}
function wrapAng(a) { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; }   // −π〜π に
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
function drawCurve(g, arr, col, sw, xOff) {   // arr[i] を x = i (+ xOff) に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, i + (xOff || 0)), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { noStroke(); fill(...c); rect(x, y - 5, 16, 10, 2); fill(...INK); text(s, x + 22, y); y += 20; }
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印
  let L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 7;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  push(); noStroke(); triangle(x2, y2, x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5, x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5); pop();
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function noNaN(v) { return Array.isArray(v) || ArrayBuffer.isView(v) ? Array.from(v).every(noNaN) : !(typeof v === 'number' && v !== v); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? LID : [255, 90, 90])); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
