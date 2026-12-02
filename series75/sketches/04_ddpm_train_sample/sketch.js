// ============================================
// 04 拡散モデル（おもちゃ版）─ 2D の点の分布（三日月・8 つの山・うずまき）を、小さな MLP で学んでノイズから作り出す。
// 学習：データ x_0 に段 t のノイズ eps を閉じた式で足し、ネットに「足されたノイズ eps」を当てさせる（二乗誤差）。
// 生成：正規分布の点から始め、eps_hat を引いて少しノイズを足す、を 40 段くり返す（逆向きの拡散 = DDPM）。
// ネットは 2 + 9（時刻の特徴）→ 64 → 64 → 2。DDPM の考え方をうんと小さくしたおもちゃ版。
// 1 2 3 データの形 / スペース 生成をやり直す / T 軌跡の表示 / R 学習をやり直す
// ============================================

const NT = 40, HID = 64, BS = 64, STEPS_PER_FRAME = 5, TRAIN_MAX = 6000;   // ★ 段の数、隠れ層、ミニバッチ、1 コマの学習回数、学習の回数
const NGEN = 500, NTRACK = 8;          // ★ 作る点の数、軌跡を描く点の数
let shapeKind = 1, dataPts = null, refPts = null, sch = null, dnet, dopt, steps = 0, lossAcc = 0, lossHist = [], swdHist = [];
let gen = null, genT = NT, hold = 0, tracks = [], showTracks = false, lastSwd = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  sch = makeSched(NT, 1e-3, 0.25); rebuild();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function rebuild() {
  seedRng(7504 + shapeKind); dataPts = makeShape(shapeKind, 2000); refPts = makeShape(shapeKind, NGEN);
  dnet = makeNet([2 + TEMB_N, HID, HID, 2]); dopt = makeAdam(dnet); steps = 0; lossAcc = 0; lossHist = []; swdHist = [];
  trainSome(250); startGen();
}
function lrAt(s) { return 0.008 * (0.1 + 0.9 * 0.5 * (1 + Math.cos(Math.PI * Math.min(1, s / TRAIN_MAX)))); }   // ★ 学習率（だんだん小さく）
function trainSome(k) {
  for (let i = 0; i < k && steps < TRAIN_MAX; i++) {
    lossAcc += diffTrainStep(dnet, dopt, sch, dataPts, 2, BS, lrAt(steps)); steps++;
    if (steps % 50 === 0) { lossHist.push(lossAcc / 50); lossAcc = 0; }
  }
}
function startGen() {                    // 正規分布の点から始める
  gen = new Float64Array(2 * NGEN); for (let j = 0; j < gen.length; j++) gen[j] = randn();
  genT = NT; hold = 0; tracks = []; for (let k = 0; k < NTRACK; k++) tracks.push([[gen[2 * k], gen[2 * k + 1]]]);
}
function reverseOne() {                  // ★ 逆向きの 1 段：ネットで eps_hat を当てて、x_{t−1} へ
  let eh = Float64Array.from(predEps(dnet, gen, NGEN, 2, genT, NT));
  ddpmStep(sch, genT, gen, eh); genT--;
  for (let k = 0; k < NTRACK; k++) tracks[k].push([gen[2 * k], gen[2 * k + 1]]);
  if (genT === 0) { lastSwd = swd(gen, refPts); swdHist.push(lastSwd); }
}

function draw() {
  paper();
  trainSome(STEPS_PER_FRAME);
  if (genT > 0) reverseOne(); else if (++hold > 70) startGen();
  hudTitle('拡散モデル（おもちゃ版）：ノイズを当てる学習と、40 段の逆向きの拡散', '1 2 3 データの形（' + SHAPE_NAMES[shapeKind] + '）　スペース 生成をやり直す　T 軌跡 ' + (showTracks ? 'あり' : 'なし') + '　R 学習をやり直す');
  let S = Math.min(height - 170, (width - 120) * 0.45), small = Math.min(S * 0.5, width - S - 140);
  // ---- 左：データ
  let vd = { ox: 40 + small / 2, oy: 120 + small / 2, s: small / 5 };
  panelBox(40, 120, small, small); dots(dataPts, VERM, 90, 2.5, vd, 2.45); note('データ x_0（2000 点）', 40, 112, VERM, 14);
  // ---- 中：いま作っている点
  let cx = 40 + small + 30, vg = { ox: cx + S / 2, oy: 120 + S / 2, s: S / 5.4 };
  panelBox(cx, 120, S, S); dots(gen, INDIGO, 140, 3.5, vg, 2.65);
  if (showTracks) for (let tr of tracks) { stroke(OCHRE[0], OCHRE[1], OCHRE[2], 130); strokeWeight(1.2); polyline(tr.map((p) => [vg.ox + clampv(p[0], -2.7, 2.7) * vg.s, vg.oy - clampv(p[1], -2.7, 2.7) * vg.s])); }
  note(genT > 0 ? '生成中：段 t = ' + genT + ' → 0' : '完成（t = 0）　データとのずれ（スライス・ワッサースタイン）= ' + fmtN(lastSwd, 3), cx, 112, INDIGO, 14);
  // ---- 左下：説明
  let ty = 120 + small + 40;
  if (ty + 150 < height) {
    panelBox(40, ty, small, 168);
    note('学習の 1 回', 52, ty + 24, INK, 14);
    note('x_t = √alpha_bar·x_0 + √(1−alpha_bar)·eps', 52, ty + 48, DIMC, 12);
    note('損失 = ½|eps_hat(x_t, t) − eps|²', 52, ty + 68, DIMC, 12);
    note('生成の 1 段', 52, ty + 100, INK, 14);
    note('x ← (x − β/√(1−alpha_bar)·eps_hat)/√(1−β)', 52, ty + 124, DIMC, 12);
    note('　　+ 少しのノイズ（最後の段は 0）', 52, ty + 144, DIMC, 12);
  }
  // ---- 右：学習の様子
  let rx = cx + S + 40, rw = width - rx - 40, gh = Math.max(70, Math.min(170, (height - 330) / 2));
  let g1 = { x: rx, y: 140, w: rw, h: gh, x0: 0, x1: TRAIN_MAX / 50, y0: 0.2, y1: 0.6 };
  plotAxes(g1, '学習（× 50 回）', 'ノイズを当てる損失', [0, 60, 120], [0.2, 0.4, 0.6]); drawCurve(g1, lossHist, INDIGO, 2);
  let g2 = { x: rx, y: g1.y + gh + 80, w: rw, h: gh, x0: 0, x1: Math.max(10, swdHist.length), y0: 0, y1: 0.5 };
  plotAxes(g2, '生成した回', 'データとのずれ（小さいほど良い）', [0, g2.x1], [0, 0.25, 0.5]); drawCurve(g2, swdHist, OCHRE, 2);
  note('学習 ' + steps + ' / ' + TRAIN_MAX + ' 回' + (steps >= TRAIN_MAX ? '（終わり）' : '（学習中）'), rx, g2.y + g2.h + 56, INK, 14);
  note('同じデータからもう一度引いた点どうしでも 0.05 ぐらいずれる', rx, g2.y + g2.h + 80, DIMC, 12);
  drawSelfTest();
}
function keyPressed() {
  if (key === '1' || key === '2' || key === '3') { shapeKind = +key - 1; rebuild(); }
  if (key === ' ') startGen();
  if (key === 't' || key === 'T') showTracks = !showTracks;
  if (key === 'r' || key === 'R') rebuild();
  return false;
}

// やってみよう
// 1. 学習の最初（ずれが大きい）と 6000 回後で、できる形をくらべよう。うずまき（3）はむずかしい？
// 2. T で軌跡を出して、点がどの段で大きく動くか見よう。最初？ 最後？
// 3. NT を 10 にするとどうなる？（makeSched の 0.25 も大きくしないと、最後がノイズにならない）
// 4. HID を 16 にすると？ ネットが小さすぎると形のどこがくずれる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let s1 = makeSched(NT, 1e-3, 0.25);
  seedRng(7514); let n0 = makeNet([2 + TEMB_N, 6, 5, 2]), xs = new Float64Array(16), ts = [], Y = new Float64Array(16);
  for (let j = 0; j < 16; j++) { xs[j] = randn(); Y[j] = randn(); } for (let k = 0; k < 8; k++) ts.push(rnd());
  let X = buildIn(xs, 8, 2, ts, null, 0), gr = zeroGrads(n0); mseStep(n0, X, Y, 8, gr);
  check('時刻の特徴つきの入力で、逆伝播の勾配 = 中心差分（相対誤差 < 1e-4）', gradCheck(n0, () => mseLoss(n0, X, Y, 8), gr, 6) < 1e-4);
  let okE = true, row = new Float64Array(TEMB_N); for (let t of [0, 0.13, 0.5, 0.97]) { tEmbInto(row, 0, t); for (let k = 0; k < TEMB_F.length; k++) if (!near(row[1 + 2 * k] ** 2 + row[2 + 2 * k] ** 2, 1, 1e-12)) okE = false; }
  check('時刻の特徴：どの周波数でも sin² + cos² = 1', okE);
  let x0 = [0.7, -1.2], ep = [0.4, 0.9], t = 17, a = s1.abar[t], xt = x0.map((v, i) => Math.sqrt(a) * v + Math.sqrt(1 - a) * ep[i]);
  let x0h = xt.map((v, i) => (v - Math.sqrt(1 - a) * ep[i]) / Math.sqrt(a));
  check('本当の eps を当てれば、x_t から x_0 がぴったりもどる（1e-12）', near(x0h[0], x0[0], 1e-12) && near(x0h[1], x0[1], 1e-12));
  let x1 = Float64Array.from(x0.map((v, i) => Math.sqrt(s1.abar[1]) * v + Math.sqrt(1 - s1.abar[1]) * ep[i])); ddpmStep(s1, 1, x1, Float64Array.from(ep));
  check('最後の段（t = 1）は本当の eps なら x_0 そのもの（ノイズ 0）', near(x1[0], x0[0], 1e-12) && near(x1[1], x0[1], 1e-12));
  let bt = s1.beta[t], ap = s1.abar[t - 1], muT = xt.map((v, i) => ((Math.sqrt(ap) * bt) / (1 - a)) * x0[i] + ((Math.sqrt(1 - bt) * (1 - ap)) / (1 - a)) * v);
  let mE = xt.map((v, i) => (v - (bt / Math.sqrt(1 - a)) * ep[i]) / Math.sqrt(1 - bt));
  check('eps で書いた逆向きの平均 = 事後分布 q(x_{t−1} | x_t, x_0) の平均の式（1e-12）', near(mE[0], muT[0], 1e-12) && near(mE[1], muT[1], 1e-12));
  seedRng(7515); let d = makeShape(0, 400), n1 = makeNet([2 + TEMB_N, 32, 32, 2]), o1 = makeAdam(n1);
  let ex = new Float64Array(2 * 200), ee = new Float64Array(2 * 200), et = [];   // 決まった評価用の組（x_0, t, eps）
  for (let k = 0; k < 200; k++) { let tt = 1 + Math.floor(rnd() * NT), aa = s1.abar[tt]; et.push(tt / NT); for (let q = 0; q < 2; q++) { let e = randn(); ee[2 * k + q] = e; ex[2 * k + q] = Math.sqrt(aa) * d[2 * k + q] + Math.sqrt(1 - aa) * e; } }
  let EX = buildIn(ex, 200, 2, et, null, 0), l0 = mseLoss(n1, EX, ee, 200);
  for (let s = 0; s < 300; s++) diffTrainStep(n1, o1, s1, d, 2, 32, 0.004);
  check('300 回学習すると、決まった評価用の組でノイズを当てる損失が下がる', mseLoss(n1, EX, ee, 200) < l0);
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
