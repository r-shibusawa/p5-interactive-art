// ============================================
// 11 画素ではなく意味を予測する ─ 次の画像そのものではなく、「目標側のエンコーダが作る次の z」を予測する（JEPA の考え方を小さくしたおもちゃ版）
// 損失 = ½ |予測器(エンコーダ(いまの画像)) − 目標エンコーダ(次の画像)|²。画像に戻すデコーダはない
// 金：目標エンコーダは学ばず、エンコーダをゆっくり追いかける（EMA：目標 ← τ・目標 + (1 − τ)・エンコーダ）
// さんご色：目標側も同じエンコーダで、両側に勾配を流す（EMA も勾配止めもなし）→ どの画像も同じ z にすれば損失 0 → 全部が 1 点に潰れる（崩壊）
// スペース 2 つとも最初から / ↑↓ τ（追いかけるゆっくりさ）/ R やり直し
// ============================================

const ZD11 = 4, HID11 = 32, BATCH11 = 8, LR11 = 3e-3, TAU_LIST = [0.9, 0.99, 0.999];   // ★ 潜在の数・隠れ層・ミニバッチ・学習率・τ の候補
let tauIdx = 1, pairs11 = [], probe = [], runs11 = [], runNo = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  seedRng(1111); makePairs(30, 16);
  restart();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function makePairs(nClip, len) {        // (いまの画像, 次の画像, いまのボールの位置) の組
  pairs11 = [];
  for (let k = 0; k < nClip; k++) { let b = ballNew(), prev = ballPixels(b), pos = [b.x, b.y]; for (let t = 1; t < len; t++) { ballStep(b); let cur = ballPixels(b); pairs11.push([prev, cur, pos]); prev = cur; pos = [b.x, b.y]; } }
  probe = []; for (let k = 0; k < 120; k++) probe.push(pairs11[(k * 37) % pairs11.length]);
}
function copyNet(n) { return { t: 0, layers: n.layers.map((L) => ({ nin: L.nin, nout: L.nout, W: Float64Array.from(L.W), b: Float64Array.from(L.b), gW: new Float64Array(L.W.length), gb: new Float64Array(L.nout), mW: new Float64Array(L.W.length), vW: new Float64Array(L.W.length), mb: new Float64Array(L.nout), vb: new Float64Array(L.nout) })) }; }
function emaUpdate(tg, on, tau) { for (let li = 0; li < tg.layers.length; li++) { let A = tg.layers[li], B = on.layers[li]; for (let i = 0; i < A.W.length; i++) A.W[i] = tau * A.W[i] + (1 - tau) * B.W[i]; for (let i = 0; i < A.b.length; i++) A.b[i] = tau * A.b[i] + (1 - tau) * B.b[i]; } }
function makeRun(useEma) { let enc = mlpNew([NPIX, HID11, ZD11]); return { useEma, enc, pred: mlpNew([ZD11, 16, ZD11]), tgt: useEma ? copyNet(enc) : null, v0: 0, varHist: [], lossHist: [], steps: 0 }; }
function jLoss(J, ps) { let s = 0; for (let [x0, x1] of ps) { let p = mlpOut(J.pred, mlpOut(J.enc, x0)), z1 = mlpOut(J.useEma ? J.tgt : J.enc, x1); for (let i = 0; i < ZD11; i++) s += 0.5 * (p[i] - z1[i]) ** 2; } return s / ps.length; }
function jGrad(J, ps) {                 // ★ 勾配：予測側（予測器 → エンコーダ）。EMA なしなら目標側（エンコーダ）にも −の向きで流す
  mlpZero(J.enc); mlpZero(J.pred);
  for (let [x0, x1] of ps) {
    let a0 = mlpForward(J.enc, x0), ap = mlpForward(J.pred, a0[a0.length - 1]), p = ap[ap.length - 1], a1 = mlpForward(J.useEma ? J.tgt : J.enc, x1), z1 = a1[a1.length - 1];
    let dy = new Float64Array(ZD11); for (let i = 0; i < ZD11; i++) dy[i] = (p[i] - z1[i]) / ps.length;
    mlpBackward(J.enc, a0, mlpBackward(J.pred, ap, dy));
    if (!J.useEma) mlpBackward(J.enc, a1, dy.map((v) => -v));   // 目標側にも勾配（止めない）
  }
}
function jStep(J, tau) { let ps = randBatch(pairs11.length, BATCH11).map((k) => pairs11[k]); jGrad(J, ps); adamStep(J.enc, LR11, 1); adamStep(J.pred, LR11, 1); if (J.useEma) emaUpdate(J.tgt, J.enc, tau); J.steps++; }
function latVar(J) { let zs = probe.map((p) => mlpOut(J.enc, p[0])), v = 0; for (let i = 0; i < ZD11; i++) { let m = meanOf(zs.map((z) => z[i])); v += meanOf(zs.map((z) => (z[i] - m) ** 2)); } return v / ZD11; }
function probeR2(J) {                   // z からボールの位置を直線で読み出せるか（最小二乗、決定係数 R²）
  let X = probe.map((p) => [...mlpOut(J.enc, p[0]), 1]), Y = probe.map((p) => [p[2][0], p[2][1]]), W = lstsq(X, Y, 1e-6); if (!W) return 0;
  let r = 0; for (let o = 0; o < 2; o++) { let m = meanOf(Y.map((y) => y[o])), ss = 0, se = 0; for (let k = 0; k < Y.length; k++) { let yh = linApply(W, X[k])[o]; se += (Y[k][o] - yh) ** 2; ss += (Y[k][o] - m) ** 2; } r += 1 - se / ss; }
  return r / 2;
}
function restart() { seedRng(76 + runNo++); runs11 = [makeRun(true), makeRun(false)]; for (let J of runs11) J.v0 = latVar(J); }

function draw() {
  tankBg();
  hudTitle('画素ではなく意味を予測する：目標エンコーダの z を予測する（JEPA のおもちゃ版）と崩壊', 'スペース 2 つとも最初から　↑↓ τ（目標がエンコーダを追いかけるゆっくりさ）　R やり直し');
  let tau = TAU_LIST[tauIdx];
  for (let J of runs11) { if (J.steps < 20000) for (let k = 0; k < 3; k++) jStep(J, tau); }
  if (frameCount % 10 === 0) for (let J of runs11) { J.varHist.push(latVar(J) / J.v0); J.lossHist.push(jLoss(J, probe.slice(0, 40))); if (J.varHist.length > 300) { J.varHist.shift(); J.lossHist.shift(); } }
  let cols = [GOLD, CORAL], names = ['EMA の目標（τ = ' + tau + '）', 'EMA なし（両側に勾配）'];
  // ---- 上：z の散らばり（z1, z2）。色 = ボールの横の位置
  let zE = probe.map((p) => mlpOut(runs11[0].enc, p[0])), sc = Math.max(1e-6, ...zE.map((z) => Math.max(Math.abs(z[0]), Math.abs(z[1])))) * 1.1;   // 2 つとも金と同じ目盛り
  for (let r = 0; r < 2; r++) {
    let J = runs11[r], bx = 40 + r * 330, by = 120, sz = 280, zs = r === 0 ? zE : probe.map((p) => mlpOut(J.enc, p[0]));
    noStroke(); fill(...PANEL); rect(bx, by, sz, sz, 6); stroke(...LINEC); line(bx + sz / 2, by, bx + sz / 2, by + sz); line(bx, by + sz / 2, bx + sz, by + sz / 2);
    for (let k = 0; k < zs.length; k++) { let t = probe[k][2][0] / PIX; noStroke(); fill(60 + 195 * t, 140, 255 - 180 * t, 200); circle(bx + sz / 2 + (zs[k][0] / sc) * sz / 2, by + sz / 2 - (zs[k][1] / sc) * sz / 2, 7); }
    note(names[r], bx, by - 10, cols[r], 15);
    note(r === 0 ? '目盛り ±' + sc.toExponential(1) + '（点 = 画像 1 枚の z1, z2）' : '左と同じ目盛り', bx, by + sz + 22, DIMC, 12);
    note('z からボールの位置を読み出せる度合い R² = ' + fmtN(probeR2(J), 2), bx, by + sz + 44, INK, 13);
  }
  note('点の色 = ボールの横の位置（青 = 左、ピンク = 右）', 40, 506, DIMC, 13);
  // ---- 右：ばらつきと損失のグラフ
  let rx = 720, gw = Math.max(220, width - rx - 40);
  let g1 = { x: rx, y: 130, w: gw, h: 170, x0: 0, x1: 299, y0: -8, y1: 3 };
  plotAxes(g1, '時間 →', 'z のばらつき（はじめ = 1、log10）', [], [-8, -4, 0, 3]);
  for (let r = 0; r < 2; r++) drawCurve(g1, runs11[r].varHist.map(log10Safe), cols[r], 3);
  stroke(...DIMC, 120); strokeWeight(1); line(g1.x, gY(g1, -1), g1.x + g1.w, gY(g1, -1)); note('0.1（ここより下 = 潰れた）', g1.x + g1.w - 170, gY(g1, -1) - 6, DIMC, 11);
  let g2 = { x: rx, y: 360, w: gw, h: 150, x0: 0, x1: 299, y0: -10, y1: 1 };
  plotAxes(g2, '時間 →', '予測の損失（log10）', [], [-10, -5, 0]);
  for (let r = 0; r < 2; r++) drawCurve(g2, runs11[r].lossHist.map(log10Safe), cols[r], 2);
  legend(rx, 560, [[GOLD, names[0]], [CORAL, names[1]]]);
  panelBox(40, 540, 640, 150);
  note('さんご色は損失がどんどん 0 に近づくのに、z はみんな同じ（崩壊）。何も覚えていない', 56, 568, CORAL, 14);
  note('金は目標がゆっくりしか動かないので、「全部同じにする」近道がとれない', 56, 594, GOLD, 14);
  note('学んだ回数 ' + runs11[0].steps + '　τ = ' + tau + '（↑↓ で変えると最初から）', 56, 624, INK, 13);
  note('画素を予測しない → 細かい見た目より「ボールがどこにあるか」のような意味に集中できる', 56, 650, DIMC, 13);
  note('ただし崩壊を防ぐ工夫（ここでは EMA と予測器）がいる', 56, 672, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === ' ' || key === 'r' || key === 'R') { if (key !== ' ') tauIdx = 1; restart(); }
  if (key === UP_ARROW || key === DOWN_ARROW) { tauIdx = clampv(tauIdx + (key === UP_ARROW ? 1 : -1), 0, TAU_LIST.length - 1); restart(); }
  return false;
}

// やってみよう
// 1. さんご色の損失が小さくなるとき、z のばらつきはどうなっている？ 損失が小さい = 良いモデル？
// 2. τ を 0.9（速く追いかける）と 0.999（とてもゆっくり）にして、金の R² をくらべよう
// 3. 予測器をなくして（予測 = z そのもの）、EMA だけにするとどうなる？
// 4. 09 の自己符号化器（画素を戻す）と、ここ（意味を予測する）のちがいは？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(111); makePairs(3, 4); let ps = pairs11.slice(0, 4);
  let jA = { useEma: true, enc: mlpNew([NPIX, 3, ZD11]), pred: mlpNew([ZD11, 3, ZD11]) }; jA.tgt = copyNet(jA.enc); emaUpdate(jA.tgt, mlpNew([NPIX, 3, ZD11]), 0.5);
  jGrad(jA, ps);
  check('EMA の目標：予測器 → エンコーダの勾配 = 中心差分（相対 1e-4）', gradAgree([...netParams(jA.enc), ...netParams(jA.pred)], () => jLoss(jA, ps)) < 1e-4);
  let jB = { useEma: false, enc: mlpNew([NPIX, 3, ZD11]), pred: mlpNew([ZD11, 3, ZD11]) }; jGrad(jB, ps);
  check('EMA なし：両側に流した勾配 = 中心差分（相対 1e-4）', gradAgree([...netParams(jB.enc), ...netParams(jB.pred)], () => jLoss(jB, ps)) < 1e-4);
  let t1 = copyNet(jA.enc); t1.layers[0].W[5] = 2; let keep = jA.enc.layers[0].W[5]; jA.enc.layers[0].W[5] = 4; emaUpdate(t1, jA.enc, 0.75); jA.enc.layers[0].W[5] = keep;
  check('EMA の更新 = 0.75 × 2 + 0.25 × 4 = 2.5', near(t1.layers[0].W[5], 2.5, 1e-12));
  seedRng(112); makePairs(30, 16);
  seedRng(113); let runE = makeRun(true), runN = makeRun(false); runE.v0 = latVar(runE); runN.v0 = latVar(runN);
  for (let k = 0; k < 300; k++) { jStep(runE, 0.99); jStep(runN, 0.99); }
  let rE = latVar(runE) / runE.v0, rN = latVar(runN) / runN.v0;
  check('300 回後：EMA の目標の z のばらつき > はじめの 0.5 倍（' + rE.toExponential(1) + '）', rE > 0.5);
  check('300 回後：EMA なしの z のばらつき < はじめの 0.1 倍 = 崩壊（' + rN.toExponential(1) + '）', rN < 0.1);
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
// ---- 小さなニューラルネット（tanh の隠れ層、出力は線形）。勾配は手で書いた逆伝播
function mlpNew(sizes, wscale) {
  let layers = [];
  for (let k = 0; k + 1 < sizes.length; k++) {
    let nin = sizes[k], nout = sizes[k + 1], W = new Float64Array(nout * nin), sc = (wscale || 1) / Math.sqrt(nin);
    for (let i = 0; i < W.length; i++) W[i] = randn() * sc;
    layers.push({ nin, nout, W, b: new Float64Array(nout), gW: new Float64Array(nout * nin), gb: new Float64Array(nout),
      mW: new Float64Array(nout * nin), vW: new Float64Array(nout * nin), mb: new Float64Array(nout), vb: new Float64Array(nout) });
  }
  return { layers, t: 0 };
}
function mlpForward(net, x) {           // 戻り値 acts：acts[0] = 入力、acts[k] = k 層目の出力（最後が答え）
  let acts = [x], h = x, nl = net.layers.length;
  for (let li = 0; li < nl; li++) {
    let L = net.layers[li], o = new Float64Array(L.nout);
    for (let j = 0; j < L.nin; j++) { let hj = h[j]; if (hj === 0) continue; for (let i = 0, r = j; i < L.nout; i++, r += L.nin) o[i] += L.W[r] * hj; }   // 0 の入力は飛ばす（画像は 0 が多い）
    for (let i = 0; i < L.nout; i++) { o[i] += L.b[i]; if (li < nl - 1) o[i] = Math.tanh(o[i]); }
    acts.push(o); h = o;
  }
  return acts;
}
function mlpOut(net, x) { let a = mlpForward(net, x); return a[a.length - 1]; }
function mlpBackward(net, acts, dy, noParam) {   // dy = ∂損失/∂出力。勾配 gW, gb に足し込み、∂損失/∂入力 を返す（noParam なら足し込まない）
  let g = Float64Array.from(dy);
  for (let li = net.layers.length - 1; li >= 0; li--) {
    let L = net.layers[li], inp = acts[li], gin = new Float64Array(L.nin);
    for (let i = 0; i < L.nout; i++) {
      let gi = g[i], r = i * L.nin; if (gi === 0) continue;
      if (!noParam) { L.gb[i] += gi; for (let j = 0; j < L.nin; j++) if (inp[j] !== 0) L.gW[r + j] += gi * inp[j]; }
      for (let j = 0; j < L.nin; j++) gin[j] += L.W[r + j] * gi;
    }
    if (li > 0) for (let j = 0; j < L.nin; j++) gin[j] *= 1 - inp[j] * inp[j];   // tanh の微分 = 1 − tanh²
    g = gin;
  }
  return g;
}
function mlpZero(net) { for (let L of net.layers) { L.gW.fill(0); L.gb.fill(0); } }
function adamStep(net, lr, nb) {        // Adam（勾配は nb 個の平均にする）
  net.t++; let b1 = 0.9, b2 = 0.999, c1 = 1 - Math.pow(b1, net.t), c2 = 1 - Math.pow(b2, net.t);
  for (let L of net.layers) for (let [P, G, M, V] of [[L.W, L.gW, L.mW, L.vW], [L.b, L.gb, L.mb, L.vb]])
    for (let i = 0; i < P.length; i++) { let gi = clampv(G[i] / nb, -50, 50); M[i] = b1 * M[i] + (1 - b1) * gi; V[i] = b2 * V[i] + (1 - b2) * gi * gi; P[i] -= (lr * M[i] / c1) / (Math.sqrt(V[i] / c2) + 1e-8); }
}
function mlpLoss(net, xs, ys) {         // 平均二乗誤差 ½ mean Σ (y − ŷ)²
  let s = 0; for (let k = 0; k < xs.length; k++) { let o = mlpOut(net, xs[k]); for (let i = 0; i < o.length; i++) s += 0.5 * (o[i] - ys[k][i]) ** 2; }
  return xs.length ? s / xs.length : 0;
}
function mlpTrain(net, xs, ys, idx, lr) { // ミニバッチ idx で 1 回学習
  mlpZero(net);
  for (let k of idx) { let a = mlpForward(net, xs[k]), o = a[a.length - 1], dy = new Float64Array(o.length); for (let i = 0; i < o.length; i++) dy[i] = o[i] - ys[k][i]; mlpBackward(net, a, dy); }
  adamStep(net, lr, Math.max(1, idx.length));
}
function mlpGradCheck(net, xs, ys) {    // 逆伝播の勾配 = 中心差分（相対誤差の最大）
  mlpZero(net); for (let k = 0; k < xs.length; k++) { let a = mlpForward(net, xs[k]), o = a[a.length - 1], dy = new Float64Array(o.length); for (let i = 0; i < o.length; i++) dy[i] = (o[i] - ys[k][i]) / xs.length; mlpBackward(net, a, dy); }
  let worst = 0;
  for (let L of net.layers) for (let [P, G] of [[L.W, L.gW], [L.b, L.gb]]) for (let i = 0; i < P.length; i += Math.max(1, Math.floor(P.length / 7))) {
    let fd = fdParam(P, i, () => mlpLoss(net, xs, ys));
    worst = Math.max(worst, Math.abs(fd - G[i]) / Math.max(1e-6, Math.abs(fd) + Math.abs(G[i])));
  }
  mlpZero(net); return worst;
}
function netParams(net) { let out = []; for (let L of net.layers) out.push([L.W, L.gW], [L.b, L.gb]); return out; }   // [値, 勾配] の組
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
// ---- 16 × 16 の「ボールが跳ねる」動画。ボール = やわらかい丸（ガウスのふくらみ）、壁ではね返る
const PIX = 16, NPIX = PIX * PIX, BALL_R = 2.2;     // ★ 画像の大きさとボールの半径（画素）
function ballNew() { return { x: 2 + rnd() * (PIX - 4), y: 2 + rnd() * (PIX - 4), vx: (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.7), vy: (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.7) }; }
function ballStep(b) {                  // 1 コマ進める（壁で鏡のようにはね返る）
  b.x += b.vx; b.y += b.vy;
  if (b.x < 1.5) { b.x = 3 - b.x; b.vx = Math.abs(b.vx); } if (b.x > PIX - 1.5) { b.x = 2 * (PIX - 1.5) - b.x; b.vx = -Math.abs(b.vx); }
  if (b.y < 1.5) { b.y = 3 - b.y; b.vy = Math.abs(b.vy); } if (b.y > PIX - 1.5) { b.y = 2 * (PIX - 1.5) - b.y; b.vy = -Math.abs(b.vy); }
}
function renderBall(px, x, y, amp) {    // px（長さ 256）にボールを足す。明るさ = exp(−d²/(2R²))
  for (let r = Math.max(0, Math.floor(y - 4)); r <= Math.min(PIX - 1, Math.ceil(y + 4)); r++)
    for (let c = Math.max(0, Math.floor(x - 4)); c <= Math.min(PIX - 1, Math.ceil(x + 4)); c++) {
      let d2 = (c + 0.5 - x) ** 2 + (r + 0.5 - y) ** 2; if (d2 < 16) px[r * PIX + c] += (amp || 1) * Math.exp(-d2 / (2 * BALL_R * BALL_R));
    }
  return px;
}
function ballPixels(b) { return renderBall(new Float64Array(NPIX), b.x, b.y, 1); }
function ballClips(nClip, len) {        // 動画の切れはし nClip 本 × len コマ（種は呼ぶ前に決める）
  let clips = [];
  for (let k = 0; k < nClip; k++) { let b = ballNew(), c = []; for (let t = 0; t < len; t++) { c.push(ballPixels(b)); ballStep(b); } clips.push(c); }
  return clips;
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
