// ============================================
// 05 段数を減らす（DDIM）─ 04 と同じしくみで学んだ 1 つのネットを、2 つの作り方で使う。
// DDPM：40 段すべてで少しずつノイズを足しながら戻る（確率的）。DDIM：ノイズを足さず、段を飛ばして k 段で戻る（決定的）。
// DDIM の 1 段：いまの x と eps_hat から x_0 を予想 → その x_0 と同じ eps_hat で、前の段の位置を組み立てる。
// 同じノイズ x_T から始めると、DDIM は何度やっても同じ点になる。段数（= ネットを呼ぶ回数）と、データとのずれをくらべる。
// 1 2 3 データの形 / N 別のノイズ x_T / スペース 学習を止める・続ける / R 学習をやり直す
// ============================================

const NT = 40, HID = 64, BS = 64, STEPS_PER_FRAME = 4, TRAIN_MAX = 6000;   // ★ 04 と同じ設定（1 コマの学習は 4 回）
const KS = [1, 2, 5, 10, 20, 40];        // ★ くらべる DDIM の段数
const NGEN = 300, CALLS_PER_FRAME = 3;    // ★ 作る点の数、1 コマでネットを呼ぶ回数（生成）
let shapeKind = 1, dataPts = null, refPts = null, sch = null, dnet, dopt, steps = 0, paused = false, xtSeed = 1;
let xT = null, results = [], job = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  sch = makeSched(NT, 1e-3, 0.25); rebuild();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function rebuild() {
  seedRng(7505 + shapeKind); dataPts = makeShape(shapeKind, 2000); refPts = makeShape(shapeKind, NGEN);
  dnet = makeNet([2 + TEMB_N, HID, HID, 2]); dopt = makeAdam(dnet); steps = 0;
  trainSome(250); newNoise();
}
function newNoise() {
  let keep = rngState; seedRng(75050 + xtSeed); xT = new Float64Array(2 * NGEN); for (let j = 0; j < xT.length; j++) xT[j] = randn(); rngState = keep;
  results = []; for (let j = 0; j <= KS.length; j++) results.push(null); startJob(0);
}
function lrAt(s) { return 0.008 * (0.1 + 0.9 * 0.5 * (1 + Math.cos(Math.PI * Math.min(1, s / TRAIN_MAX)))); }
function trainSome(k) { for (let i = 0; i < k && steps < TRAIN_MAX; i++) { diffTrainStep(dnet, dopt, sch, dataPts, 2, BS, lrAt(steps)); steps++; } }
function ddimRun(net, x, k) {            // ★ k 段の DDIM（決定的）。ネットを k 回呼ぶ
  let ts = ddimTimes(NT, k);
  for (let i = 0; i < k; i++) { let eh = Float64Array.from(predEps(net, x, x.length / 2, 2, ts[i], NT)); ddimStep(sch, ts[i], ts[i + 1], x, eh); }
  return x;
}
function startJob(j) {                  // j = 0 は DDPM、1〜 は DDIM の KS[j − 1] 段。1 コマに少しずつ進める
  let ts = j === 0 ? Array.from({ length: NT + 1 }, (_, i) => NT - i) : ddimTimes(NT, KS[j - 1]);
  job = { j, x: Float64Array.from(xT), ts, i: 0, ms: 0, rng: 7559 };
}
function advanceJob(calls) {             // ★ ネットを calls 回まで呼んで、いまの作り方を進める
  let t0 = performance.now(), keep = rngState; rngState = job.rng;          // DDPM が足すノイズは、決まった種の列から
  for (let c = 0; c < calls && job.i < job.ts.length - 1; c++, job.i++) {
    let t = job.ts[job.i], eh = Float64Array.from(predEps(dnet, job.x, NGEN, 2, t, NT));
    if (job.j === 0) ddpmStep(sch, t, job.x, eh); else ddimStep(sch, t, job.ts[job.i + 1], job.x, eh);
  }
  job.rng = rngState; rngState = keep; job.ms += performance.now() - t0;
  if (job.i >= job.ts.length - 1) {
    results[job.j] = { pts: job.x, ms: job.ms, d: swd(job.x, refPts), calls: job.ts.length - 1 };
    startJob((job.j + 1) % (KS.length + 1));
  }
}

function draw() {
  paper();
  if (!paused) trainSome(STEPS_PER_FRAME);
  advanceJob(CALLS_PER_FRAME);
  hudTitle('段数を減らす：DDPM（40 段・確率的）と DDIM（k 段・決定的）', '1 2 3 データの形（' + SHAPE_NAMES[shapeKind] + '）　N 別のノイズ x_T　スペース 学習を' + (paused ? '続ける' : '止める') + '　R 学習をやり直す　（学習 ' + steps + ' / ' + TRAIN_MAX + ' 回）');
  let n = KS.length + 2, pw = Math.min(170, (width - 60) / 4 - 14), cols = 4;
  for (let j = -1; j <= KS.length; j++) {
    let c = (j + 1) % cols, r = Math.floor((j + 1) / cols), x0 = 40 + c * (pw + 14), y0 = 110 + r * (pw + 52);
    let vw = { ox: x0 + pw / 2, oy: y0 + pw / 2, s: pw / 5.4 };
    panelBox(x0, y0, pw, pw);
    if (j < 0) { dots(refPts, VERM, 110, 2.5, vw, 2.65); note('データ', x0, y0 + pw + 18, VERM, 13); continue; }
    let rs = results[j]; if (!rs) continue;
    dots(rs.pts, j === 0 ? PLUM : INDIGO, 120, 2.5, vw, 2.65);
    note((j === 0 ? 'DDPM 40 段' : 'DDIM ' + KS[j - 1] + ' 段') + '　ずれ ' + fmtN(rs.d, 3), x0, y0 + pw + 18, j === 0 ? PLUM : INDIGO, 13);
    note('ネット ' + rs.calls + ' 回・' + fmtN(rs.ms, 1) + ' ms', x0, y0 + pw + 36, DIMC, 12);
  }
  // ---- 右：段数とずれのグラフ
  let gx = 40 + cols * (pw + 14) + 30, gw = width - gx - 40;
  if (gw > 200) {
    let g = { x: gx, y: 140, w: gw, h: Math.min(260, height * 0.33), x0: 0, x1: Math.log10(40), y0: 0, y1: 0.4 };
    plotAxes(g, '段数（ネットを呼ぶ回数、log）', 'データとのずれ（同じ x_T から）', [], [0, 0.2, 0.4]);
    noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP); for (let k of KS) text(k, gX(g, Math.log10(k)), g.y + g.h + 4);
    let pts = []; for (let j = 1; j <= KS.length; j++) if (results[j]) pts.push([gX(g, Math.log10(KS[j - 1])), gY(g, results[j].d)]);
    stroke(...INDIGO); strokeWeight(2); polyline(pts); noStroke(); fill(...INDIGO); for (let p of pts) circle(p[0], p[1], 8);
    if (results[0]) { fill(...PLUM); circle(gX(g, Math.log10(40)), gY(g, results[0].d), 12); note('DDPM', gX(g, Math.log10(40)) - 50, gY(g, results[0].d) - 10, PLUM, 13); }
    let ty = g.y + g.h + 60; panelBox(gx, ty, gw, 190);
    note('DDIM の 1 段（段 t → 前の段 s）', gx + 14, ty + 26, INK, 15);
    note('x_0 の予想 = (x − √(1 − alpha_bar_t)·eps_hat) / √alpha_bar_t', gx + 14, ty + 52, DIMC, 13);
    note('x ← √alpha_bar_s · x_0 の予想 + √(1 − alpha_bar_s) · eps_hat', gx + 14, ty + 74, DIMC, 13);
    note('ノイズを足さないので、同じ x_T → いつも同じ答え', gx + 14, ty + 106, INDIGO, 13);
    note('段を飛ばすほど速い。1 段だと「平均の形」にぼける', gx + 14, ty + 130, INDIGO, 13);
    note('DDPM は段ごとにノイズを足すので、段を飛ばせない', gx + 14, ty + 154, PLUM, 13);
  }
  drawSelfTest();
}
function keyPressed() {
  if (key === '1' || key === '2' || key === '3') { shapeKind = +key - 1; rebuild(); }
  if (key === 'n' || key === 'N') { xtSeed++; newNoise(); }
  if (key === ' ') paused = !paused;
  if (key === 'r' || key === 'R') rebuild();
  return false;
}

// やってみよう
// 1. DDIM 1 段・2 段・5 段で、形がどう変わる？ 何段あれば DDPM 40 段と同じぐらい？
// 2. N で x_T を変えても、各パネルの「ずれ」はあまり変わらない？ DDIM 10 段を 2 回くらべると？
// 3. KS に 3 や 30 を足してグラフを細かくしよう
// 4. ロボットの方策では、1 回の行動を決めるのに何 ms 使える？ 段数と速さのバランスを考えよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let keepS = sch; sch = makeSched(NT, 1e-3, 0.25);
  let x = Float64Array.of(0.08, -0.13), eh = Float64Array.of(0.05, -0.04), aT = sch.abar[NT];
  let hand = [(0.08 - Math.sqrt(1 - aT) * 0.05) / Math.sqrt(aT), (-0.13 + Math.sqrt(1 - aT) * 0.04) / Math.sqrt(aT)], y = Float64Array.from(x); ddimStep(sch, NT, 0, y, eh);
  check('DDIM 1 段（x_T → x_0）= 手計算 (x − √(1 − alpha_bar)·eps_hat)/√alpha_bar（1e-12）', near(y[0], hand[0], 1e-12) && near(y[1], hand[1], 1e-12));
  let x0 = [0.3, -0.7], okX = true;
  for (let k of [1, 5, 40]) {
    let z = Float64Array.of(1.1, 0.2), ts = ddimTimes(NT, k);
    for (let i = 0; i < k; i++) { let a = sch.abar[ts[i]], e = Float64Array.from([0, 1].map((q) => (z[q] - Math.sqrt(a) * x0[q]) / Math.sqrt(1 - a))); ddimStep(sch, ts[i], ts[i + 1], z, e); }
    if (!near(z[0], x0[0], 1e-9) || !near(z[1], x0[1], 1e-9)) okX = false;
  }
  check('正しい eps を当てる予測なら、DDIM は 1・5・40 段のどれでも x_0 にぴったり着く', okX);
  let okT = true; for (let k of KS) { let ts = ddimTimes(NT, k); if (ts.length !== k + 1 || ts[0] !== NT || ts[k] !== 0) okT = false; for (let i = 1; i < ts.length; i++) if (!(ts[i] < ts[i - 1])) okT = false; }
  check('k 段の DDIM が通る段：k + 1 個、40 から 0 へ減るだけ', okT);
  seedRng(7516); let n1 = makeNet([2 + TEMB_N, 16, 16, 2]), a1 = new Float64Array(40); for (let j = 0; j < 40; j++) a1[j] = randn();
  let r1 = ddimRun(n1, Float64Array.from(a1), 10), r2 = ddimRun(n1, Float64Array.from(a1), 10), same = true; for (let j = 0; j < 40; j++) if (r1[j] !== r2[j]) same = false;
  check('DDIM は決定的：同じ x_T から 2 回 → まったく同じ点', same);
  let d = makeShape(1, 400), o1 = makeAdam(n1), ex = new Float64Array(400), ee = new Float64Array(400), et = [];
  for (let k = 0; k < 200; k++) { let tt = 1 + Math.floor(rnd() * NT), aa = sch.abar[tt]; et.push(tt / NT); for (let q = 0; q < 2; q++) { let e = randn(); ee[2 * k + q] = e; ex[2 * k + q] = Math.sqrt(aa) * d[2 * k + q] + Math.sqrt(1 - aa) * e; } }
  let EX = buildIn(ex, 200, 2, et, null, 0), l0 = mseLoss(n1, EX, ee, 200);
  for (let s = 0; s < 300; s++) diffTrainStep(n1, o1, sch, d, 2, 32, 0.006);
  check('300 回学習すると、決まった評価用の組でノイズを当てる損失が下がる', mseLoss(n1, EX, ee, 200) < l0);
  sch = keepS;
  reportSelfTest();
}

// ==================================================
// ここから下は「生成モデルの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（インクのにじみ：生成りの紙、墨の文字、藍 = 生成したもの、朱 = お手本・データ）
const BG = [245, 241, 232];             // 背景（生成りの紙）
const INK = [30, 32, 44];               // 文字（墨）
const INDIGO = [46, 64, 152], VERM = [218, 72, 40], MOSS = [60, 126, 84], OCHRE = [186, 132, 24], PLUM = [126, 66, 140], TEAL = [22, 122, 136];
const DIMC = [114, 108, 100], PANEL = [234, 228, 216], LINEC = [192, 184, 170], OKC = [36, 128, 68], BADC = [200, 40, 50];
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
let paperBuf = null;
function paper() {                      // 紙の地（にじみの点を一度だけ描いて使い回す。乱数の列は使わない）
  if (!paperBuf || paperBuf.width !== width || paperBuf.height !== height) {
    paperBuf = createGraphics(width, height); paperBuf.background(...BG); paperBuf.noStroke();
    for (let k = 0; k < 260; k++) {
      let hx = Math.abs(Math.sin(k * 12.9898) * 43758.5453) % 1, hy = Math.abs(Math.sin(k * 78.233) * 12345.678) % 1, hr = Math.abs(Math.sin(k * 3.7)) % 1;
      paperBuf.fill(INDIGO[0], INDIGO[1], INDIGO[2], 5); paperBuf.circle(hx * width, hy * height, 20 + 90 * hr);
    }
  }
  image(paperBuf, 0, 0);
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
function rndInt(a, b) { return a + Math.floor(rnd() * (b - a + 1)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
// ---- 小さなニューラルネット（全結合、隠れ層は tanh、出力はそのまま）。誤差逆伝播は手書き、最適化は Adam
// net = { sizes: [入力, 隠れ, …, 出力], L: [{ W, b }, …] }（W[o * nin + i] = 入力 i → 出力 o の重み）
// まとめて計算：入力 X は B 行 × nin 列を 1 本の Float64Array に並べたもの（行 = 1 つの例）
function makeNet(sizes, gain) {
  let L = [];
  for (let k = 0; k + 1 < sizes.length; k++) {
    let nin = sizes[k], nout = sizes[k + 1], W = new Float64Array(nin * nout), sc = (gain || 1) * Math.sqrt(1 / nin);
    for (let j = 0; j < W.length; j++) W[j] = randn() * sc;
    L.push({ W, b: new Float64Array(nout), nin, nout });
  }
  return { sizes: sizes.slice(), L, acts: null, nB: 0 };
}
function netRun(net, X, B) {           // 前向き：B 個の例をまとめて。各層の出力を net.acts に残す（逆伝播で使う）
  if (net.nB !== B || !net.acts) { net.acts = [null]; for (let k = 0; k < net.L.length; k++) net.acts.push(new Float64Array(B * net.L[k].nout)); net.nB = B; }
  net.acts[0] = X;
  for (let k = 0; k < net.L.length; k++) {
    let { W, b, nin, nout } = net.L[k], h = net.acts[k], out = net.acts[k + 1], last = k === net.L.length - 1;
    for (let n = 0; n < B; n++) {
      let hi = n * nin, oi = n * nout;
      for (let o = 0; o < nout; o++) { let s = b[o], r = o * nin; for (let i = 0; i < nin; i++) s += W[r + i] * h[hi + i]; out[oi + o] = last ? s : Math.tanh(s); }
    }
  }
  return net.acts[net.L.length];
}
function netOut(net, x) { return Float64Array.from(netRun(net, Float64Array.from(x), 1)); }   // 1 つだけ
function zeroGrads(net) { return net.L.map((l) => ({ W: new Float64Array(l.W.length), b: new Float64Array(l.b.length) })); }
// ★ 逆伝播：gOut = ∂損失/∂出力（B 行）を受け取り、層を逆にたどって ∂損失/∂W, ∂損失/∂b を grads に足す。戻り値 = ∂損失/∂入力
function netBack(net, B, gOut, grads) {
  let g = gOut;
  for (let k = net.L.length - 1; k >= 0; k--) {
    let { W, nin, nout } = net.L[k], h = net.acts[k], gin = new Float64Array(B * nin), gW = grads ? grads[k].W : null, gb = grads ? grads[k].b : null;
    for (let n = 0; n < B; n++) {
      let hi = n * nin, oi = n * nout;
      for (let o = 0; o < nout; o++) {
        let go = g[oi + o], r = o * nin; if (go === 0) continue;
        if (gb) gb[o] += go;
        for (let i = 0; i < nin; i++) { if (gW) gW[r + i] += go * h[hi + i]; gin[hi + i] += go * W[r + i]; }
      }
    }
    if (k > 0) for (let j = 0; j < gin.length; j++) gin[j] *= 1 - h[j] * h[j];   // tanh の微分 1 − tanh²
    g = gin;
  }
  return g;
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
// ★ 回帰の損失：0.5 × Σ(出力 − 正解)² の平均（B 行）。勾配を grads に足して損失を返す
function mseStep(net, X, Y, B, grads) {
  let out = netRun(net, X, B), g = new Float64Array(out.length), loss = 0;
  for (let j = 0; j < out.length; j++) { let e = out[j] - Y[j]; loss += 0.5 * e * e; g[j] = e / B; }
  netBack(net, B, g, grads); return loss / B;
}
function mseLoss(net, X, Y, B) { let out = netRun(net, X, B), s = 0; for (let j = 0; j < out.length; j++) s += 0.5 * (out[j] - Y[j]) ** 2; return s / B; }
function copyNet(net) { return { sizes: net.sizes.slice(), L: net.L.map((l) => ({ W: Float64Array.from(l.W), b: Float64Array.from(l.b), nin: l.nin, nout: l.nout })), acts: null, nB: 0 }; }
// ★ 勾配チェック：手で書いた勾配と、重みを ±h だけ動かした差分 (L(θ+h) − L(θ−h)) / 2h をくらべる（相対誤差の最大）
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
// ---- 時刻の埋め込み：t（0〜1）を sin と cos の特徴にして入力に足す（ネットが「いまどの段か」を知るため）
const TEMB_F = [1, 2, 4, 8];            // ★ 周波数（× π）
const TEMB_N = 1 + 2 * TEMB_F.length;   // 特徴の数（t そのもの + sin・cos）
function tEmbInto(arr, at, t) { arr[at] = t; for (let k = 0; k < TEMB_F.length; k++) { arr[at + 1 + 2 * k] = Math.sin(TEMB_F[k] * Math.PI * t); arr[at + 2 + 2 * k] = Math.cos(TEMB_F[k] * Math.PI * t); } }
// 入力の行を組み立てる：[x（dim 個）, 時刻の特徴, 条件（cdim 個）]。ts = 時刻（数 1 つ or B 個の配列）、cs = 条件（B × cdim、なければ null）
function buildIn(xs, B, dim, ts, cs, cdim) {
  let w = dim + TEMB_N + (cdim || 0), X = new Float64Array(B * w);
  for (let n = 0; n < B; n++) {
    let r = n * w; for (let i = 0; i < dim; i++) X[r + i] = xs[n * dim + i];
    tEmbInto(X, r + dim, typeof ts === 'number' ? ts : ts[n]);
    for (let i = 0; i < (cdim || 0); i++) X[r + dim + TEMB_N + i] = cs[n * cdim + i];
  }
  return X;
}
// ---- ノイズのスケジュール：x_t = √alpha_bar_t · x_0 + √(1 − alpha_bar_t) · eps
function makeSched(nT, b0, b1) {        // ★ β を b0 から b1 まで直線で増やす。alpha_bar_t = Π (1 − β_s)
  let beta = [0], abar = [1];
  for (let t = 1; t <= nT; t++) { let bt = b0 + ((b1 - b0) * (t - 1)) / Math.max(1, nT - 1); beta.push(bt); abar.push(abar[t - 1] * (1 - bt)); }
  return { nT, beta, abar };
}
// ★ 逆向きの 1 段（確率的）：x_{t−1} = (x_t − β_t/√(1 − alpha_bar_t) · eps_hat)/√(1 − β_t) + σ_t z
function ddpmStep(sch, t, x, eh) {
  let bt = sch.beta[t], a = 1 / Math.sqrt(1 - bt), c = bt / Math.sqrt(1 - sch.abar[t]), sg = t > 1 ? Math.sqrt((bt * (1 - sch.abar[t - 1])) / (1 - sch.abar[t])) : 0;
  for (let j = 0; j < x.length; j++) x[j] = clampv(a * (x[j] - c * eh[j]) + (sg > 0 ? sg * randn() : 0), -8, 8);
}
// ★ DDIM の 1 段（決定的）：x_0 を予想 → 前の段 tp の位置へ。tp = 0 なら x_0 そのもの
function ddimStep(sch, t, tp, x, eh) {
  let at = sch.abar[t], ap = sch.abar[tp];
  for (let j = 0; j < x.length; j++) { let x0 = clampv((x[j] - Math.sqrt(1 - at) * eh[j]) / Math.sqrt(at), -8, 8); x[j] = Math.sqrt(ap) * x0 + Math.sqrt(1 - ap) * eh[j]; }
}
function ddimTimes(nT, k) { let ts = []; for (let i = 0; i <= k; i++) ts.push(Math.round((nT * (k - i)) / k)); return ts; }   // k 段の DDIM で通る段（nT → 0）
// ---- 拡散モデル（DDPM）：ネットは x_t と段 t から、足されたノイズ eps を当てる
// ★ 学習の 1 歩：データから bs 個、段 t、ノイズ eps を引き、x_t から eps を当てる二乗誤差。condOf(i) = データ i の条件（なければ null）
function diffTrainStep(net, opt, sch, xs, dim, bs, lr, condOf, cdim) {
  let n = xs.length / dim, x = new Float64Array(bs * dim), eps = new Float64Array(bs * dim), ts = new Float64Array(bs), cs = cdim ? new Float64Array(bs * cdim) : null;
  for (let k = 0; k < bs; k++) {
    let i = Math.floor(rnd() * n), t = 1 + Math.floor(rnd() * sch.nT), a = Math.sqrt(sch.abar[t]), s = Math.sqrt(1 - sch.abar[t]);
    for (let d = 0; d < dim; d++) { let e = randn(); eps[k * dim + d] = e; x[k * dim + d] = a * xs[i * dim + d] + s * e; }
    ts[k] = t / sch.nT; if (cdim) { let c = condOf(i); for (let j = 0; j < cdim; j++) cs[k * cdim + j] = c[j]; }
  }
  let grads = zeroGrads(net), loss = mseStep(net, buildIn(x, bs, dim, ts, cs, cdim), eps, bs, grads);
  adamStep(net, opt, grads, lr); return loss;
}
function predEps(net, x, B, dim, t, nT, cs, cdim) { return netRun(net, buildIn(x, B, dim, t / nT, cs, cdim), B); }   // ネットの eps_hat（B 行）
// ---- 2 次元の点の形（データ）。どれも種つきの乱数で作る。n 点を [x0, y0, x1, y1, …] に
function makeShape(kind, n) {
  let out = new Float64Array(2 * n);
  for (let i = 0; i < n; i++) {
    let x, y;
    if (kind === 0) {                    // 三日月 2 つ
      let u = rnd() * Math.PI, top = rnd() < 0.5;
      x = top ? Math.cos(u) - 0.5 : 0.5 - Math.cos(u); y = top ? Math.sin(u) - 0.25 : 0.25 - Math.sin(u);
      x = x * 1.1 + 0.06 * randn(); y = y * 1.1 + 0.06 * randn();
    } else if (kind === 1) {             // 輪の上の 8 つの山
      let k = Math.floor(rnd() * 8), a = (k * Math.PI) / 4; x = 1.4 * Math.cos(a) + 0.1 * randn(); y = 1.4 * Math.sin(a) + 0.1 * randn();
    } else {                             // うずまき
      let u = rnd(), r = 0.25 + 1.35 * u, a = 4.2 * Math.PI * u; x = r * Math.cos(a) + 0.05 * randn(); y = r * Math.sin(a) + 0.05 * randn();
    }
    out[2 * i] = x; out[2 * i + 1] = y;
  }
  return out;
}
const SHAPE_NAMES = ['三日月 2 つ', '輪の 8 つの山', 'うずまき'];
// ---- 分布どうしのずれ
function w1Sorted(a, b) {               // 1 次元のワッサースタイン距離（並べた値を分位点ごとにくらべる。長さがちがってもよい）
  let A = Array.from(a).sort((p, q) => p - q), B2 = Array.from(b).sort((p, q) => p - q), m = 200, s = 0;
  if (!A.length || !B2.length) return 0;
  for (let k = 0; k < m; k++) { let u = (k + 0.5) / m; s += Math.abs(A[Math.min(A.length - 1, Math.floor(u * A.length))] - B2[Math.min(B2.length - 1, Math.floor(u * B2.length))]); }
  return s / m;
}
function swd(P, Q, nd) {                // ★ スライス・ワッサースタイン：決まった nd 本の向きに影を落として 1 次元の距離を平均
  let s = 0; nd = nd || 12;
  for (let k = 0; k < nd; k++) {
    let a = (k * Math.PI) / nd, c = Math.cos(a), sn = Math.sin(a), pa = [], qa = [];
    for (let i = 0; i < P.length / 2; i++) pa.push(c * P[2 * i] + sn * P[2 * i + 1]);
    for (let i = 0; i < Q.length / 2; i++) qa.push(c * Q[2 * i] + sn * Q[2 * i + 1]);
    s += w1Sorted(pa, qa);
  }
  return s / nd;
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
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（線の色で先も塗る）
  let L = Math.hypot(x2 - x1, y2 - y1); if (L < 1e-6) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = Math.min(hs || 7, L * 0.6);
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; push(); noStroke(); fill(c); triangle(x2, y2, x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5, x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5); pop();
}
function dots(pts, col, a, d, vw, r) {  // 点の集まり [x0, y0, …] を画面に（vw = { ox, oy, s }、y は上向き。r があれば −r〜r の外は描かない）
  noStroke(); fill(col[0], col[1], col[2], a);
  for (let i = 0; i < pts.length / 2; i++) { let x = pts[2 * i], y = pts[2 * i + 1]; if (r && (Math.abs(x) > r || Math.abs(y) > r)) continue; circle(vw.ox + x * vw.s, vw.oy - y * vw.s, d); }
}
function frameBox(vw, r, lab) {         // 正方形の窓（−r〜r）の枠と見出し
  noFill(); stroke(...LINEC); strokeWeight(1); rect(vw.ox - r * vw.s, vw.oy - r * vw.s, 2 * r * vw.s, 2 * r * vw.s, 6);
  if (lab) note(lab, vw.ox - r * vw.s, vw.oy - r * vw.s - 8, INK, 14);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function noNaN(v) { return Array.isArray(v) || ArrayBuffer.isView(v) ? Array.from(v).every(noNaN) : !(typeof v === 'number' && v !== v); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
