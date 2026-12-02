// ============================================
// 03 予測を重ねるとずれる ─ 1 歩先の予測はよく当たっても、予測した状態を次の入力にしてくり返す（ロールアウト）と、小さな誤差が積み重なって増える
// 同じ振り子のデータ（測定に少しノイズ）で 2 つの MLP を学ぶ。金 = 1 歩先だけを合わせる。さんご色 = K 歩続けて予測した誤差を合わせる（誤差を K 歩さかのぼって逆伝播）
// 右のグラフ = 何歩先まで予測したかと誤差（20 本の確かめ用の動きの平均）
// ↑↓ K（何歩続けて学ぶか）/ ← → 確かめ用の動きをえらぶ / スペース 2 つとも学び直す / R 最初から
// ============================================

const DT3 = 0.05, G3 = 9.8, FR3 = 0.25, OBS_NOISE = 0.01;   // ★ 刻み・g/L・摩擦・測定ノイズ
const K_LIST = [2, 4, 8, 16], HMAX = 60, N_TRAJ = 40, TRAJ_LEN = 60;   // ★ K の候補・予測する歩数・学習データ（40 本 × 60 歩）
let kIdx = 2, trainTraj = [], testTraj = [], netA = null, netB = null, updates = 0, errA = [], errB = [], pick = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  seedRng(303); trainTraj = makeTrajs(N_TRAJ, OBS_NOISE); testTraj = makeTrajs(20, 0);
  restart();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function trueStep(s) { let om = s[1] + DT3 * (-G3 * Math.sin(s[0]) - FR3 * s[1]); return [s[0] + DT3 * om, om]; }
function makeTrajs(n, noise) {          // 振り子をいろいろな所から放した記録（測った値にノイズ）
  let out = [];
  for (let k = 0; k < n; k++) { let s = [rndRange(-2.2, 2.2), rndRange(-2, 2)], tr = []; for (let t = 0; t <= TRAJ_LEN; t++) { tr.push([s[0] + noise * randn(), s[1] + noise * randn()]); s = trueStep(s); } out.push(tr); }
  return out;
}
// ---- モデル：s(t+1) = s(t) + f(s(t)) / 10。f は MLP（入力は θ/2、ω/4 に縮める）
function mIn(s) { return Float64Array.from([s[0] / 2, s[1] / 4]); }
function mStep(net, s) { let a = mlpForward(net, mIn(s)), d = a[a.length - 1]; return { s: [clampv(s[0] + d[0] / 10, -20, 20), clampv(s[1] + d[1] / 10, -40, 40)], acts: a }; }
function rollOut(net, s0, n) { let s = s0, out = [s0]; for (let t = 0; t < n; t++) { s = mStep(net, s).s; out.push(s); } return out; }
function multiLoss(net, segs) {         // K 歩続けて予測したときの誤差 ½ Σ |s_k − y_k|² / K（segs の平均）
  let tot = 0;
  for (let y of segs) { let s = y[0]; for (let k = 1; k < y.length; k++) { s = mStep(net, s).s; tot += 0.5 * ((s[0] - y[k][0]) ** 2 + (s[1] - y[k][1]) ** 2) / (y.length - 1); } }
  return tot / segs.length;
}
function multiGrad(net, segs) {         // ★ multiLoss の勾配：前向きに K 歩 → 後ろ向きに誤差を K 歩さかのぼる（時間をさかのぼる逆伝播）
  mlpZero(net);
  for (let y of segs) {
    let K = y.length - 1, ss = [y[0]], tape = [];
    for (let k = 1; k <= K; k++) { let r = mStep(net, ss[k - 1]); tape.push(r.acts); ss.push(r.s); }
    let g = [0, 0];
    for (let k = K; k >= 1; k--) {
      g[0] += (ss[k][0] - y[k][0]) / (K * segs.length); g[1] += (ss[k][1] - y[k][1]) / (K * segs.length);
      let gin = mlpBackward(net, tape[k - 1], [g[0] / 10, g[1] / 10]);   // s_k = s_(k−1) + f(s_(k−1))/10
      g = [g[0] + gin[0] / 2, g[1] + gin[1] / 4];
    }
  }
}
function segBatch(tr, K, b) { let out = []; for (let q = 0; q < b; q++) { let t = tr[rndInt(tr.length)], i = rndInt(t.length - K); out.push(t.slice(i, i + K + 1)); } return out; }
function restart() { seedRng(76); netA = mlpNew([2, 24, 2]); netB = mlpNew([2, 24, 2]); updates = 0; errA = []; errB = []; }
function errCurve(net) {                // 確かめ用 20 本：h 歩先の誤差 |θ の誤差| の平均
  let e = new Float64Array(HMAX + 1);
  for (let tr of testTraj) { let r = rollOut(net, tr[0], HMAX); for (let h = 0; h <= HMAX; h++) e[h] += Math.abs(r[h][0] - tr[h][0]) / testTraj.length; }
  return e;
}

function draw() {
  tankBg();
  hudTitle('予測を重ねるとずれる：1 歩先だけを学ぶ ⇔ K 歩続けて学ぶ', '↑↓ K（何歩続けて学ぶか）　← → 確かめ用の動きをえらぶ　スペース 2 つとも学び直す　R 最初から');
  let K = K_LIST[kIdx];
  if (updates < 3000) for (let q = 0; q < 3; q++) {   // 1 コマに 3 回ずつ、同じ回数だけ学ぶ（3000 回まで）
    let b1 = segBatch(trainTraj, 1, 16); multiGrad(netA, b1); adamStep(netA, 3e-3, 1);   // K = 1 は「1 歩先だけ」と同じ
    let bk = segBatch(trainTraj, K, 16); multiGrad(netB, bk); adamStep(netB, 3e-3, 1);
    updates++;
  }
  if (frameCount % 15 === 1) { errA = errCurve(netA); errB = errCurve(netB); }
  // ---- 左：位相の図（角度と角速度）に、確かめ用の 1 本
  let tr = testTraj[pick], cx = 300, cy = 420, sc = 80;
  stroke(...LINEC); strokeWeight(1); line(cx - 240, cy, cx + 240, cy); line(cx, cy - 240, cx, cy + 240);
  note('角度 θ →', cx + 170, cy - 8, DIMC, 12); note('↑ 角速度 ω', cx + 6, cy - 226, DIMC, 12);
  let toP = (s) => [cx + clampv(s[0], -3, 3) * sc, cy - clampv(s[1] / 1.6, -3, 3) * sc];
  stroke(...INK); strokeWeight(3); polyline(tr.map(toP));
  stroke(...GOLD); strokeWeight(2); polyline(rollOut(netA, tr[0], HMAX).map(toP));
  stroke(...CORAL); strokeWeight(2); polyline(rollOut(netB, tr[0], HMAX).map(toP));
  noStroke(); fill(...INK); let p0 = toP(tr[0]); circle(p0[0], p0[1], 10);
  legend(60, 690, [[INK, '本物（確かめ用 ' + (pick + 1) + ' / 20 本目、← →）'], [GOLD, '1 歩先だけ学んだモデルで ' + HMAX + ' 歩'], [CORAL, K + ' 歩続けて学んだモデルで ' + HMAX + ' 歩']]);
  // ---- 右：誤差の増え方
  let rx = 640, gw = Math.max(280, width - rx - 50), g = { x: rx, y: 140, w: gw, h: 300, x0: 0, x1: HMAX, y0: -4, y1: 0.5 };
  plotAxes(g, '何歩先まで予測したか', '角度の誤差の平均（log10、20 本）', [0, 10, 20, 30, 40, 50, 60], [-4, -3, -2, -1, 0]);
  if (errA.length) { drawCurve(g, Array.from(errA).map(log10Safe), GOLD, 3); drawCurve(g, Array.from(errB).map(log10Safe), CORAL, 3); }
  stroke(...DIMC, 120); strokeWeight(1); line(gX(g, 1), g.y, gX(g, 1), g.y + g.h); line(gX(g, 10), g.y, gX(g, 10), g.y + g.h);
  panelBox(rx, 490, gw, 210);
  note('学んだ回数 ' + updates + ' / 3000（2 つとも同じ回数）　K = ' + K + '（↑↓）', rx + 16, 518, INK, 15);
  if (errA.length) {
    note('1 歩先：金 ' + fmtN(errA[1], 4) + '　さんご ' + fmtN(errB[1], 4), rx + 16, 548, INK, 14);
    note('10 歩先：金 ' + fmtN(errA[10], 4) + '　さんご ' + fmtN(errB[10], 4), rx + 16, 572, INK, 14);
    note(HMAX + ' 歩先：金 ' + fmtN(errA[HMAX], 3) + '　さんご ' + fmtN(errB[HMAX], 3), rx + 16, 596, INK, 14);
  }
  note('予測は自分の予測を入力にして進む → 小さな誤差がどんどん積み重なる', rx + 16, 630, DIMC, 13);
  note('K 歩続けて学ぶと、積み重なったずれを直す向きに学べる（そのぶん 1 回が K 倍重い）', rx + 16, 652, DIMC, 13);
  note('データには測定ノイズ ' + OBS_NOISE + ' rad。1 歩先だけだとノイズに引っぱられやすい', rx + 16, 674, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW || key === DOWN_ARROW) { kIdx = clampv(kIdx + (key === UP_ARROW ? 1 : -1), 0, K_LIST.length - 1); restart(); }
  if (key === LEFT_ARROW || key === RIGHT_ARROW) pick = (pick + (key === RIGHT_ARROW ? 1 : 19)) % 20;
  if (key === ' ' || key === 'r' || key === 'R') { if (key !== ' ') { kIdx = 2; pick = 0; } restart(); }
  return false;
}

// やってみよう
// 1. 1 歩先の誤差と 60 歩先の誤差は、何倍ちがう？（グラフの 2 本の縦線）
// 2. K = 2 と K = 16 で、60 歩先の誤差をくらべよう
// 3. OBS_NOISE を 0 にすると、2 つのモデルの差はどうなる？
// 4. 大きく振れる動き（← → でさがす）と小さな動きで、ずれ方はちがう？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(31); let tr = makeTrajs(6, 0.01), net = mlpNew([2, 6, 2]), segs = segBatch(tr, 5, 4);
  multiGrad(net, segs);
  check('K 歩の逆伝播の勾配 = 中心差分（相対 1e-4）', gradAgree(netParams(net), () => multiLoss(net, segs)) < 1e-4);
  let s1 = segBatch(tr, 1, 4); multiGrad(net, s1);
  check('K = 1 の勾配も中心差分と一致', gradAgree(netParams(net), () => multiLoss(net, s1)) < 1e-4);
  seedRng(32); let trn = makeTrajs(20, 0.01), tst = makeTrajs(8, 0); let n2 = mlpNew([2, 16, 2]), L0 = multiLoss(n2, segBatch(trn, 1, 50));
  seedRng(33); let fixed = segBatch(trn, 1, 200); L0 = multiLoss(n2, fixed);
  for (let k = 0; k < 300; k++) { multiGrad(n2, segBatch(trn, 1, 16)); adamStep(n2, 3e-3, 1); }
  check('300 回学ぶと、1 歩先の損失が半分より小さくなる', multiLoss(n2, fixed) < 0.5 * L0);
  let e1 = 0, e10 = 0; for (let t of tst) { let r = rollOut(n2, t[0], 10); e1 += Math.abs(r[1][0] - t[1][0]); e10 += Math.abs(r[10][0] - t[10][0]); }
  check('確かめ用の動き：1 歩先の誤差 ≤ 10 歩先の誤差', e1 <= e10);
  let r = rollOut(n2, [0.5, 0], 5);
  check('ロールアウトは 1 歩ずつの予測をつないだもの（6 個の状態、つなぎ目が一致）', r.length === 6 && near(r[3][0], mStep(n2, r[2]).s[0], 0));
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
