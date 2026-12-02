// ============================================
// 02 曲がった世界は MLP で ─ 振り子の角加速度 α = −(g/L) sin θ − b ω + u は、角度 θ について曲がっている（sin）
// 学習データの角度は「明るい帯」の中だけ。直線のモデル（最小二乗、01 と同じ）と小さな MLP（隠れ 32）に、同じデータで α を予測させる
// 帯の中では MLP がよく合う。帯の外（見たことのない角度）では、MLP も直線も外れる
// ← → データの角度の範囲 / スペース MLP を最初から学び直す / F 振り子を大きく振る ⇔ 小さく振る / R 最初から
// ============================================

const G_L = 9.8, FRIC = 0.3, DT2 = 0.02, N_DATA = 600;   // ★ g/L・摩擦・刻み [秒]・データの数
const RANGE_LIST = [0.4, 1.0, 1.6, 3.14];               // ★ 学習データの角度の範囲 ±（ラジアン）
let rangeIdx = 1, dataX = [], dataY = [], linW = null, net = null, steps = 0, lossHist = [], bigSwing = true, swing = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  rebuild();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function trueAcc(th, om, u) { return -G_L * Math.sin(th) - FRIC * om + u; }   // ★ 本物の振り子
function feat(th, om, u) { return Float64Array.from([th, om / 3, u / 3]); }    // MLP の入力（大きさをそろえる）
function makeData(sd, range, n) {
  seedRng(sd); let xs = [], ys = [];
  for (let k = 0; k < n; k++) { let th = rndRange(-range, range), om = rndRange(-3, 3), u = rndRange(-3, 3); xs.push(feat(th, om, u)); ys.push(Float64Array.from([trueAcc(th, om, u) / 10])); }
  return { xs, ys };
}
function linFit(d) { return lstsq(d.xs.map((x) => [x[0], x[1], x[2], 1]), d.ys.map((y) => [y[0]])); }   // 直線：α/10 ≈ w·[θ, ω/3, u/3, 1]
function linAcc(W, th, om, u) { let x = feat(th, om, u); return 10 * (W[0][0] * x[0] + W[1][0] * x[1] + W[2][0] * x[2] + W[3][0]); }
function mlpAcc(n, th, om, u) { return 10 * mlpOut(n, feat(th, om, u))[0]; }
function rebuild() {
  let d = makeData(200 + rangeIdx, RANGE_LIST[rangeIdx], N_DATA); dataX = d.xs; dataY = d.ys;
  linW = linFit(d); seedRng(76); net = mlpNew([3, 32, 1]); steps = 0; lossHist = []; startSwing();
}
function startSwing() { let th0 = bigSwing ? 2.6 : 0.5; swing = { t: [th0, 0], l: [th0, 0], m: [th0, 0], tr: [], n: 0 }; }
function pendStep(s, accFn) { let om = clampv(s[1] + DT2 * accFn(s[0], s[1], 0), -30, 30); return [clampv(s[0] + DT2 * om, -50, 50), om]; }

function draw() {
  tankBg();
  hudTitle('曲がった世界は MLP で：振り子の角加速度を、直線と小さな MLP で予測する', '← → データの角度の範囲　スペース MLP を最初から学び直す　F 振り子を大きく ⇔ 小さく振る　R 最初から');
  for (let k = 0; k < 6; k++) { mlpTrain(net, dataX, dataY, randBatch(dataX.length, 32), 4e-3); steps++; }   // 1 コマに 6 回だけ学ぶ
  if (frameCount % 10 === 0) { lossHist.push(mlpLoss(net, dataX, dataY)); if (lossHist.length > 200) lossHist.shift(); }
  let rg = RANGE_LIST[rangeIdx];
  // ---- 左：ω = 0、u = 0 での α(θ)
  let g = { x: 80, y: 130, w: Math.min(640, width - 560), h: 340, x0: -Math.PI, x1: Math.PI, y0: -14, y1: 14 };
  noStroke(); fill(...AQUA, 30); rect(gX(g, -rg), g.y, gX(g, rg) - gX(g, -rg), g.h);
  plotAxes(g, '角度 θ [rad]（ω = 0、u = 0）', '角加速度 α [rad/s²]　明るい帯 = 学習データの角度', [-3, -2, -1, 0, 1, 2, 3], [-10, -5, 0, 5, 10]);
  let xs = [], yT = [], yL = [], yM = [];
  for (let i = 0; i <= 120; i++) { let th = -Math.PI + (2 * Math.PI * i) / 120; xs.push(th); yT.push(trueAcc(th, 0, 0)); yL.push(linW ? linAcc(linW, th, 0, 0) : NaN); yM.push(mlpAcc(net, th, 0, 0)); }
  drawCurve(g, yT, INK, 4, xs); drawCurve(g, yL, GOLD, 2, xs); drawCurve(g, yM, CORAL, 3, xs);
  legend(g.x + 10, g.y + g.h + 50, [[INK, '本物：−(g/L) sin θ'], [GOLD, '直線（最小二乗）'], [CORAL, 'MLP（隠れ 32、tanh）']]);
  let errIn = 0, errOut = 0, ni = 0, no = 0;
  for (let i = 0; i < xs.length; i++) { let e = Math.abs(yM[i] - yT[i]); if (Math.abs(xs[i]) <= rg) { errIn += e; ni++; } else { errOut += e; no++; } }
  note('MLP の誤差の平均：帯の中 ' + fmtN(ni ? errIn / ni : 0, 2) + '　帯の外 ' + (no ? fmtN(errOut / no, 2) : '—（帯が全部）'), g.x + 250, g.y + g.h + 50, INK, 14);
  note('学んだ回数 ' + steps + '　データ ' + N_DATA + ' 個（θ は ±' + rg + ' rad の中だけ）', g.x + 250, g.y + g.h + 72, DIMC, 13);
  // ---- 右：振り子を 3 つ（本物・直線・MLP）同じ所から放す
  let rx = g.x + g.w + 80, cx = rx + 180, cy = 300, Lp = 120;
  swing.t = pendStep(swing.t, trueAcc); if (linW) swing.l = pendStep(swing.l, (a, b, c) => linAcc(linW, a, b, c)); swing.m = pendStep(swing.m, (a, b, c) => mlpAcc(net, a, b, c));
  if (++swing.n > 400) startSwing();
  noFill(); stroke(...AQUA, 40); strokeWeight(1); arc(cx, cy, 2 * Lp, 2 * Lp, HALF_PI - rg, HALF_PI + rg);
  for (let [s, col, wt] of [[swing.l, GOLD, 3], [swing.m, CORAL, 4], [swing.t, INK, 5]]) {
    let bx = cx + Lp * Math.sin(s[0]), by = cy + Lp * Math.cos(s[0]); stroke(...col); strokeWeight(wt); line(cx, cy, bx, by); noStroke(); fill(...col); circle(bx, by, 20);
  }
  noStroke(); fill(...DIMC); circle(cx, cy, 8);
  note(bigSwing ? '大きく振る：2.6 rad から（帯の外へ出る）' : '小さく振る：0.5 rad から', rx, cy + Lp + 50, INK, 14);
  note('白 = 本物、金 = 直線のモデル、さんご色 = MLP', rx, cy + Lp + 72, DIMC, 13);
  note('下の弧 = 学習データの角度の範囲', rx, cy + Lp + 92, DIMC, 13);
  let g2 = { x: rx, y: cy + Lp + 130, w: Math.max(200, width - rx - 50), h: 110, x0: 0, x1: 199, y0: -4, y1: 1 };
  plotAxes(g2, '時間 →', 'MLP の学習の損失（log10）', [], [-4, -2, 0]);
  drawCurve(g2, lossHist.map(log10Safe), CORAL, 2);
  drawSelfTest();
}
function keyPressed() {
  if (key === LEFT_ARROW || key === RIGHT_ARROW) { rangeIdx = clampv(rangeIdx + (key === RIGHT_ARROW ? 1 : -1), 0, RANGE_LIST.length - 1); rebuild(); }
  if (key === ' ') { seedRng(76 + frameCount); net = mlpNew([3, 32, 1]); steps = 0; lossHist = []; }
  if (key === 'f' || key === 'F') { bigSwing = !bigSwing; startSwing(); }
  if (key === 'r' || key === 'R') { rangeIdx = 1; bigSwing = true; rebuild(); }
  return false;
}

// やってみよう
// 1. 範囲を ±0.4 にすると、直線のモデルも帯の中ではよく合う。なぜ？（ヒント：sin θ ≈ θ）
// 2. 範囲を ±3.14（全部）にすると、大きく振った振り子の 3 つはどうなる？
// 3. 隠れ層を 8 個にすると（mlpNew([3, 8, 1])）、曲がりをまねできる？
// 4. 帯の外で MLP が外れる形は、学び直す（スペース）たびに変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  check('本物：θ = π/2、ω = 0、u = 0 で α = −g/L', near(trueAcc(Math.PI / 2, 0, 0), -G_L, 1e-12));
  seedRng(3); let n1 = mlpNew([3, 6, 1]), d1 = makeData(4, 1, 8);
  check('MLP の逆伝播の勾配 = 中心差分（相対 1e-4）', mlpGradCheck(n1, d1.xs, d1.ys) < 1e-4);
  let d = makeData(5, 1.0, 300); seedRng(6); let n2 = mlpNew([3, 16, 1]), l0 = mlpLoss(n2, d.xs, d.ys);
  for (let k = 0; k < 400; k++) mlpTrain(n2, d.xs, d.ys, randBatch(300, 16), 4e-3);
  check('400 回学ぶと、MLP の損失が半分より小さくなる', mlpLoss(n2, d.xs, d.ys) < 0.5 * l0);
  let ei = 0, eo = 0; for (let k = 0; k < 20; k++) { let a = -1 + k / 10, b = 2.2 + k * 0.04; ei += Math.abs(mlpAcc(n2, a, 0, 0) - trueAcc(a, 0, 0)); eo += Math.abs(mlpAcc(n2, b, 0, 0) - trueAcc(b, 0, 0)); }
  check('学んだ MLP：データの範囲の中の誤差 < 外（2.2〜3 rad）の誤差', ei < eo);
  let W = linFit(makeData(7, 0.05, 200));
  check('とても小さい角度だけなら、直線の傾き ≈ −g/L（1% 以内）', W && Math.abs(10 * W[0][0] / -G_L - 1) < 0.01);
  let s = pendStep([0.5, 0], trueAcc);
  check('振り子の 1 歩（半陰的オイラー）= 式', near(s[1], DT2 * trueAcc(0.5, 0, 0), 1e-12) && near(s[0], 0.5 + DT2 * s[1], 1e-12));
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
