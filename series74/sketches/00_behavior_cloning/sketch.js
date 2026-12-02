// ============================================
// 00 行動クローニング ─ お手本（専門家）が車でコースを走り、そのときの（観測, 行動）を集める。
// 小さなニューラルネット（4 → 32 → 32 → 1、tanh）で「観測 → ハンドル」を回帰し（＝まねる）、学んだ方策でひとりで走らせる。
// 観測は GPS とコンパス（自分の位置と向き）だけ。お手本はコースの形を全部知っている PD 制御（道具の expertU）。
// ニューラルネットと誤差逆伝播のしくみはシリーズ 68 の 04・05 で。
// スペース 学習の一時停止 / ↑↓ お手本の周回数 / R 種を変えてやり直す / H お手本の線を隠す
// ============================================

const NET_SIZES = [4, 32, 32, 1];        // ★ ネットの形（入力 4 = x, y, cos 向き, sin 向き）
const LR = 0.003, BATCH = 32;            // ★ 学習率とミニバッチの大きさ
const STEPS_PER_FRAME = 12, MAX_STEPS = 3000;   // ★ 1 フレームに学ぶ回数と、学習の合計
let trk, view, demoX = [], demoY = [], demoPaths = [], net, opt, lossHist = [], lossAcc = 0, stepsDone = 0, paused = false;
let nLaps = 2, seedNo = 1, runCar = null, runPath = [], runOk = 0, runCrash = 0, crashTimer = 0, showDemo = true;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  trk = makeTrack(400); rebuild();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function rebuild() {                    // お手本を集め直して、ネットを最初から
  seedRng(740 + seedNo * 31 + nLaps);
  demoX = []; demoY = []; demoPaths = [];
  collectDemos(trk, nLaps, 0, carGps, demoX, demoY, demoPaths);
  net = makeNet(NET_SIZES); opt = makeAdam(net); lossHist = []; lossAcc = 0; stepsDone = 0;
  runOk = 0; runCrash = 0; newRun();
}
function newRun() { runCar = newCar(trk, 0, 0, 0); runPath = []; crashTimer = 0; }
function policyU(car) { return netOut(net, carGps(car))[0]; }   // ★ 学んだ方策：観測 → ハンドル

function draw() {
  background(...BG);
  // ---- 学習（少しずつ）
  if (!paused && stepsDone < MAX_STEPS) for (let k = 0; k < STEPS_PER_FRAME; k++) {
    lossAcc += fitStep(net, opt, demoX, demoY, BATCH, LR); stepsDone++;
    if (stepsDone % 20 === 0) { lossHist.push(lossAcc / 20); lossAcc = 0; }
  }
  // ---- 学んだ方策で走らせる（1 フレーム 2 歩）
  if (crashTimer > 0) { crashTimer--; if (crashTimer === 0) newRun(); }
  else for (let k = 0; k < 2; k++) {
    carStep(trk, runCar, policyU(runCar)); runPath.push([runCar.x, runCar.y]);
    if (runCar.crashed) { runCrash++; crashTimer = 50; break; }
    if (runCar.prog >= trk.n) { runOk++; newRun(); break; }
  }
  hudTitle('行動クローニング：お手本の（観測, 行動）を回帰でまねる', 'スペース 学習 ' + (paused ? '止めている' : '進める') + '　↑↓ お手本の周回数 ' + nLaps + '　R 種を変える　H お手本の線 ' + (showDemo ? '表示' : '隠す') + '　（観測 = 位置と向きだけ。お手本 = コースを知っている PD 制御）');
  // ---- コース
  let tw = Math.min(width * 0.56, 760); view = trkFit(trk, 20, 96, tw, height - 130);
  drawTrack(trk, view);
  if (showDemo) for (let p of demoPaths) drawPathW(view, p, CHALK, 2, 150);
  drawPathW(view, runPath, PINK, 2.5);
  drawCar(view, runCar, PINK);
  let sx = scrX(view, trk.px[0]), sy = scrY(view, trk.py[0]); stroke(...INK); strokeWeight(2); line(sx - 14, sy, sx + 14, sy);
  note('黄 = お手本の走り（' + demoX.length + ' 組の（観測, 行動））　桃 = 学んだ方策がひとりで走る', 30, height - 18, INK, 14);
  if (crashTimer > 0) note('コースアウト！', scrX(view, runCar.x) + 12, scrY(view, runCar.y) - 10, [255, 110, 110], 16);
  // ---- 学習曲線
  let px = 20 + tw + 50, pw = width - px - 40;
  let g = { x: px + 30, y: 130, w: pw - 30, h: 190, x0: 0, x1: MAX_STEPS / 20, y0: -5, y1: 0 };
  plotAxes(g, '学習の回数（× 20）', '損失（対数）log10 ½(出力 − お手本)²', [0, 50, 100, 150], [-5, -4, -3, -2, -1, 0]);
  drawCurve(g, lossHist.map(log10s), SKY, 2);
  // ---- お手本の行動 vs 方策の出力（データの上で）
  let s = { x: px + 30, y: 400, w: Math.min(pw - 30, 260), h: Math.min(pw - 30, 260), x0: -U_MAX, x1: U_MAX, y0: -U_MAX, y1: U_MAX };
  s.h = Math.min(s.h, height - s.y - 110);
  plotAxes(s, 'お手本の u', '方策の u（データの上）', [-1, 0, 1], [-1, 0, 1]);
  stroke(...LINEC); line(gX(s, -U_MAX), gY(s, -U_MAX), gX(s, U_MAX), gY(s, U_MAX));
  noStroke(); fill(...CHALK);
  for (let n = 0; n < demoX.length; n += 3) circle(gX(s, demoY[n][0]), gY(s, netOut(net, demoX[n])[0]), 4);
  let tx = s.x + s.w + 24;
  note('学習 ' + stepsDone + ' / ' + MAX_STEPS + ' 回', tx, s.y + 10, INK, 15);
  note('いまの損失 ' + (lossHist.length ? lossHist[lossHist.length - 1].toExponential(1) : '-'), tx, s.y + 34, SKY, 14);
  note('1 周できた ' + runOk + ' 回', tx, s.y + 66, LEAF, 15);
  note('コースアウト ' + runCrash + ' 回', tx, s.y + 90, PINK, 15);
  note('点が対角線に乗る', tx, s.y + 130, DIMC, 13); note('= データの上ではまねできた', tx, s.y + 148, DIMC, 13);
  note('それでも外れるのはなぜ？', tx, s.y + 174, CHALK, 13); note('→ 01 まちがいが積み重なる', tx, s.y + 192, CHALK, 13);
  drawSelfTest();
}

function keyPressed() {
  if (key === ' ') paused = !paused;
  if (key === 'r' || key === 'R') { seedNo++; rebuild(); }
  if (key === 'h' || key === 'H') showDemo = !showDemo;
  if (key === UP_ARROW && nLaps < 8) { nLaps++; rebuild(); }
  if (key === DOWN_ARROW && nLaps > 1) { nLaps--; rebuild(); }
  return false;
}

// やってみよう
// 1. 学習の途中と終わりで、桃色の車の走りはどう変わる？ 損失のグラフとくらべよう
// 2. ↑↓ でお手本を 1 周 → 8 周にすると、1 周できる回数は増える？（増えないこともある。01 で理由を見る）
// 3. NET_SIZES を [4, 8, 1] にすると？ [4, 64, 64, 1] にすると？
// 4. 観測 carGps を「速さも入れる」など変えるとしたら、何を足すとよさそう？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(7400);
  let tk = makeTrack(400), X = [], Y = [], paths = [];
  check('コース：中心線の点は ' + tk.n + ' 個、1 周 ' + fmtN(tk.len, 1) + ' m、曲がり具合の最大 ' + fmtN(Math.max(...tk.kap.map(Math.abs)), 2) + ' < ハンドルの限界 ' + U_MAX, tk.px.length === 400 && Math.max(...tk.kap.map(Math.abs)) < U_MAX);
  let c0 = newCar(tk, 123, 0, 0), L0 = trkLocate(tk, c0.x, c0.y);
  check('中心線の上に置いた車：横ずれ d = 0、いちばん近い点 = 置いた点', L0.i === 123 && near(L0.d, 0, 1e-9));
  let c1 = newCar(tk, 50, 0.2, 0);
  check('左へ 0.2 m ずらして置く → d = +0.2（左が +）', near(trkLocate(tk, c1.x, c1.y).d, 0.2, 1e-6));
  collectDemos(tk, 1, 0, carGps, X, Y, paths);
  check('お手本（PD 制御）はゆらぎなしで 1 周（' + X.length + ' 歩）コースアウトしない', X.length === lapSteps(tk) && Y.every((y) => Math.abs(y[0]) <= U_MAX));
  let n2 = makeNet([4, 16, 16, 1]), idx = [0, 40, 80, 120, 160, 200, 240, 280];
  let r = mseLossGrad(n2, X, Y, idx), err = gradCheck(n2, () => mseLossGrad(n2, X, Y, idx).loss, r.grads, 6);
  check('手で書いた誤差逆伝播の勾配 = 差分の勾配（相対誤差 ' + err.toExponential(1) + ' < 1e-4）', err < 1e-4);
  check('ネットの出力の形：4 → 16 → 16 → 1、重みの数 ' + n2.L.reduce((s, l) => s + l.W.length + l.b.length, 0), netOut(n2, X[0]).length === 1 && n2.L[0].W.length === 64 && n2.L.length === 3);
  let before = datasetLoss(n2, X, Y), o2 = makeAdam(n2);
  for (let k = 0; k < 300; k++) fitStep(n2, o2, X, Y, 32, 0.003);
  let after = datasetLoss(n2, X, Y);
  check('行動クローニングの損失が下がる（300 回で ' + before.toExponential(1) + ' → ' + after.toExponential(1) + '）', after < before);
  let mu = meanOf(Y.map((y) => y[0])), eNet = meanOf(X.map((x, n) => Math.abs(netOut(n2, x)[0] - Y[n][0]))), eConst = meanOf(Y.map((y) => Math.abs(y[0] - mu)));
  check('お手本の状態の上で：方策の平均誤差 ' + fmtN(eNet, 3) + ' < いつも平均を出すだけの誤差 ' + fmtN(eConst, 3), eNet < eConst);
  check('学習のあとも NaN なし', noNaN(n2.L.map((l) => Array.from(l.W)).flat()));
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
    let f = (k / M) * 2 * Math.PI, r = 3 * (1 + 0.16 * Math.sin(2 * f + 0.6) + 0.09 * Math.cos(3 * f) + 0.05 * Math.sin(5 * f + 1));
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
