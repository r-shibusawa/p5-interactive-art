// ============================================
// 01 まちがいが積み重なる ─ 行動クローニングの方策は、ほんの少しまちがえると「お手本に無い状態」に入り、
// そこでは何をすればよいか習っていないので、さらにずれる。お手本（PD 制御）は自分で立て直せる。
// 同じハンドルのゆらぎを加えた 10 台ずつを走らせ、「お手本の道（中心線）からの距離」を時間とともにグラフに。
// 右下：1 歩でまちがえる確率 ε のとき、立て直せないと失う歩数はおよそ ε T²/2、立て直せれば ε T（T = 歩数）。
// スペース 新しい試行 / ↑↓ ハンドルのゆらぎ / ← → ε / R 学習からやり直す
// ============================================

const NCARS = 10, HORIZON = 300;          // ★ 走らせる台数と歩数
const TRAIN_STEPS = 2500, STEPS_PER_FRAME = 25;   // ★ 学習の回数と 1 フレームの回数
let trk, view, demoX = [], demoY = [], demoPaths = [], net, opt, stepsDone = 0, dataMaxD = 0;
let noiseSd = 0.05, eps = 0.01, trial = 0, cars = [], tNow = 0, seedNo = 1;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  trk = makeTrack(400); retrain();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function retrain() {
  seedRng(7410 + seedNo); demoX = []; demoY = []; demoPaths = [];
  collectDemos(trk, 2, 0, carGps, demoX, demoY, demoPaths);
  dataMaxD = 0; for (let p of demoPaths) for (let q of p) dataMaxD = Math.max(dataMaxD, Math.abs(trkLocate(trk, q[0], q[1]).d));
  net = makeNet([4, 32, 32, 1]); opt = makeAdam(net); stepsDone = 0; newTrial();
}
// ★ 試行：k 台目はお手本も方策も「同じゆらぎの列」を受ける（乱数の種をそろえる）
function newTrial() {
  trial++; cars = []; tNow = 0;
  for (let k = 0; k < NCARS; k++) {
    let st = 60 + k * 7;
    cars.push({ seed: 9000 + trial * 100 + k, bc: newCar(trk, st, 0, 0), ex: newCar(trk, st, 0, 0), dBc: [], dEx: [], pBc: [], pEx: [] });
  }
}
function advance(c, t) {                // k 台目を 1 歩：ゆらぎは種 + 時刻から作るので、お手本と方策で同じ
  seedRng(c.seed * 1000 + t); let z = noiseSd * randn();
  if (!c.bc.crashed) { carStep(trk, c.bc, netOut(net, carGps(c.bc))[0] + z); c.pBc.push([c.bc.x, c.bc.y]); }
  if (!c.ex.crashed) { carStep(trk, c.ex, expertU(trk, c.ex) + z); c.pEx.push([c.ex.x, c.ex.y]); }
  c.dBc.push(c.bc.crashed ? trk.hw : Math.abs(c.bc.d)); c.dEx.push(c.ex.crashed ? trk.hw : Math.abs(c.ex.d));   // コースアウトしたら「道の外」= hw
}
// ★ 立て直せないとき：t 歩めまでに 1 度でもまちがえていたら、その歩は失う → 失う歩数の期待値 Σ (1 − (1 − ε)^t)
function lostNoRecover(e, T) { return e <= 0 ? 0 : T - ((1 - e) * (1 - Math.pow(1 - e, T))) / e; }
function lostRecover(e, T) { return e * T; }   // 立て直せるとき：まちがえた歩だけ失う

function draw() {
  background(...BG);
  let training = stepsDone < TRAIN_STEPS;
  if (training) { seedRng(7411 + stepsDone); for (let k = 0; k < STEPS_PER_FRAME; k++) { fitStep(net, opt, demoX, demoY, 32, 0.003); stepsDone++; } }
  else if (tNow < HORIZON) for (let s = 0; s < 2 && tNow < HORIZON; s++) { for (let c of cars) advance(c, tNow); tNow++; }
  hudTitle('まちがいが積み重なる：お手本に無い状態に入ると、もう戻れない', 'スペース 新しい試行　↑↓ ハンドルのゆらぎ ' + fmtN(noiseSd, 2) + '　← → ε = ' + fmtN(eps, 3) + '　R 学習からやり直す　（お手本 2 周で学んだ方策 10 台 と お手本 10 台 に同じゆらぎ）');
  let tw = Math.min(width * 0.5, 680); view = trkFit(trk, 20, 96, tw, height * 0.62);
  drawTrack(trk, view);
  for (let c of cars) { drawPathW(view, c.pEx, CHALK, 1.5, 120); drawPathW(view, c.pBc, PINK, 1.5, 160); }
  for (let c of cars) { drawCar(view, c.ex, CHALK); drawCar(view, c.bc, PINK); }
  if (training) note('学習中… ' + stepsDone + ' / ' + TRAIN_STEPS, 40, 120, CHALK, 16);
  // ---- 中心線からの距離 vs 時間
  let px = 20 + tw + 50, pw = width - px - 40;
  let g = { x: px + 30, y: 130, w: pw - 30, h: Math.min(260, height * 0.34), x0: 0, x1: HORIZON, y0: 0, y1: trk.hw };
  noStroke(); fill(CHALK[0], CHALK[1], CHALK[2], 40); rect(g.x, gY(g, dataMaxD), g.w, gY(g, 0) - gY(g, dataMaxD));
  plotAxes(g, '時刻（歩）', 'お手本の道からの距離 |d|（m）。上の線 = コースの外', [0, 100, 200, 300], [0, 0.25, 0.5]);
  for (let c of cars) { drawCurve(g, c.dEx, [CHALK[0], CHALK[1], CHALK[2], 70], 1); drawCurve(g, c.dBc, [PINK[0], PINK[1], PINK[2], 70], 1); }
  let mBc = [], mEx = [], out = 0;
  for (let t = 0; t < tNow; t++) { mBc.push(meanOf(cars.map((c) => c.dBc[t]))); mEx.push(meanOf(cars.map((c) => c.dEx[t]))); }
  for (let c of cars) if (c.bc.crashed) out++;
  drawCurve(g, mEx, CHALK, 3); drawCurve(g, mBc, PINK, 3);
  legend(g.x + 10, g.y + 16, [[CHALK, 'お手本（PD 制御）の平均'], [PINK, 'まねた方策の平均'], [[120, 110, 70], 'お手本のデータにあった範囲']]);
  note('コースアウト：まねた方策 ' + out + ' / ' + NCARS + ' 台、お手本 ' + cars.filter((c) => c.ex.crashed).length + ' / ' + NCARS + ' 台　（' + tNow + ' 歩め）', g.x, g.y + g.h + 52, INK, 14);
  // ---- T² の直観
  let h = { x: px + 30, y: g.y + g.h + 110, w: pw - 30, h: Math.max(110, height - (g.y + g.h + 110) - 70), x0: 0, x1: 300, y0: 0, y1: Math.max(1, lostNoRecover(eps, 300)) };
  plotAxes(h, '歩数 T', '失う歩数の期待値（1 歩でまちがえる確率 ε）', [0, 100, 200, 300], [0, +(h.y1 / 2).toPrecision(2), +h.y1.toPrecision(2)]);
  let a1 = [], a2 = []; for (let T = 0; T <= 300; T += 5) { a1.push(lostNoRecover(eps, T)); a2.push(lostRecover(eps, T)); }
  let xs = a1.map((_, i) => i * 5);
  drawCurve(h, a1, PINK, 2.5, 0, xs); drawCurve(h, a2, CHALK, 2.5, 0, xs);
  note('立て直せない ≈ ε T²/2（小さい ε）', h.x + 10, h.y + 20, PINK, 13); note('立て直せる = ε T', h.x + 10, h.y + 38, CHALK, 13);
  drawSelfTest();
}

function keyPressed() {
  if (key === ' ') newTrial();
  if (key === 'r' || key === 'R') { seedNo++; retrain(); }
  if (key === UP_ARROW) { noiseSd = Math.min(0.5, Math.round((noiseSd + 0.05) * 100) / 100); newTrial(); }
  if (key === DOWN_ARROW) { noiseSd = Math.max(0, Math.round((noiseSd - 0.05) * 100) / 100); newTrial(); }
  if (key === RIGHT_ARROW) eps = Math.min(0.05, Math.round((eps + 0.002) * 1000) / 1000);
  if (key === LEFT_ARROW) eps = Math.max(0.001, Math.round((eps - 0.002) * 1000) / 1000);
  return false;
}

// やってみよう
// 1. ゆらぎを 0 にしても、まねた方策はずれていく？ どこで最初にずれ始める？
// 2. 黄色い帯（お手本のデータにあった範囲）を桃色の線が越えたあと、何が起きている？
// 3. ε を変えて、ε T²/2 と ε T の差が T とともにどう広がるか見よう
// 4. 02 の DAgger と 03 のゆらぎ入りのお手本は、この「帯の外」をどう埋める？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(7401);
  let lostSum = (e, T) => { let s = 0; for (let t = 1; t <= T; t++) s += 1 - Math.pow(1 - e, t); return s; };
  check('失う歩数の式 T − (1 − ε)(1 − (1 − ε)^T)/ε = 1 歩ずつの和（ε = 0.01, T = 300）', near(lostNoRecover(0.01, 300), lostSum(0.01, 300), 1e-8));
  check('小さい ε では ≈ ε T(T + 1)/2（ε = 1e-4, T = 50 で差 < 2%）', Math.abs(lostNoRecover(1e-4, 50) / (1e-4 * 50 * 51 / 2) - 1) < 0.02);
  check('立て直せないほうが失う歩数は多い（T = 1〜300 のどこでも）', [...Array(300).keys()].every((t) => lostNoRecover(0.01, t + 1) >= lostRecover(0.01, t + 1) - 1e-12));
  let tk = makeTrack(400), runA = [], runB = [];
  for (let run of [runA, runB]) { let c = newCar(tk, 30, 0, 0); for (let t = 0; t < 50; t++) { seedRng(55 * 1000 + t); carStep(tk, c, expertU(tk, c) + 0.3 * randn()); run.push(c.d); } }
  check('同じ種のゆらぎなら、同じ走り（50 歩でぴったり同じ）', runA.every((v, i) => v === runB[i]));
  check('お手本はゆらぎ 0.3 でも 50 歩でコースアウトしない（最大 |d| = ' + fmtN(Math.max(...runA.map(Math.abs)), 2) + ' m < ' + tk.hw + '）', Math.max(...runA.map(Math.abs)) < tk.hw);
  let c2 = newCar(tk, 0, 0.3, 0), us = [];
  for (let t = 0; t < 50; t++) { us.push(Math.abs(c2.d)); carStep(tk, c2, expertU(tk, c2)); }
  check('お手本は 0.3 m ずれても立て直す（50 歩後 |d| = ' + fmtN(Math.abs(c2.d), 3) + ' < 0.1）', Math.abs(c2.d) < 0.1 && !c2.crashed);
  seedRng(7402);
  let X = [], Y = []; collectDemos(tk, 1, 0, carGps, X, Y);
  let n2 = makeNet([4, 8, 8, 1]), idx = [3, 77, 150, 222], r = mseLossGrad(n2, X, Y, idx);
  let err = gradCheck(n2, () => mseLossGrad(n2, X, Y, idx).loss, r.grads, 6);
  check('ネットの勾配 = 差分の勾配（相対誤差 ' + err.toExponential(1) + '）', err < 1e-4);
  reportSelfTest();
}

// ==================================================
// ここから下は「模倣学習の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（黒板とチョーク：黄 = お手本（専門家）、桃 = まねした方策（学習したロボット））
const BG = [24, 36, 31];                // 背景（深い緑の黒板）
const INK = [238, 238, 228];            // 文字（チョークの白）
const CHALK = [246, 220, 110], PINK = [242, 140, 168], SKY = [128, 196, 232], LEAF = [150, 214, 134], ORNG = [240, 168, 96], LILAC = [184, 164, 236];
const DIMC = [150, 166, 158], PANEL = [34, 50, 44], LINEC = [72, 94, 84];
function clampv(v, a, b) { return v < a ? a : v > b ? b : v !== v ? a : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { noStroke(); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function wrapAng(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }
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
// ---- 小さなニューラルネット（全結合、隠れ層は tanh、出力はそのまま）。誤差逆伝播は手書き、最適化は Adam
// net = { sizes: [入力, 隠れ, …, 出力], L: [{ W, b }, …] }（W[o * nin + i] = 入力 i → 出力 o の重み）
function makeNet(sizes, gain) {
  let L = [];
  for (let k = 0; k + 1 < sizes.length; k++) {
    let nin = sizes[k], nout = sizes[k + 1], W = new Float64Array(nin * nout), sc = (gain || 1) * Math.sqrt(1 / nin);
    for (let j = 0; j < W.length; j++) W[j] = randn() * sc;
    L.push({ W, b: new Float64Array(nout), nin, nout });
  }
  return { sizes: sizes.slice(), L };
}
function netForward(net, x) {          // 戻り値 hs = [入力, 隠れ 1, …, 出力]（逆伝播で使う）
  let hs = [x];
  for (let k = 0; k < net.L.length; k++) {
    let { W, b, nin, nout } = net.L[k], h = hs[k], out = new Float64Array(nout), last = k === net.L.length - 1;
    for (let o = 0; o < nout; o++) { let s = b[o], r = o * nin; for (let i = 0; i < nin; i++) s += W[r + i] * h[i]; out[o] = last ? s : Math.tanh(s); }
    hs.push(out);
  }
  return hs;
}
function netOut(net, x) { let hs = netForward(net, x); return hs[hs.length - 1]; }
function zeroGrads(net) { return net.L.map((l) => ({ W: new Float64Array(l.W.length), b: new Float64Array(l.b.length) })); }
// ★ 逆伝播：gOut = ∂損失/∂出力 を受け取り、層を逆にたどって ∂損失/∂W, ∂損失/∂b を grads に足す
function netBackward(net, hs, gOut, grads) {
  let g = Float64Array.from(gOut);
  for (let k = net.L.length - 1; k >= 0; k--) {
    let { W, nin, nout } = net.L[k], h = hs[k], gW = grads[k].W, gb = grads[k].b, gin = new Float64Array(nin);
    for (let o = 0; o < nout; o++) { let go = g[o], r = o * nin; gb[o] += go; for (let i = 0; i < nin; i++) { gW[r + i] += go * h[i]; gin[i] += go * W[r + i]; } }
    if (k > 0) for (let i = 0; i < nin; i++) gin[i] *= 1 - h[i] * h[i];   // tanh の微分 1 − tanh²
    g = gin;
  }
  return grads;
}
function makeAdam(net) { return { t: 0, m: zeroGrads(net), v: zeroGrads(net) }; }
function adamStep(net, opt, grads, lr) {   // Adam：勾配の平均 m と 2 乗の平均 v で 1 歩ずつ大きさをそろえる
  opt.t++; let b1 = 0.9, b2 = 0.999, c1 = 1 - Math.pow(b1, opt.t), c2 = 1 - Math.pow(b2, opt.t);
  for (let k = 0; k < net.L.length; k++) for (let key2 of ['W', 'b']) {
    let p = net.L[k][key2], g = grads[k][key2], m = opt.m[k][key2], v = opt.v[k][key2];
    for (let j = 0; j < p.length; j++) {
      let gj = clampv(g[j], -1e3, 1e3); m[j] = b1 * m[j] + (1 - b1) * gj; v[j] = b2 * v[j] + (1 - b2) * gj * gj;
      p[j] -= (lr * (m[j] / c1)) / (Math.sqrt(v[j] / c2) + 1e-8);
    }
  }
}
// ★ 回帰の損失：0.5 × Σ(出力 − 正解)² の重みつき平均。idx = 使う例の番号、wt = 例ごとの重み（なければ 1）
function mseLossGrad(net, X, Y, idx, wt) {
  let grads = zeroGrads(net), loss = 0, wsum = 0;
  for (let n of idx) wsum += wt ? wt[n] : 1;
  if (!(wsum > 0)) return { loss: 0, grads };
  for (let n of idx) {
    let w = (wt ? wt[n] : 1) / wsum, hs = netForward(net, X[n]), out = hs[hs.length - 1], g = new Float64Array(out.length);
    for (let o = 0; o < out.length; o++) { let e = out[o] - Y[n][o]; loss += 0.5 * w * e * e; g[o] = w * e; }
    netBackward(net, hs, g, grads);
  }
  return { loss, grads };
}
function pickBatch(n, bs) { let idx = []; for (let k = 0; k < bs; k++) idx.push(Math.floor(rnd() * n)); return idx; }
function fitStep(net, opt, X, Y, bs, lr, wt) {   // ミニバッチ 1 回ぶん学習して、そのバッチの損失を返す（データが空なら何もしない）
  if (!X.length) return 0;
  let r = mseLossGrad(net, X, Y, pickBatch(X.length, bs), wt); adamStep(net, opt, r.grads, lr); return r.loss;
}
function datasetLoss(net, X, Y, wt) { let idx = []; for (let n = 0; n < X.length; n++) idx.push(n); return mseLossGrad(net, X, Y, idx, wt).loss; }
function copyNet(net) { return { sizes: net.sizes.slice(), L: net.L.map((l) => ({ W: Float64Array.from(l.W), b: Float64Array.from(l.b), nin: l.nin, nout: l.nout })) }; }
// ★ 勾配チェック：手で書いた勾配と、パラメータを ±h だけ動かした差分 (L(θ+h) − L(θ−h)) / 2h をくらべる（相対誤差の最大）
function gradCheck(net, lossOnly, grads, count) {
  let worst = 0, h = 1e-5;
  for (let k = 0; k < net.L.length; k++) for (let key2 of ['W', 'b']) {
    let p = net.L[k][key2], g = grads[k][key2];
    for (let c = 0; c < Math.min(count || 6, p.length); c++) {
      let j = Math.floor(rnd() * p.length), old = p[j];
      p[j] = old + h; let lp = lossOnly(); p[j] = old - h; let lm = lossOnly(); p[j] = old;
      let num = (lp - lm) / (2 * h), err = Math.abs(num - g[j]) / Math.max(1e-6, Math.abs(num) + Math.abs(g[j]));
      worst = Math.max(worst, err);
    }
  }
  return worst;
}
// ---- 2D のコースと車（位置 x, y、向き th。速さ一定、ハンドル u = 曲がり具合 1/半径）
const CAR_V = 1.6, CAR_DT = 0.05, U_MAX = 1.3;   // ★ 車の速さ・時間のきざみ・ハンドルの限界
const LOOK = [0.5, 1.2, 2.0];                     // ★ カメラが見る「前方の道の点」までの距離
const K_D = 2.2, K_PSI = 2.6;                     // ★ お手本（PD 制御）のゲイン
function makeTrack(n) {                 // くねった輪のコース（中心線を等間隔の n 点に）
  let dense = [], M = 4000;
  for (let k = 0; k < M; k++) {
    let f = (k / M) * 2 * Math.PI, r = 3 * (1 + 0.28 * Math.sin(2 * f + 0.6) + 0.1 * Math.cos(3 * f));
    dense.push([1.3 * r * Math.cos(f), r * Math.sin(f)]);
  }
  let cum = [0]; for (let k = 1; k <= M; k++) { let a = dense[k - 1], b = dense[k % M]; cum.push(cum[k - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  let len = cum[M], px = [], py = [], j = 0;
  for (let i = 0; i < n; i++) {
    let s = (i / n) * len; while (cum[j + 1] < s) j++;
    let a = dense[j], b = dense[(j + 1) % M], t = (s - cum[j]) / (cum[j + 1] - cum[j]);
    px.push(a[0] + t * (b[0] - a[0])); py.push(a[1] + t * (b[1] - a[1]));
  }
  let ang = [], kap = [], ds = len / n;
  for (let i = 0; i < n; i++) { let b = (i + 1) % n, a = (i - 1 + n) % n; ang.push(Math.atan2(py[b] - py[a], px[b] - px[a])); }
  for (let i = 0; i < n; i++) kap.push(wrapAng(ang[(i + 1) % n] - ang[(i - 1 + n) % n]) / (2 * ds));
  return { n, px, py, ang, kap, len, ds, hw: 0.5 };
}
function trkLocate(trk, x, y, hint) {   // いちばん近い中心線の点 i と、左を + とした横ずれ d
  let best = 0, bd = Infinity, lo = hint === undefined || hint < 0 ? 0 : hint - 30, hi = hint === undefined || hint < 0 ? trk.n - 1 : hint + 30;
  for (let k = lo; k <= hi; k++) { let i = ((k % trk.n) + trk.n) % trk.n, dd = (x - trk.px[i]) ** 2 + (y - trk.py[i]) ** 2; if (dd < bd) { bd = dd; best = i; } }
  let a = trk.ang[best], d = -(x - trk.px[best]) * Math.sin(a) + (y - trk.py[best]) * Math.cos(a);
  return { i: best, d };
}
function newCar(trk, i, d, psi) { i = ((i % trk.n) + trk.n) % trk.n; let a = trk.ang[i]; return { x: trk.px[i] - Math.sin(a) * (d || 0), y: trk.py[i] + Math.cos(a) * (d || 0), th: a + (psi || 0), i, d: d || 0, prog: 0, crashed: false }; }
function carStep(trk, car, u) {         // 1 歩進める。中心線から hw 以上はなれたらコースアウト
  if (car.crashed) return car;
  u = clampv(u, -U_MAX, U_MAX); car.th = wrapAng(car.th + CAR_V * u * CAR_DT);
  car.x += CAR_V * Math.cos(car.th) * CAR_DT; car.y += CAR_V * Math.sin(car.th) * CAR_DT;
  let old = car.i, L = trkLocate(trk, car.x, car.y, car.i), di = L.i - old;
  if (di > trk.n / 2) di -= trk.n; if (di < -trk.n / 2) di += trk.n;
  car.i = L.i; car.d = L.d; car.prog += di;
  if (Math.abs(car.d) > trk.hw) car.crashed = true;
  return car;
}
function carPsi(trk, car) { return wrapAng(car.th - trk.ang[car.i]); }   // 道の向きとのずれ
// ★ お手本（専門家）：コースの形を全部知っている PD 制御。u = 先の曲がり具合 − K_D × 横ずれ − K_PSI × 向きのずれ
function expertU(trk, car) {
  let ia = (car.i + Math.round(0.3 / trk.ds)) % trk.n;
  return clampv(trk.kap[ia] - K_D * car.d - K_PSI * Math.sin(carPsi(trk, car)), -U_MAX, U_MAX);
}
// ★ 方策が見るもの（観測）その 1：GPS とコンパス = 自分の位置と向きだけ（00〜03 で使う）。道の形は見えない
function carGps(car) { return Float64Array.from([car.x / 4, car.y / 3, Math.cos(car.th), Math.sin(car.th)]); }
// 観測 その 2：カメラ風。前方 LOOK[k] の道の点が、車から見て左右どれだけずれているか（07 で使う）
function carView(trk, car) {
  let o = new Float64Array(LOOK.length), c = Math.cos(car.th), s = Math.sin(car.th);
  for (let k = 0; k < LOOK.length; k++) {
    let i = (car.i + Math.round(LOOK[k] / trk.ds)) % trk.n, dx = trk.px[i] - car.x, dy = trk.py[i] - car.y;
    o[k] = -s * dx + c * dy;
  }
  return o;
}
// 方策 polFn(観測) → ハンドル で走らせる。noiseSd = ハンドルのゆらぎ。戻り値：周回したか、走った歩数、横ずれの列
function rollout(trk, polFn, start, steps, noiseSd, keepPath) {
  let car = newCar(trk, start.i, start.d, start.psi), ds = [], path = [];
  for (let t = 0; t < steps && !car.crashed; t++) {
    let u = polFn(car) + (noiseSd ? noiseSd * randn() : 0);
    carStep(trk, car, u); ds.push(car.d); if (keepPath) path.push([car.x, car.y]);
  }
  return { ok: !car.crashed, steps: ds.length, ds, path, car };
}
function lapSteps(trk) { return Math.ceil(trk.len / (CAR_V * CAR_DT)); }
// お手本を集める：laps 周、ハンドルに inj のゆらぎ（記録するのはお手本の正しい u）。コースアウトしたらその周は終わり
function collectDemos(trk, laps, inj, obsFn, X, Y, paths) {
  for (let l = 0; l < laps; l++) {
    let car = newCar(trk, rndInt(0, trk.n - 1), 0, 0), path = [];
    for (let t = 0; t < lapSteps(trk) && !car.crashed; t++) { let ue = expertU(trk, car); X.push(obsFn(car)); Y.push([ue]); path.push([car.x, car.y]); carStep(trk, car, ue + inj * randn()); }
    if (paths) paths.push(path);
  }
}
// ---- コースを画面に：view = { cx, cy, sc }（ワールド 1 m = sc ピクセル）
function trkFit(trk, x, y, w, h) { let sc = Math.min(w / 11.6, h / 8.6); return { cx: x + w / 2, cy: y + h / 2, sc }; }
function scrX(v, wx) { return v.cx + wx * v.sc; }
function scrY(v, wy) { return v.cy - wy * v.sc; }
function drawTrack(trk, v) {
  noFill(); stroke(52, 70, 62); strokeWeight(2 * trk.hw * v.sc); strokeJoin(ROUND);
  beginShape(); for (let i = 0; i <= trk.n; i++) vertex(scrX(v, trk.px[i % trk.n]), scrY(v, trk.py[i % trk.n])); endShape();
  stroke(...LINEC); strokeWeight(1); drawingContext.setLineDash([6, 8]);
  beginShape(); for (let i = 0; i <= trk.n; i++) vertex(scrX(v, trk.px[i % trk.n]), scrY(v, trk.py[i % trk.n])); endShape();
  drawingContext.setLineDash([]); strokeJoin(MITER);
}
function drawPathW(v, pts, col, sw, al) {   // ワールド座標の点列を折れ線で
  if (!pts || pts.length < 2) return;
  noFill(); stroke(col[0], col[1], col[2], al === undefined ? 255 : al); strokeWeight(sw || 2);
  beginShape(); for (let p of pts) vertex(scrX(v, p[0]), scrY(v, p[1])); endShape();
}
function drawCar(v, car, col) {
  let x = scrX(v, car.x), y = scrY(v, car.y), a = -car.th, L = 0.32 * v.sc, W = 0.18 * v.sc;
  push(); translate(x, y); rotate(a); noStroke(); fill(...(car.crashed ? [255, 90, 90] : col)); rect(-L / 2, -W / 2, L, W, 3); fill(...BG); rect(L / 2 - L * 0.28, -W / 2 + 2, L * 0.16, W - 4, 1); pop();
}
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
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 30); text(yl, g.x, g.y - 8);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く（空の beginShape を作らない）
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xOff, xs) {   // arr[i] を x = i（xs があれば xs[i]）に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i + (xOff || 0)), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { noStroke(); fill(...c); rect(x, y - 5, 16, 10, 2); fill(...INK); text(s, x + 22, y); y += 20; }
}
function log10s(v) { return Math.log10(Math.max(1e-9, v)); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function noNaN(v) { return Array.isArray(v) || ArrayBuffer.isView(v) ? Array.from(v).every(noNaN) : !(typeof v === 'number' && v !== v); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? LEAF : [255, 90, 90])); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
