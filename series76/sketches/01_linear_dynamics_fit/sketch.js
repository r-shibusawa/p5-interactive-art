// ============================================
// 01 直線で予測する ─ ばねにつながれた台車を、モータの力 u で押した記録から x_{t+1} = A x_t + B u_t を最小二乗で推定する
// 状態 x = (位置 p, 速度 v) の 2 個、行動 u は 1 個。わからない数は A の 4 個と B の 2 個
// 正規方程式 (XᵀX) w = Xᵀy を、次の位置・次の速度それぞれについて解く。ノイズがなければ 3 個のデータでぴったり決まる
// ← → 使うデータの数 / ↑↓ 測定ノイズ / スペース 新しい記録 / R 最初から
// 状態空間 x' = A x + B u と、それを使う制御（極配置）はシリーズ 20 の 10 へ
// ============================================

const CART_M = 1.0, SPRING_K = 4.0, DAMP_C = 0.6, DT1 = 0.05;   // ★ 本物の台車：質量・ばね・摩擦・刻み [秒]
const N_LIST = [2, 3, 4, 6, 10, 20, 50, 200], NOISE_LIST = [0, 0.001, 0.01, 0.05];   // ★ 使うデータの数・測定ノイズ
let nIdx = 4, noiseIdx = 0, recSeed = 1, rec = null, est = null, errByN = [], testU = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  seedRng(4242); testU = []; for (let t = 0; t < 120; t++) testU.push(Math.sin(t * 0.11) * 1.5 + (t > 60 ? 1 : 0));   // 確かめ用の入力（決まった形）
  refit();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function trueAB() {                    // ★ 半陰的オイラー：v' = v + dt(−k p − c v + u)/m、p' = p + dt v' → ちょうど A, B の形
  let a = DT1 / CART_M;
  return { A: [[1 - DT1 * a * SPRING_K, DT1 * (1 - a * DAMP_C)], [-a * SPRING_K, 1 - a * DAMP_C]], B: [DT1 * a, a] };
}
function trueStep(s, u) { let v = s[1] + (DT1 / CART_M) * (-SPRING_K * s[0] - DAMP_C * s[1] + u); return [s[0] + DT1 * v, v]; }
function linStep(m, s, u) { return [m.A[0][0] * s[0] + m.A[0][1] * s[1] + m.B[0] * u, m.A[1][0] * s[0] + m.A[1][1] * s[1] + m.B[1] * u]; }
function makeRecord(sd, n, noise) {    // 記録をとる：ランダムに押して n 歩。測った状態にはノイズ
  seedRng(sd); let s = [rndRange(-0.5, 0.5), 0], X = [], Y = [], us = [], ps = [];
  let meas = (q) => [q[0] + noise * randn(), q[1] + noise * randn()], m0 = meas(s);
  for (let t = 0; t < n; t++) {
    let u = rndRange(-2, 2), s2 = trueStep(s, u), m1 = meas(s2);
    X.push([m0[0], m0[1], u]); Y.push([m1[0], m1[1]]); us.push(u); ps.push(m0[0]); s = s2; m0 = m1;
  }
  return { X, Y, us, ps };
}
function fitAB(r) {                    // 最小二乗：[p', v'] ≈ [p, v, u] W
  if (r.X.length < 3) return null;
  let W = lstsq(r.X, r.Y); if (!W) return null;
  return { A: [[W[0][0], W[1][0]], [W[0][1], W[1][1]]], B: [W[2][0], W[2][1]] };
}
function paramErr(m) { if (!m) return NaN; let t = trueAB(), e = 0; for (let i = 0; i < 2; i++) { e = Math.max(e, Math.abs(m.B[i] - t.B[i])); for (let j = 0; j < 2; j++) e = Math.max(e, Math.abs(m.A[i][j] - t.A[i][j])); } return e; }
function simulate(stepFn, n) { let s = [0.4, 0], out = [s[0]]; for (let t = 0; t < n; t++) { s = stepFn(s, testU[t]); s = [clampv(s[0], -50, 50), clampv(s[1], -50, 50)]; out.push(s[0]); } return out; }
function refit() {
  rec = makeRecord(recSeed, N_LIST[nIdx], NOISE_LIST[noiseIdx]); est = fitAB(rec);
  errByN = N_LIST.map((n) => { let e = 0, k = 0; for (let q = 0; q < 5; q++) { let m = fitAB(makeRecord(recSeed * 31 + q, n, NOISE_LIST[noiseIdx])); if (m) { e += paramErr(m); k++; } } return k ? e / k : NaN; });   // データの数と誤差（5 回の平均）
}

function draw() {
  tankBg();
  hudTitle('直線で予測する：台車の記録から x(t+1) = A x(t) + B u(t) を最小二乗で', '← → 使うデータの数　↑↓ 測定ノイズ　スペース 新しい記録　R 最初から');
  let n = N_LIST[nIdx], tAB = trueAB(), lx = 40, top = 110;
  // ---- 記録（使ったデータ）
  let g0 = { x: lx + 40, y: top + 20, w: 520, h: 120, x0: 0, x1: Math.max(n, 2), y0: -1, y1: 1 };
  plotAxes(g0, '時刻（歩）', '記録：位置 p（金）と押した力 u ÷ 2（水色）', [0, Math.max(n, 2)], [-1, 0, 1]);
  drawCurve(g0, rec.ps, GOLD, 2); drawCurve(g0, rec.us.map((u) => u / 2), AQUA, 1);
  // ---- 推定した A, B と本物
  panelBox(lx, top + 190, 600, 190);
  note('使うデータ ' + n + ' 個（← →）　測定ノイズ ' + NOISE_LIST[noiseIdx] + '（↑↓）', lx + 16, top + 218, INK, 15);
  let row = (lbl, m, col, y) => {
    note(lbl, lx + 16, y, col, 14);
    if (!m) { note('決まらない（データが 3 個より少ない、または同じ向きばかり）', lx + 150, y, CORAL, 13); return; }
    note('A = [' + fmtN(m.A[0][0], 4) + ', ' + fmtN(m.A[0][1], 4) + ' ; ' + fmtN(m.A[1][0], 4) + ', ' + fmtN(m.A[1][1], 4) + ']', lx + 150, y, col, 14);
    note('B = [' + fmtN(m.B[0], 5) + ' ; ' + fmtN(m.B[1], 4) + ']', lx + 450, y, col, 14);
  };
  row('本物（式から）', tAB, INK, top + 254); row('最小二乗', est, GOLD, top + 284);
  note(est ? 'いちばん大きい誤差 ' + paramErr(est).toExponential(2) : '', lx + 16, top + 316, DIMC, 13);
  note('未知数は 6 個だが、次の位置・次の速度の行ごとに 3 個ずつ → データ 3 個から決まる', lx + 16, top + 342, DIMC, 13);
  note('ノイズがあると、データを増やすほど本物に近づく（右下のグラフ）', lx + 16, top + 364, DIMC, 13);
  // ---- 確かめ：同じ入力を入れて、本物と推定のモデルを走らせる
  let rx = lx + 660, gw = Math.max(260, width - rx - 50);
  let g1 = { x: rx, y: top + 20, w: gw, h: 230, x0: 0, x1: 120, y0: -1.2, y1: 1.2 };
  plotAxes(g1, '時刻（歩）', '確かめ：初めて見る入力で 120 歩予測した位置', [0, 40, 80, 120], [-1, 0, 1]);
  drawCurve(g1, simulate(trueStep, 120), INK, 3);
  if (est) drawCurve(g1, simulate((s, u) => linStep(est, s, u), 120), GOLD, 2);
  legend(rx + 10, top + 300, [[INK, '本物の台車'], [GOLD, '推定した A, B で予測']]);
  let g2 = { x: rx, y: top + 380, w: gw, h: 170, x0: 0, x1: N_LIST.length - 1, y0: -12, y1: 0 };
  plotAxes(g2, 'データの数（2, 3, 4, 6, 10, 20, 50, 200）', 'A, B のいちばん大きい誤差（log10、5 回の平均）', [], [-12, -8, -4, 0]);
  let pts = []; for (let i = 0; i < N_LIST.length; i++) if (isFinite(errByN[i])) pts.push([gX(g2, i), gY(g2, log10Safe(errByN[i]))]);
  stroke(...CORAL); strokeWeight(2); polyline(pts); noStroke(); fill(...CORAL); for (let p of pts) circle(p[0], p[1], 6);
  stroke(...GOLD); strokeWeight(2); line(gX(g2, nIdx), g2.y, gX(g2, nIdx), g2.y + g2.h);
  // ---- 台車の絵
  let cy = height - 70, cx0 = lx + 300; stroke(...LINEC); strokeWeight(2); line(lx, cy + 22, lx + 600, cy + 22);
  let p = simulate(trueStep, 120)[frameCount % 121], q = est ? simulate((s, u) => linStep(est, s, u), 120)[frameCount % 121] : 0;
  drawCart(cx0 + clampv(q, -1.5, 1.5) * 180, cy, GOLD, 120); drawCart(cx0 + clampv(p, -1.5, 1.5) * 180, cy, INK, 255);
  note('白 = 本物、金 = 推定したモデル（同じ入力）', lx, cy - 34, DIMC, 13);
  drawSelfTest();
}
function drawCart(x, y, col, al) {
  stroke(...DIMC, al); strokeWeight(1.5); let x0 = 60; for (let k = 0; k < 8; k++) line(x0 + ((x - 30 - x0) * k) / 8, y + (k % 2 ? -6 : 6), x0 + ((x - 30 - x0) * (k + 1)) / 8, y + (k % 2 ? 6 : -6));
  noStroke(); fill(...col, al); rect(x - 30, y - 16, 60, 32, 4); fill(...BG); circle(x - 16, y + 18, 10); circle(x + 16, y + 18, 10);
}
function keyPressed() {
  if (key === LEFT_ARROW || key === RIGHT_ARROW) { nIdx = clampv(nIdx + (key === RIGHT_ARROW ? 1 : -1), 0, N_LIST.length - 1); refit(); }
  if (key === UP_ARROW || key === DOWN_ARROW) { noiseIdx = clampv(noiseIdx + (key === UP_ARROW ? 1 : -1), 0, NOISE_LIST.length - 1); refit(); }
  if (key === ' ') { recSeed++; refit(); }
  if (key === 'r' || key === 'R') { nIdx = 4; noiseIdx = 0; recSeed = 1; refit(); }
  return false;
}

// やってみよう
// 1. ノイズ 0 でデータ 3 個にすると、A, B は本物と一致する？ 2 個だと？
// 2. ノイズ 0.05 で、データ 10 個と 200 個の予測（右上）をくらべよう
// 3. 押す力 u をいつも 0 にすると（makeRecord の u）、B は決まる？ なぜ？
// 4. SPRING_K を変えると、本物の A はどう変わる？ それでも最小二乗は当たる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let t = trueAB(), s = [0.3, -0.7], u = 1.3, a = trueStep(s, u), b = linStep(t, s, u);
  check('本物の台車の 1 歩 = A x + B u（式から作った A, B、1e-12）', near(a[0], b[0], 1e-12) && near(a[1], b[1], 1e-12));
  let m10 = fitAB(makeRecord(9, 10, 0));
  check('ノイズなし・データ 10 個：最小二乗が A, B をぴったり当てる（1e-9）', m10 && paramErr(m10) < 1e-9);
  let m3 = fitAB(makeRecord(9, 3, 0));
  check('ノイズなし・データ 3 個でも当たる（未知数は 1 行あたり 3 個）', m3 && paramErr(m3) < 1e-6);
  check('データ 2 個では決まらない（null を返す）', fitAB(makeRecord(9, 2, 0)) === null);
  let mn = fitAB(makeRecord(9, 200, 0.01));
  check('ノイズありでは、ぴったりにはならない（誤差 > 1e-6）', mn && paramErr(mn) > 1e-6);
  let W = lstsq([[1, 0], [0, 1], [1, 1]], [[1], [2], [3]]);
  check('最小二乗の道具：y = x1 + 2 x2 を当てる', W && near(W[0][0], 1, 1e-12) && near(W[1][0], 2, 1e-12));
  reportSelfTest();
}

// ==================================================
// ここから下は「世界モデルの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夢の水槽：深い青緑の水、うすい水色の文字、さんご色と金色）
const BG = [8, 44, 54];                  // 背景（深い青緑）
const INK = [226, 246, 244];             // 文字（うすい水色がかった白）
const GOLD = [255, 204, 80], CORAL = [255, 120, 100], AQUA = [110, 220, 226], MINT = [140, 232, 172], LILAC = [190, 172, 250], ROSE = [250, 150, 190];
const DIMC = [130, 178, 184], PANEL = [12, 62, 74], LINEC = [44, 104, 116], GRIDC = [20, 70, 82];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMin(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] < a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { noStroke(); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
let tankBuf = null;
function tankBg() {                     // 水槽の背景（上が少し明るい水。一度だけ描いて使い回す）
  if (!tankBuf || tankBuf.width !== width || tankBuf.height !== height) {
    tankBuf = createGraphics(width, height); tankBuf.noStroke();
    for (let y = 0; y < height; y += 4) { let t = y / Math.max(1, height); tankBuf.fill(BG[0] + 10 * (1 - t), BG[1] + 22 * (1 - t), BG[2] + 22 * (1 - t)); tankBuf.rect(0, y, width, 4); }
    tankBuf.stroke(GRIDC[0], GRIDC[1], GRIDC[2]); tankBuf.strokeWeight(1);
    for (let x = 0; x < width; x += 40) tankBuf.line(x, 0, x, height);
    for (let y = 0; y < height; y += 40) tankBuf.line(0, y, width, y);
  }
  image(tankBuf, 0, 0);
}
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
function rndRange(a, b) { return a + (b - a) * rnd(); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
function rndInt(n) { return Math.floor(rnd() * n); }
function randBatch(n, b) { let idx = []; for (let k = 0; k < b; k++) idx.push(rndInt(n)); return idx; }   // 0〜n−1 から b 個（重なりあり）
// ---- 最小二乗：連立 1 次方程式（ガウスの消去法、ピボット選択つき）と正規方程式
function solveLin(A, y) {               // A は n × n（配列の配列）。解けなければ null
  let n = y.length, M = A.map((r, i) => [...r, y[i]]);
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-12) return null; [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) if (r !== c) { let f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
  }
  return M.map((r, i) => r[n] / r[i]);
}
function lstsq(X, Y, ridge) {           // ★ Y ≈ X W を最小にする W（X の行 = 1 つのデータ）。戻り値 W[j][i]：出力 i への入力 j の係数
  let d = X[0].length, m = Y[0].length, A = [], W = [];
  for (let i = 0; i < d; i++) { A.push(new Array(d).fill(0)); A[i][i] = ridge || 0; }
  for (let k = 0; k < X.length; k++) for (let i = 0; i < d; i++) for (let j = 0; j < d; j++) A[i][j] += X[k][i] * X[k][j];
  for (let o = 0; o < m; o++) {
    let b = new Array(d).fill(0); for (let k = 0; k < X.length; k++) for (let i = 0; i < d; i++) b[i] += X[k][i] * Y[k][o];
    let w = solveLin(A, b); if (!w) return null; W.push(w);
  }
  return W[0].map((_, j) => W.map((w) => w[j]));
}
function linApply(W, x) { let m = W[0].length, o = new Float64Array(m); for (let j = 0; j < W.length; j++) for (let i = 0; i < m; i++) o[i] += W[j][i] * x[j]; return o; }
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
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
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
function log10Safe(v) { return Math.log10(Math.max(1e-12, v)); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function fdParam(P, i, lossFn) {        // 数 P[i] を ±h ずらして、損失の傾きを中心差分で
  let keep = P[i], h = 1e-5; P[i] = keep + h; let lp = lossFn(); P[i] = keep - h; let lm = lossFn(); P[i] = keep;
  return (lp - lm) / (2 * h);
}
function gradAgree(pairs, lossFn) {     // いくつかの [値, 勾配] で、手で書いた勾配と中心差分の相対誤差の最大
  let worst = 0;
  for (let [P, G] of pairs) for (let i = 0; i < P.length; i += Math.max(1, Math.floor(P.length / 5))) {
    let fd = fdParam(P, i, lossFn); worst = Math.max(worst, Math.abs(fd - G[i]) / Math.max(1e-6, Math.abs(fd) + Math.abs(G[i])));
  }
  return worst;
}
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? MINT : [255, 90, 90])); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
