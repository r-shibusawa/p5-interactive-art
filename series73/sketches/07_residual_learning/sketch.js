// ============================================
// 07 残差を学ぶ ─ シミュレータの予測と「現実」の差（残差）だけを小さなニューラルネットで学び、シミュレータに足す
// ロボットの関節（モータつきの振り子）。シミュレータは理想の振り子。「現実」には摩擦と、関節の引っかかり（角度で変わる力）がある
// 「物理 + 残差」と「全部をネットで学ぶ」を、同じデータ・同じ大きさのネットでくらべる。データが少ないときほど物理を使う方が強い
// 「現実」= 隠れた力を足した別のシミュレーション（本物の関節ではない）
// ↑↓ データの数 / スペース 学習をやり直す / T 別のテスト / R 別のデータ
// ============================================

const JT_DT = 0.01, GRAV = 9.8, LEN = 0.5;                 // ★ 時間刻み [秒]、振り子の長さ [m]（質量 1 kg、慣性 = L²）
const DATA_SIZES = [20, 50, 200, 1000];                     // ★ えらべるデータの数
let dataIdx = 1, xs = [], ysRes = [], ysFull = [], testX = [], testRes = [], testFull = [], netRes, netFull, lossHist = [[], []], testSeed = 1, dataSeed = 73;
let roll = null, stepsDone = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  makeData(); restartTraining(); makeRollout();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function simAcc(th, om, u) { return -(GRAV / LEN) * Math.sin(th) - 0.1 * om + u / (LEN * LEN); }   // ★ シミュレータの角加速度（理想の振り子 + 弱いダンパ）
function hiddenAcc(th, om) { return -1.2 * Math.tanh(4 * om) - 1.5 * Math.sin(3 * th + 0.5); }    // ★ 「現実」だけにある力（摩擦・引っかかり）。学ぶ側は知らない
function realAcc(th, om, u) { return simAcc(th, om, u) + hiddenAcc(th, om); }
function feat(th, om, u) { return Float64Array.from([Math.sin(th), Math.cos(th), om / 5, u / 3]); }   // ネットの入力
function sampleSet(n) {                   // 「現実」から n 組のデータ：状態と力 → 次の角速度の変化（を加速度にしたもの）
  let X = [], R = [], Fu = [];
  for (let k = 0; k < n; k++) {
    let th = rndRange(-Math.PI, Math.PI), om = rndRange(-5, 5), u = rndRange(-3, 3);
    let aReal = realAcc(th, om, u) + 0.05 * randn();                   // 少しだけ測定ノイズ
    X.push(feat(th, om, u)); R.push(Float64Array.of((aReal - simAcc(th, om, u)) / 5)); Fu.push(Float64Array.of(aReal / 40));
  }
  return [X, R, Fu];
}
function makeData() { seedRng(dataSeed); [xs, ysRes, ysFull] = sampleSet(DATA_SIZES[dataIdx]); [testX, testRes, testFull] = sampleSet(300); }
function restartTraining() { seedRng(dataSeed + 1); netRes = mlpNew([4, 24, 24, 1], 1); netFull = mlpNew([4, 24, 24, 1], 1); lossHist = [[], []]; stepsDone = 0; }
function trainSome(k) {                  // ★ 1 コマに k 回ずつ（ミニバッチ 16）。2 つのネットを同じ順番で
  for (let s = 0; s < k; s++) {
    let idx = []; for (let i = 0; i < 16; i++) idx.push(Math.floor(rnd() * xs.length));
    mlpTrain(netRes, xs, ysRes, idx, 0.003); mlpTrain(netFull, xs, ysFull, idx, 0.003); stepsDone++;
  }
}
function predAcc(which, th, om, u) {      // 0 = シミュレータだけ、1 = シミュレータ + 残差、2 = 全部ネット、3 = 「現実」
  if (which === 3) return realAcc(th, om, u);
  if (which === 0) return simAcc(th, om, u);
  let a = mlpForward(which === 1 ? netRes : netFull, feat(th, om, u)), o = a[a.length - 1][0];
  return which === 1 ? simAcc(th, om, u) + 5 * o : 40 * o;
}
function rollout(which, n) {             // テスト：同じ力の列で n ステップ先まで予測（予測を次の入力に使う）
  seedRng(testSeed * 31); let th = rndRange(-1, 1), om = 0, ph = rndRange(0, 6), out = [];
  for (let k = 0; k < n; k++) { out.push(th); let u = 2.2 * Math.sin(2.3 * k * JT_DT + ph); om = clampv(om + JT_DT * predAcc(which, th, om, u), -40, 40); th += JT_DT * om; }
  return out;
}
function makeRollout() { roll = [0, 1, 2, 3].map((w) => rollout(w, 300)); }
function rmse(a, b) { let s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2; return Math.sqrt(s / a.length); }

function draw() {
  blueprint();
  if (stepsDone < 4000) { trainSome(12); if (frameCount % 6 === 0) { lossHist[0].push(mlpLoss(netRes, testX, testRes) * 25); lossHist[1].push(mlpLoss(netFull, testX, testFull) * 1600); makeRollout(); } }
  hudTitle('残差を学ぶ：シミュレータと「現実」の差だけをネットで学んで足す', '↑↓ データの数　スペース 学習をやり直す　T 別のテスト　R 別のデータ');
  let cols = [DIMC, YEL, LILAC, CORAL], names = ['シミュレータだけ', 'シミュレータ + 残差ネット', '全部ネットで学ぶ', '「現実」'];
  let g = { x: 70, y: 120, w: width - 520, h: 300, x0: 0, x1: 300, y0: -3.5, y1: 3.5 };
  plotAxes(g, 'ステップ（3 秒先まで予測）', '角度 θ [rad]', [0, 100, 200, 300], [-3, 0, 3]);
  if (roll) { drawCurve(g, roll[3], CORAL, 4); drawCurve(g, roll[0], DIMC, 1.5); drawCurve(g, roll[2], LILAC, 1.5); drawCurve(g, roll[1], YEL, 2); }
  legend(g.x + 10, g.y + g.h + 50, names.map((s, i) => [cols[i], s]));
  if (roll) for (let i = 0; i < 3; i++) note('ずれ（RMS）' + fmtN(rmse(roll[i], roll[3]), 3) + ' rad', g.x + 230, g.y + g.h + 54 + i * 20, cols[i], 13);
  note('同じ力の列をあたえて、予測を次の入力に使いながら 300 ステップ先まで', g.x + 460, g.y + g.h + 54, DIMC, 12);
  // ---- 学習の様子
  let g2 = { x: 70, y: g.y + g.h + 150, w: Math.min(520, width - 540), h: 130, x0: 0, x1: Math.max(10, lossHist[0].length), y0: -3, y1: 2 };
  plotAxes(g2, '学習の回数（× 72 ミニバッチ）', 'テストの誤差 [(rad/s²)²]（log₁₀）', [0, g2.x1], [-3, -1, 1]);
  drawCurve(g2, lossHist[0].map((v) => Math.log10(Math.max(1e-6, v))), YEL, 2); drawCurve(g2, lossHist[1].map((v) => Math.log10(Math.max(1e-6, v))), LILAC, 2);
  // ---- 右のパネル
  let rx = width - 400; panelBox(rx, 110, 370, 330);
  note('データの数 ' + xs.length + ' 組（↑↓）', rx + 16, 138, INK, 16);
  note('学習 ' + stepsDone + ' 回' + (stepsDone >= 4000 ? '（終わり）' : '（学習中）'), rx + 16, 164, DIMC, 14);
  note('残差ネット：入力 sin θ, cos θ, ω, u → 残差', rx + 16, 196, YEL, 13);
  note('全部ネット：同じ入力 → 角加速度そのもの', rx + 16, 218, LILAC, 13);
  note('どちらも 4 → 24 → 24 → 1（tanh）、Adam', rx + 16, 240, DIMC, 13);
  note('残差は小さくて形も単純なので、少ない', rx + 16, 274, DIMC, 13); note('データでも覚えやすい。重力や慣性は物理が担当', rx + 16, 294, DIMC, 13);
  note('全部ネットは重力も慣性も、データだけから', rx + 16, 324, DIMC, 13); note('学ばないといけない', rx + 16, 344, DIMC, 13);
  note('「現実」= 摩擦と引っかかりを足した別のシミュレーション', rx + 16, 384, DIMC, 12);
  note('データ 20 組で、2 つのずれをくらべよう', rx + 16, 414, MINT, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW || key === DOWN_ARROW) { dataIdx = clampv(dataIdx + (key === UP_ARROW ? 1 : -1), 0, DATA_SIZES.length - 1); makeData(); restartTraining(); }
  if (key === ' ') restartTraining();
  if (key === 't' || key === 'T') { testSeed++; makeRollout(); }
  if (key === 'r' || key === 'R') { dataSeed++; makeData(); restartTraining(); }
  return false;
}

// やってみよう
// 1. データ 20 組と 1000 組で、黄（残差）と紫（全部ネット）のずれをくらべよう
// 2. hiddenAcc() を 0 にすると（シミュレータが完ぺき）、残差ネットは何を学ぶ？
// 3. hiddenAcc() の摩擦を 3 倍にすると、「シミュレータだけ」のずれはどうなる？
// 4. 予測を次の入力に使うと、小さなずれが積み重なる。何ステップ目からずれ始める？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(7); let net = mlpNew([4, 6, 5, 1], 1), X = [], Y = [];
  for (let k = 0; k < 8; k++) { X.push(Float64Array.from([rnd(), rnd() - 0.5, rnd(), -rnd()])); Y.push(Float64Array.of(rnd() - 0.5)); }
  check('手で書いた逆伝播の勾配 = 中心差分（相対誤差 < 1e-4）', mlpGradCheck(net, X, Y) < 1e-4);
  seedRng(8); let [sx, sr] = sampleSet(50), n2 = mlpNew([4, 24, 24, 1], 1), l0 = mlpLoss(n2, sx, sr);
  for (let s = 0; s < 300; s++) { let idx = []; for (let i = 0; i < 16; i++) idx.push(Math.floor(rnd() * 50)); mlpTrain(n2, sx, sr, idx, 0.003); }
  check('300 回学習すると、訓練データの誤差が下がる', mlpLoss(n2, sx, sr) < 0.5 * l0);
  let okSame = true; for (let k = 0; k < 50; k++) { let th = rnd() * 6 - 3, om = rnd() * 10 - 5, u = rnd() * 6 - 3; if (!near(realAcc(th, om, u) - simAcc(th, om, u), hiddenAcc(th, om), 1e-12)) okSame = false; }
  check('残差 =「現実」− シミュレータ = 隠れた力（誤差 1e-12 以内）', okSame);
  let z = mlpNew([4, 24, 24, 1], 1); for (let L of z.layers) { L.W.fill(0); L.b.fill(0); }
  let keep = netRes; netRes = z; let same = Math.abs(predAcc(1, 0.7, -1.2, 0.5) - simAcc(0.7, -1.2, 0.5)) === 0; netRes = keep;
  check('残差ネットの出力が 0 なら、予測はシミュレータと同じ', same);
  let o1 = mlpForward(n2, feat(0.3, 1, 1)), o2 = mlpForward(n2, feat(0.3, 1, 1));
  check('ネットの形：入力 4 → 24 → 24 → 1、同じ入力なら同じ出力', o1.length === 4 && o1[1].length === 24 && o1[3].length === 1 && o1[3][0] === o2[3][0]);
  reportSelfTest();
}

// ==================================================
// ここから下は「シミュレータの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（設計図：濃い青の紙、白い線、工事の黄色とさんご色）
const BG = [14, 38, 72];                 // 背景（設計図の青）
const INK = [226, 240, 250];             // 文字（うすい水色がかった白）
const YEL = [255, 204, 40], CORAL = [240, 116, 96], SKY = [120, 196, 236], MINT = [130, 220, 170], LILAC = [184, 164, 240], ORNG = [250, 160, 70];
const DIMC = [140, 168, 200], PANEL = [22, 54, 96], LINEC = [56, 92, 140], GRIDC = [30, 62, 104];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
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
// 画面への変換：vw = { ox, oy, s }（画面の原点と 1 m あたりの画素数）。y は上向き
function scrX(vw, x) { return vw.ox + x * vw.s; }
function scrY(vw, y) { return vw.oy - y * vw.s; }
let paperBuf = null;
function blueprint() {                  // 設計図の方眼（一度だけ描いて使い回す）
  if (!paperBuf || paperBuf.width !== width || paperBuf.height !== height) {
    paperBuf = createGraphics(width, height); paperBuf.background(...BG); paperBuf.strokeWeight(1);
    for (let x = 0; x < width; x += 20) { paperBuf.stroke(...(x % 100 === 0 ? LINEC : GRIDC)); paperBuf.line(x, 0, x, height); }
    for (let y = 0; y < height; y += 20) { paperBuf.stroke(...(y % 100 === 0 ? LINEC : GRIDC)); paperBuf.line(0, y, width, y); }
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
function rndRange(a, b) { return a + (b - a) * rnd(); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
function rndIn(st, i) {                // 配列 st の i 番目を種にした mulberry32（並列の世界ごとに別の乱数列）
  st[i] = (st[i] + 0x6d2b79f5) >>> 0;
  let t = st[i];
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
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
    for (let i = 0; i < L.nout; i++) { let s = L.b[i], r = i * L.nin; for (let j = 0; j < L.nin; j++) s += L.W[r + j] * h[j]; o[i] = li < nl - 1 ? Math.tanh(s) : s; }
    acts.push(o); h = o;
  }
  return acts;
}
function mlpBackward(net, acts, dy) {    // dy = ∂損失/∂出力。勾配 gW, gb に足し込む
  let g = Float64Array.from(dy);
  for (let li = net.layers.length - 1; li >= 0; li--) {
    let L = net.layers[li], inp = acts[li], gin = new Float64Array(L.nin);
    for (let i = 0; i < L.nout; i++) { let r = i * L.nin; L.gb[i] += g[i]; for (let j = 0; j < L.nin; j++) { L.gW[r + j] += g[i] * inp[j]; gin[j] += L.W[r + j] * g[i]; } }
    if (li > 0) for (let j = 0; j < L.nin; j++) gin[j] *= 1 - inp[j] * inp[j];   // tanh の微分 = 1 − tanh²
    g = gin;
  }
}
function mlpZero(net) { for (let L of net.layers) { L.gW.fill(0); L.gb.fill(0); } }
function adamStep(net, lr, nb) {        // Adam（勾配は nb 個の平均にする）
  net.t++; let b1 = 0.9, b2 = 0.999, c1 = 1 - Math.pow(b1, net.t), c2 = 1 - Math.pow(b2, net.t);
  for (let L of net.layers) for (let [P, G, M, V] of [[L.W, L.gW, L.mW, L.vW], [L.b, L.gb, L.mb, L.vb]])
    for (let i = 0; i < P.length; i++) { let gi = clampv(G[i] / nb, -50, 50); M[i] = b1 * M[i] + (1 - b1) * gi; V[i] = b2 * V[i] + (1 - b2) * gi * gi; P[i] -= (lr * M[i] / c1) / (Math.sqrt(V[i] / c2) + 1e-8); }
}
function mlpLoss(net, xs, ys) {         // 平均二乗誤差 ½ mean (y − ŷ)²
  let s = 0; for (let k = 0; k < xs.length; k++) { let o = mlpForward(net, xs[k]); o = o[o.length - 1]; for (let i = 0; i < o.length; i++) s += 0.5 * (o[i] - ys[k][i]) ** 2; }
  return xs.length ? s / xs.length : 0;
}
function mlpTrain(net, xs, ys, idx, lr) { // ミニバッチ idx で 1 回学習
  mlpZero(net);
  for (let k of idx) { let a = mlpForward(net, xs[k]), o = a[a.length - 1], dy = new Float64Array(o.length); for (let i = 0; i < o.length; i++) dy[i] = o[i] - ys[k][i]; mlpBackward(net, a, dy); }
  adamStep(net, lr, Math.max(1, idx.length));
}
function mlpGradCheck(net, xs, ys) {    // 逆伝播の勾配 = 中心差分（相対誤差の最大）
  mlpZero(net); for (let k = 0; k < xs.length; k++) { let a = mlpForward(net, xs[k]), o = a[a.length - 1], dy = new Float64Array(o.length); for (let i = 0; i < o.length; i++) dy[i] = (o[i] - ys[k][i]) / xs.length; mlpBackward(net, a, dy); }
  let worst = 0, h = 1e-5;
  for (let L of net.layers) for (let [P, G] of [[L.W, L.gW], [L.b, L.gb]]) for (let i = 0; i < P.length; i += Math.max(1, Math.floor(P.length / 7))) {
    let keep = P[i]; P[i] = keep + h; let lp = mlpLoss(net, xs, ys); P[i] = keep - h; let lm = mlpLoss(net, xs, ys); P[i] = keep;
    let fd = (lp - lm) / (2 * h); worst = Math.max(worst, Math.abs(fd - G[i]) / Math.max(1e-6, Math.abs(fd) + Math.abs(G[i])));
  }
  mlpZero(net); return worst;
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function relErr(a, b) { return Math.abs(a - b) / Math.max(1e-12, Math.abs(a) + Math.abs(b)); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? MINT : [255, 90, 90])); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
