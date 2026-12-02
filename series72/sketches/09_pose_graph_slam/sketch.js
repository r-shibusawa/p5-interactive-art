// ============================================
// 09 ループを閉じる SLAM ─ ロボットが部屋を一周しながら、車輪の回転（オドメトリ）で自分の位置を足し算し、各地点の LiDAR の点を地図に置いていく
//   オドメトリの小さな誤差がたまるので、一周すると地図がゆがみ、出発点にもどったはずの位置がずれる
//   「ここは出発点だ」と気づいた瞬間（ループ閉じ込み）に、点 = 各地点の位置、線 = 2 地点の相対的な位置の測定 のグラフ（ポーズグラフ）を作り、
//   全部の線の食いちがいの二乗和が最小になるように、ガウス-ニュートン法で全部の位置を同時に直す → 地図もまっすぐになる
//   （位置の確率を毎時刻更新する方法：粒子フィルタ・カルマンフィルタはシリーズ 21 の 10・11、廊下の HMM はシリーズ 70 の 02）
// スペース 止める/動く / A 自動で直す / G ガウス-ニュートンを 1 回 / ↑↓ オドメトリのくせ（向きのずれ）/ R 新しい一周
// ============================================

const N_NODES = 44;                     // ★ 一周の地点の数
let headBias = 0.012;                   // ★ 1 歩ごとの向きのくせ（ラジアン）。車輪の大きさの左右差のようなもの
const SIG_XY = 0.02, SIG_TH = 0.006;    // ★ オドメトリのばらつき
let runSeed = 1, truth = [], odo = [], scansL = [], est = [], edges = [], shown = 0, closed = false, autoFix = true, running = true, gnIter = 0, errHist = [], loopHist = [], flash = 0;
const ROOM = [[-5, -3.5, 5, -3.5], [5, -3.5, 5, 3.5], [5, 3.5, -5, 3.5], [-5, 3.5, -5, -3.5], [-1.5, -1, 1.5, -1], [1.5, -1, 1.5, 1], [1.5, 1, -1.5, 1], [-1.5, 1, -1.5, -1]];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  newRun();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

// ---- 2 次元の姿勢 [x, y, θ] の計算
function oplus(a, d) { let c = Math.cos(a[2]), s = Math.sin(a[2]); return [a[0] + c * d[0] - s * d[1], a[1] + s * d[0] + c * d[1], wrapAng(a[2] + d[2])]; }   // a のあとに d だけ動く
function between(a, b) { let c = Math.cos(a[2]), s = Math.sin(a[2]), dx = b[0] - a[0], dy = b[1] - a[1]; return [c * dx + s * dy, -s * dx + c * dy, wrapAng(b[2] - a[2])]; }   // a から見た b
function loopTruth(n) {                 // 部屋の中の四角い道を一周
  let out = [], per = 2 * (6.4 + 4.2);
  for (let k = 0; k < n; k++) {
    let s = (k / n) * per, p;
    if (s < 6.4) p = [-3.2 + s, -2.1, 0]; else if (s < 10.6) p = [3.2, -2.1 + (s - 6.4), Math.PI / 2]; else if (s < 17) p = [3.2 - (s - 10.6), 2.1, Math.PI]; else p = [-3.2, 2.1 - (s - 17), -Math.PI / 2];
    out.push(p);
  }
  return out;
}
function scanAt(p) {                    // その地点の LiDAR の点（ロボットの座標）
  let out = [];
  for (let k = 0; k < 48; k++) {
    let a = (2 * Math.PI * k) / 48, dx = Math.cos(p[2] + a), dy = Math.sin(p[2] + a), best = 4;
    for (let w of ROOM) { let ex = w[2] - w[0], ey = w[3] - w[1], den = dx * ey - dy * ex; if (Math.abs(den) < 1e-12) continue; let s = ((w[0] - p[0]) * ey - (w[1] - p[1]) * ex) / den, u = ((w[0] - p[0]) * dy - (w[1] - p[1]) * dx) / den; if (s > 1e-9 && u >= 0 && u <= 1 && s < best) best = s; }
    if (best < 4) out.push([best * Math.cos(a), best * Math.sin(a)]);
  }
  return out;
}
// ★ ポーズグラフの線（エッジ）：i から見た j の測定 z と、その重み（情報行列の対角）
function edgeErr(xi, xj, z) { let pr = between(xi, xj), c = Math.cos(z[2]), s = Math.sin(z[2]), dx = pr[0] - z[0], dy = pr[1] - z[1]; return [c * dx + s * dy, -s * dx + c * dy, wrapAng(pr[2] - z[2])]; }
function edgeJac(xi, xj, z) {           // ★ 誤差の微分（手で計算した式）：A = ∂e/∂x_i、B = ∂e/∂x_j
  let ci = Math.cos(xi[2]), si = Math.sin(xi[2]), cz = Math.cos(z[2]), sz = Math.sin(z[2]), dx = xj[0] - xi[0], dy = xj[1] - xi[1];
  let RziT = [[cz * ci - sz * si, cz * si + sz * ci], [-sz * ci - cz * si, -sz * si + cz * ci]];   // R_zᵀ R_iᵀ
  let dRi = [-si * dx + ci * dy, -ci * dx - si * dy];                                               // ∂(R_iᵀ (t_j − t_i))/∂θ_i
  let A = [[-RziT[0][0], -RziT[0][1], cz * dRi[0] + sz * dRi[1]], [-RziT[1][0], -RziT[1][1], -sz * dRi[0] + cz * dRi[1]], [0, 0, -1]];
  let B = [[RziT[0][0], RziT[0][1], 0], [RziT[1][0], RziT[1][1], 0], [0, 0, 1]];
  return { A, B };
}
function totalErr(xs, es) { let s = 0; for (let e of es) { let r = edgeErr(xs[e.i], xs[e.j], e.z); s += e.w[0] * r[0] * r[0] + e.w[1] * r[1] * r[1] + e.w[2] * r[2] * r[2]; } return s; }
// ★ ガウス-ニュートン 1 回：H Δ = −b を解く（地点 0 は動かさない）。誤差が増えるときは歩幅を半分に
function gaussNewton(xs, es) {
  let n = xs.length, m = 3 * (n - 1), H = Array.from({ length: m }, () => new Array(m).fill(0)), b = new Array(m).fill(0);
  for (let e of es) {
    let r = edgeErr(xs[e.i], xs[e.j], e.z), J = edgeJac(xs[e.i], xs[e.j], e.z), blocks = [[e.i, J.A], [e.j, J.B]];
    for (let [vi, Ji] of blocks) { if (vi === 0) continue; for (let a = 0; a < 3; a++) for (let k = 0; k < 3; k++) b[3 * (vi - 1) + a] += Ji[k][a] * e.w[k] * r[k];
      for (let [vj, Jj] of blocks) { if (vj === 0) continue; for (let a = 0; a < 3; a++) for (let c = 0; c < 3; c++) { let s = 0; for (let k = 0; k < 3; k++) s += Ji[k][a] * e.w[k] * Jj[k][c]; H[3 * (vi - 1) + a][3 * (vj - 1) + c] += s; } } }
  }
  for (let a = 0; a < m; a++) H[a][a] += 1e-6;
  let dl = solveLin(H, b.map((v) => -v)); if (!dl) return xs;
  let e0 = totalErr(xs, es), step = 1, out = xs;
  for (let tries = 0; tries < 12; tries++) {
    let cand = xs.map((p, k) => (k === 0 ? p.slice() : [p[0] + step * dl[3 * (k - 1)], p[1] + step * dl[3 * (k - 1) + 1], wrapAng(p[2] + step * dl[3 * (k - 1) + 2])]));
    if (totalErr(cand, es) <= e0) { out = cand; break; } step /= 2;
  }
  return out;
}
function buildRun(sd, bias) {           // 本当の道、オドメトリ、スキャン、エッジを作る
  seedRng(sd); let tr = loopTruth(N_NODES), meas = [], ed = [], w = [1 / SIG_XY ** 2, 1 / SIG_XY ** 2, 1 / SIG_TH ** 2];
  for (let k = 1; k < N_NODES; k++) { let d = between(tr[k - 1], tr[k]); let z = [d[0] + SIG_XY * randn(), d[1] + SIG_XY * randn(), d[2] + bias + SIG_TH * randn()]; meas.push(z); ed.push({ i: k - 1, j: k, z, w }); }
  let dr = [tr[0].slice()]; for (let z of meas) dr.push(oplus(dr[dr.length - 1], z));
  let back = between(tr[N_NODES - 1], tr[0]);   // ループ閉じ込み：スキャンの重ね合わせ（06 の ICP）で「最後の地点から見た出発点」が測れたとする
  let loop = { i: N_NODES - 1, j: 0, z: [back[0] + SIG_XY * randn(), back[1] + SIG_XY * randn(), back[2] + SIG_TH * randn()], w, loop: true };
  return { tr, dr, odoEdges: ed, loop, scans: tr.map(scanAt) };
}
function newRun() {
  let r = buildRun(runSeed, headBias); truth = r.tr; est = r.dr; scansL = r.scans; edges = r.odoEdges.slice(); odo = r;
  shown = 1; closed = false; gnIter = 0; errHist = []; loopHist = []; flash = 0;
}
function closeLoop() { if (closed) return; closed = true; edges.push(odo.loop); flash = 90; errHist = [totalErr(est, edges)]; loopHist = [loopResidual()]; }
function loopResidual() { let r = edgeErr(est[odo.loop.i], est[odo.loop.j], odo.loop.z); return Math.hypot(r[0], r[1]); }
function gnOnce() { if (!closed) return; est = gnaussSafe(est); gnIter++; errHist.push(totalErr(est, edges)); loopHist.push(loopResidual()); }
function gnaussSafe(xs) { let out = gaussNewton(xs, edges); return out.every((p) => p.every(Number.isFinite)) ? out : xs; }

function draw() {
  background(...BG);
  if (running && !closed && frameCount % 6 === 0) { shown = Math.min(N_NODES, shown + 1); if (shown === N_NODES) closeLoop(); }
  if (closed && autoFix && flash < 50 && frameCount % 25 === 0 && gnIter < 8) gnOnce();
  if (flash > 0) flash--;
  hudTitle('ループを閉じる SLAM：ポーズグラフをガウス-ニュートン法で直す', 'スペース ' + (running ? '止める' : '動く') + '　A 自動で直す ' + (autoFix ? 'ON' : 'OFF') + '　G ガウス-ニュートンを 1 回　↑↓ 向きのくせ ' + fmtN(headBias, 3) + ' rad/歩　R 新しい一周');
  let S = Math.min((width * 0.6) / 11, (height - 160) / 8), ox = 30 + 5.5 * S, oy = 120 + 4 * S, toS = (x, y) => [ox + x * S, oy - y * S];
  stroke(255, 255, 255, 30); strokeWeight(5); for (let w of ROOM) { let a = toS(w[0], w[1]), b = toS(w[2], w[3]); line(a[0], a[1], b[0], b[1]); }
  // 地図：各地点のスキャンを「今の推定の位置」に置く
  noStroke(); fill(...(closed && gnIter > 0 ? LID : MAG), 200);
  for (let k = 0; k < shown; k++) { let p = est[k], c = Math.cos(p[2]), s = Math.sin(p[2]); for (let q of scansL[k]) { let w = toS(p[0] + c * q[0] - s * q[1], p[1] + s * q[0] + c * q[1]); circle(w[0], w[1], 3); } }
  // ポーズグラフ
  stroke(...DIMC); strokeWeight(1.5); for (let k = 1; k < shown; k++) { let a = toS(est[k - 1][0], est[k - 1][1]), b = toS(est[k][0], est[k][1]); line(a[0], a[1], b[0], b[1]); }
  if (closed) { let a = toS(est[N_NODES - 1][0], est[N_NODES - 1][1]), b = toS(est[0][0], est[0][1]); stroke(...AMB); strokeWeight(3); line(a[0], a[1], b[0], b[1]); }
  for (let k = 0; k < shown; k++) { let p = est[k], q = toS(p[0], p[1]); noStroke(); fill(...(k === 0 ? AMB : INK)); circle(q[0], q[1], k === 0 ? 11 : 6); stroke(...INK); strokeWeight(1); line(q[0], q[1], q[0] + 9 * Math.cos(p[2]), q[1] - 9 * Math.sin(p[2])); }
  noStroke(); fill(...SKY, 120); for (let k = 0; k < shown; k++) { let q = toS(truth[k][0], truth[k][1]); circle(q[0], q[1], 4); }
  if (flash > 0) { noStroke(); fill(...AMB); textSize(26); textAlign(CENTER, CENTER); text('出発点だ！ ループを閉じる', ox, oy); }
  // ---- 右：誤差
  let rx = ox + 5.5 * S + 40, g = { x: rx + 30, y: 130, w: width - rx - 70, h: 170, x0: 0, x1: 8, y0: -1, y1: 6 };
  plotAxes(g, 'ガウス-ニュートンの回数', '全体の食いちがい Σ eᵀΩe（log10）', [0, 2, 4, 6, 8], [0, 2, 4, 6]);
  drawCurve(g, errHist.map((e) => Math.log10(Math.max(0.1, e))), AMB, 2.5);
  let ty = g.y + g.h + 60, maxErr = 0; for (let k = 0; k < shown; k++) maxErr = Math.max(maxErr, Math.hypot(est[k][0] - truth[k][0], est[k][1] - truth[k][1]));
  note('地点 ' + shown + ' / ' + N_NODES + (closed ? '　ループを閉じた　ガウス-ニュートン ' + gnIter + ' 回' : '　一周中（オドメトリだけ）'), rx, ty, INK, 14);
  if (closed) note('出発点との食いちがい ' + fmtN(loopHist[0], 2) + ' m → ' + fmtN(loopHist[loopHist.length - 1], 3) + ' m', rx, ty + 26, AMB, 14);
  note('本当の位置（水色）からのいちばん大きいずれ ' + fmtN(maxErr, 2) + ' m', rx, ty + 52, closed && gnIter > 0 ? LID : MAG, 14);
  note('白い点 = 地点（推定）、灰の線 = オドメトリ、黄の線 = ループの線', rx, ty + 86, DIMC, 13);
  note('地図の点：マゼンタ = 直す前、緑 = 直した後', rx, ty + 108, DIMC, 13);
  note('1 本の線 = 「i から見て j はここ」という測定。', rx, ty + 138, DIMC, 13);
  note('ずれを 1 か所に押しつけず、全部の線で少しずつ分け合う', rx, ty + 158, DIMC, 13);
  drawSelfTest();
}

function keyPressed() {
  if (key === ' ') running = !running;
  if (key === 'a' || key === 'A') autoFix = !autoFix;
  if (key === 'g' || key === 'G') { if (!closed) { shown = N_NODES; closeLoop(); } gnOnce(); }
  if (key === UP_ARROW) { headBias = Math.min(0.04, Math.round((headBias + 0.004) * 1000) / 1000); newRun(); }
  if (key === DOWN_ARROW) { headBias = Math.max(0, Math.round((headBias - 0.004) * 1000) / 1000); newRun(); }
  if (key === 'r' || key === 'R') { runSeed++; newRun(); }
  return false;
}

// やってみよう
// 1. 向きのくせを 0 にすると、一周したときのずれはどれくらい？ 0.04 では？
// 2. A を OFF にして、G を 1 回ずつ押そう。何回で直る？（ガウス-ニュートンは数回で止まる）
// 3. ループの線の重み w を小さく（SIG_XY を大きく）すると、直り方はどう変わる？
// 4. 地点 0 を動かさないのはなぜ？（全体を平行移動しても食いちがいは同じだから、どこかを止める）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(720);
  let worst = 0, cnt = 0;
  for (let k = 0; k < 20; k++) {
    let xi = [rndIn(-3, 3), rndIn(-3, 3), rndIn(-3, 3)], xj = [rndIn(-3, 3), rndIn(-3, 3), rndIn(-3, 3)], z = [rndIn(-1, 1), rndIn(-1, 1), rndIn(-0.5, 0.5)], J = edgeJac(xi, xj, z), h = 1e-6;
    for (let which of [0, 1]) for (let c = 0; c < 3; c++) {
      let p = (which ? xj : xi).slice(), m = p.slice(); p[c] += h; m[c] -= h;
      let ep = which ? edgeErr(xi, p, z) : edgeErr(p, xj, z), em = which ? edgeErr(xi, m, z) : edgeErr(m, xj, z);
      for (let r = 0; r < 3; r++) { let fd = (r === 2 ? wrapAng(ep[r] - em[r]) : ep[r] - em[r]) / (2 * h), an = (which ? J.B : J.A)[r][c]; worst = Math.max(worst, Math.abs(fd - an) / Math.max(1e-3, Math.abs(fd) + Math.abs(an))); cnt++; }
    }
  }
  check('手で書いたヤコビ行列 = 有限差分（' + cnt + ' 成分、相対誤差 < 1e-6）', worst < 1e-6);
  let run = buildRun(5, 0.012), es = run.odoEdges.concat([run.loop]), xs = run.dr, e0 = totalErr(xs, es), l0 = Math.hypot(...edgeErr(xs[run.loop.i], xs[run.loop.j], run.loop.z).slice(0, 2));
  for (let k = 0; k < 5; k++) xs = gaussNewton(xs, es);
  let e1 = totalErr(xs, es), l1 = Math.hypot(...edgeErr(xs[run.loop.i], xs[run.loop.j], run.loop.z).slice(0, 2));
  check('ガウス-ニュートン 5 回：全体の食いちがいが 1/10 以下に下がる（' + fmtN(e0, 0) + ' → ' + fmtN(e1, 1) + '）', e1 < e0 / 10);
  check('ループの線の食いちがいも下がる（' + fmtN(l0, 2) + ' m → ' + fmtN(l1, 3) + ' m）', l1 < l0 * 0.2);
  let md = 0, mg = 0; for (let k = 0; k < N_NODES; k++) { md = Math.max(md, Math.hypot(run.dr[k][0] - run.tr[k][0], run.dr[k][1] - run.tr[k][1])); mg = Math.max(mg, Math.hypot(xs[k][0] - run.tr[k][0], xs[k][1] - run.tr[k][1])); }
  check('本当の位置からのずれ：オドメトリだけ ' + fmtN(md, 2) + ' m → 直したあと ' + fmtN(mg, 2) + ' m（半分以下）', mg < md / 2);
  check('地点 0 は動かない（基準）', xs[0][0] === run.tr[0][0] && xs[0][1] === run.tr[0][1] && xs[0][2] === run.tr[0][2]);
  let perfect = run.tr.map((p) => p.slice()), pe = run.tr.slice(1).map((p, k) => ({ i: k, j: k + 1, z: between(run.tr[k], p), w: [1, 1, 1] }));
  check('オドメトリに誤差がなければ食いちがい 0、ガウス-ニュートンでも動かない', totalErr(perfect, pe) < 1e-20 && gaussNewton(perfect, pe).every((p, k) => Math.hypot(p[0] - perfect[k][0], p[1] - perfect[k][1]) < 1e-9));
  check('角度は −π〜π にまとめる（wrapAng(3π) = π の近く、wrapAng(−0.1) = −0.1）', near(Math.abs(wrapAng(3 * Math.PI)), Math.PI, 1e-9) && near(wrapAng(-0.1), -0.1, 1e-12));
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
