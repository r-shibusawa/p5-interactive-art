// ============================================
// 03 お手本に揺らぎを入れる ─ お手本を集めるとき、わざとハンドルを少しゆらして（ずらして）走る。
// 記録するのは「ゆらいだハンドル」ではなく「お手本が本当に切りたかったハンドル」= ずれから立て直す行動。
// すると方策は「立て直し方」を覚える。データの集め方だけで結果が変わる（DART と呼ばれる方法の考え方）。
// 3 つの集め方で学び、同時に走らせてくらべる：
//   きれい 4 周　　ゆらぎ入り 4 周（DART）　　きれい 16 周（数を 4 倍にしたら足りる？）
// ↑↓ ゆらぎの大きさ / R 種を変える / 1 2 3 表示する車
// ============================================

const LAPS = 4;                           // ★ お手本の周回数（3 つとも同じ）
const TRAIN_STEPS = 2500, STEPS_PER_FRAME = 10;   // ★ 学習の回数（それぞれ）と 1 フレームの回数
const KIND_NAMES = ['きれい 4 周', 'ゆらぎ入り 4 周', 'きれい 16 周（4 倍）'];
let kindCols = [];                        // 色（setup で決める：道具の色は下で定義されるので）
let trk, view, sets = [], stepsDone = 0, injSd = 0.5, seedNo = 1, show = [true, true, true];

function setup() {
  createCanvas(windowWidth, windowHeight); kindCols = [CHALK, PINK, SKY];
  selfTest();
  trk = makeTrack(400); rebuild();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
// ★ ゆらぎ inj で集める。車が実際に切るのは ue + ゆらぎ、記録する答えはお手本の ue（立て直す行動）
function collectNoisy(tk, laps, inj, X, Y, paths) {
  for (let l = 0; l < laps; l++) {
    let car = newCar(tk, rndInt(0, tk.n - 1), 0, 0), path = [];
    for (let t = 0; t < lapSteps(tk) && !car.crashed; t++) {
      let ue = expertU(tk, car), ux = clampv(ue + inj * randn(), -U_MAX, U_MAX);
      X.push(carGps(car)); Y.push([ue]); path.push([car.x, car.y]); carStep(tk, car, ux);
    }
    if (paths) paths.push(path);
  }
}
function rebuild() {
  sets = [];
  for (let k = 0; k < 3; k++) {
    seedRng(7430 + seedNo * 17);           // 3 つとも同じ種でスタート位置をそろえる
    let s = { X: [], Y: [], paths: [], ds: [] };
    collectNoisy(trk, k === 2 ? LAPS * 4 : LAPS, k === 1 ? injSd : 0, s.X, s.Y, s.paths);
    for (let x of s.X) s.ds.push(trkLocate(trk, x[0] * 4, x[1] * 3).d);
    s.net = makeNet([4, 32, 32, 1]); s.opt = makeAdam(s.net); s.car = newCar(trk, 0, 0, 0); s.path = []; s.ok = 0; s.crash = 0; s.timer = 0;
    sets.push(s);
  }
  stepsDone = 0;
}

function draw() {
  background(...BG);
  if (stepsDone < TRAIN_STEPS) { seedRng(7439 + stepsDone); for (let k = 0; k < STEPS_PER_FRAME; k++) { for (let s of sets) fitStep(s.net, s.opt, s.X, s.Y, 32, 0.003); stepsDone++; } }
  if (stepsDone >= TRAIN_STEPS) for (let s of sets) {   // 学習が終わったら 3 台をそれぞれ走らせる（コースアウトしたら少し待ってスタートへ）
    if (s.timer > 0) { if (--s.timer === 0) { s.car = newCar(trk, 0, 0, 0); s.path = []; } continue; }
    for (let k = 0; k < 2; k++) {
      carStep(trk, s.car, netOut(s.net, carGps(s.car))[0]); s.path.push([s.car.x, s.car.y]);
      if (s.car.crashed) { s.crash++; s.timer = 40; break; }
      if (s.car.prog >= trk.n) { s.ok++; s.car = newCar(trk, 0, 0, 0); s.path = []; break; }
    }
  }
  hudTitle('お手本に揺らぎを入れる：ずれから立て直す様子も記録する', '↑↓ ゆらぎの大きさ ' + fmtN(injSd, 1) + '　R 種を変える　1 2 3 表示する車　（学習 ' + Math.min(stepsDone, TRAIN_STEPS) + ' / ' + TRAIN_STEPS + '）');
  let tw = Math.min(width * 0.52, 700); view = trkFit(trk, 20, 96, tw, height - 140);
  drawTrack(trk, view);
  for (let p of sets[1].paths) drawPathW(view, p, PINK, 1, 90);
  for (let k = 0; k < 3; k++) if (show[k]) { drawPathW(view, sets[k].path, kindCols[k], 2.5); drawCar(view, sets[k].car, kindCols[k]); }
  note('うすい桃の線 = ゆらぎ入りで集めたお手本の走り（' + LAPS + ' 周）', 30, height - 18, INK, 14);
  if (stepsDone < TRAIN_STEPS) note('学習中… 3 つのネットを同じ回数ずつ', 40, 120, CHALK, 16);
  // ---- データにある横ずれ d のヒストグラム
  let px = 20 + tw + 40, pw = width - px - 30, hh = Math.min(92, (height - 330) / 3);
  note('集めたデータの「横ずれ d」の分布（データの広がり）', px, 120, INK, 14);
  for (let k = 0; k < 3; k++) {
    let y0 = 140 + k * (hh + 26), bins = new Array(25).fill(0), s = sets[k];
    for (let d of s.ds) bins[clampv(Math.floor(((d + 0.5) / 1) * 25), 0, 24)]++;
    let mx = Math.max(...bins, 1), bw = (pw - 10) / 25;
    noStroke(); fill(...PANEL); rect(px, y0, pw - 10, hh, 4);
    fill(...kindCols[k]); for (let b = 0; b < 25; b++) { let h = (bins[b] / mx) * (hh - 18); rect(px + b * bw + 1, y0 + hh - h, bw - 2, h); }
    note((k + 1) + '. ' + KIND_NAMES[k] + '　（' + s.X.length + ' 組）', px + 8, y0 + 16, INK, 13);
  }
  note('−0.5 m（右へ外れる）　　　　0　　　　（左へ外れる）+0.5 m', px, 140 + 3 * (hh + 26) - 6, DIMC, 12);
  // ---- 結果の表
  let ty = 140 + 3 * (hh + 26) + 30;
  note('ひとりで走らせた結果', px, ty, INK, 15);
  for (let k = 0; k < 3; k++) {
    let s = sets[k], y = ty + 28 + k * 26;
    noStroke(); fill(...kindCols[k]); rect(px, y - 11, 14, 14, 3);
    note(KIND_NAMES[k], px + 22, y, INK, 14); note('1 周 ' + s.ok + ' 回　コースアウト ' + s.crash + ' 回', px + 22 + Math.min(220, pw * 0.48), y, kindCols[k], 14);
  }
  drawSelfTest();
}

function keyPressed() {
  if (key === '1' || key === '2' || key === '3') { let k = +key - 1; show[k] = !show[k]; }
  if (key === 'r' || key === 'R') { seedNo++; rebuild(); }
  if (key === UP_ARROW) { injSd = Math.min(1, Math.round((injSd + 0.1) * 10) / 10); rebuild(); }
  if (key === DOWN_ARROW) { injSd = Math.max(0, Math.round((injSd - 0.1) * 10) / 10); rebuild(); }
  return false;
}

// やってみよう
// 1. ゆらぎを 0 → 0.2 → 0.5 → 0.8 と変えて、2 の車がコースアウトする回数をくらべよう
// 2. 3 は 1 の 4 倍のデータ。それでも 2 に勝てないのはなぜ？ ヒストグラムの広がりを見よう
// 3. ゆらぎを大きくしすぎると、お手本自身がコースアウトする。データの数（組）はどうなる？
// 4. collectNoisy で Y に「実際に切った ux」を記録すると？（ゆらぎは平均すると 0 なので…）
// 5. 人がお手本を見せるとき、わざと少しずらすのは安全？ 02 の DAgger とくらべて、よい点・困る点は？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let tk = makeTrack(400), A = { X: [], Y: [] }, B = { X: [], Y: [] }, C = { X: [], Y: [] }, D = { X: [], Y: [] };
  seedRng(7403); collectNoisy(tk, 1, 0, A.X, A.Y);
  seedRng(7403); collectDemos(tk, 1, 0, carGps, B.X, B.Y);
  check('ゆらぎ 0 なら、ゆらぎ入りの集め方 = ふつうのお手本と同じデータ（' + A.X.length + ' 組すべて一致）', A.X.length === B.X.length && A.X.every((x, n) => x.every((v, i) => v === B.X[n][i]) && A.Y[n][0] === B.Y[n][0]));
  seedRng(7404); collectNoisy(tk, 1, 0.5, C.X, C.Y);
  let okLab = true;
  for (let n = 0; n < C.X.length; n += 7) { let c = { x: C.X[n][0] * 4, y: C.X[n][1] * 3, th: Math.atan2(C.X[n][3], C.X[n][2]) }, L = trkLocate(tk, c.x, c.y); c.i = L.i; c.d = L.d; if (!near(expertU(tk, c), C.Y[n][0], 1e-9)) okLab = false; }
  check('ゆらぎ入りでも、記録する答え = その状態でのお手本の行動（ゆらいだハンドルではない）', okLab);
  let sdOf = (X) => Math.sqrt(meanOf(X.map((x) => trkLocate(tk, x[0] * 4, x[1] * 3).d ** 2)));
  check('ゆらぎ入りのデータは横ずれが広がる（d の標準偏差 ' + fmtN(sdOf(A.X), 3) + ' → ' + fmtN(sdOf(C.X), 3) + '）', sdOf(C.X) > 2 * sdOf(A.X));
  seedRng(7405); collectNoisy(tk, 4, 0, D.X, D.Y);
  check('きれいなお手本は 4 周に増やしても広がらない（標準偏差 ' + fmtN(sdOf(D.X), 3) + '、数は ' + D.X.length + ' = 4 × ' + A.X.length + '）', D.X.length === 4 * A.X.length && sdOf(D.X) < 2 * sdOf(A.X));
  let nt = makeNet([4, 8, 8, 1]), idx = [1, 50, 99, 150], r = mseLossGrad(nt, C.X, C.Y, idx);
  let err = gradCheck(nt, () => mseLossGrad(nt, C.X, C.Y, idx).loss, r.grads, 6);
  check('ネットの勾配 = 差分の勾配（相対誤差 ' + err.toExponential(1) + '）', err < 1e-4);
  let op = makeAdam(nt), l0 = datasetLoss(nt, C.X, C.Y); for (let k = 0; k < 200; k++) fitStep(nt, op, C.X, C.Y, 32, 0.003);
  check('ゆらぎ入りのデータでも損失は下がる（' + l0.toExponential(1) + ' → ' + datasetLoss(nt, C.X, C.Y).toExponential(1) + '）', datasetLoss(nt, C.X, C.Y) < l0);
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function noNaN(v) { return Array.isArray(v) || ArrayBuffer.isView(v) ? Array.from(v).every(noNaN) : !(typeof v === 'number' && v !== v); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? LEAF : [255, 90, 90])); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
