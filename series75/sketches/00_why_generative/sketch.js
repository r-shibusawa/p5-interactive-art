// ============================================
// 00 平均ではなく分布を学ぶ ─ ロボットが下から上のゴールへ。途中の障害物を右からも左からも避けるお手本がある。
// 「障害物の位置 → 通る横位置 a」を平均二乗誤差で回帰すると、右と左の平均 = 障害物のまん中を通ってぶつかる。
// 分布から引く方法（ここでは障害物の位置ごとの a のヒストグラムから逆関数法で引く）なら、左右に分かれて避ける。
// 壁ぎわでは片側しか通れないので、分布の形も変わる。同じ問題を「山の重ね合わせ」（MDN）で解く方法はシリーズ 74 の 04 へ。
// マウス / ← → 障害物を動かす / スペース 引き直す / ↑↓ 引く本数 / R 別のお手本
// ============================================

const OB_R = 0.28, WALL = 1.15, PASS = 0.52;   // ★ 障害物の半径、壁の位置、お手本が障害物の中心からはなれる横の距離
const NDEMO = 400, NBIN_O = 12, NBIN_A = 40;    // ★ お手本の数、ヒストグラムの区切り（障害物の位置 × 通る位置）
let obX = 0.05, nDraw = 30, demoO = [], demoA = [], hist = [], regNet, regOpt, regSteps = 0, regLoss = [], drawn = [], demoSeed = 75;
let rateReg = 0, rateGen = 0, wv = { ox: 0, oy: 0, s: 1 };

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  rebuild();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function rebuild() {                     // お手本を作り、ヒストグラムを数え、回帰のネットを最初から
  seedRng(demoSeed); demoO = []; demoA = [];
  for (let k = 0; k < NDEMO; k++) {
    let o = -0.95 + 1.9 * rnd(), canL = o - PASS > -WALL + 0.05, canR = o + PASS < WALL - 0.05, side = canL && canR ? (rnd() < 0.5 ? -1 : 1) : canL ? -1 : 1;
    demoO.push(o); demoA.push(o + side * PASS + 0.05 * randn());
  }
  hist = makeHist(demoO, demoA);
  regNet = makeNet([1, 16, 16, 1]); regOpt = makeAdam(regNet); regSteps = 0; regLoss = [];
  trainReg(300); resample(); sweepRates();
}
function binO(o) { return clampv(Math.floor(((o + 1) / 2) * NBIN_O), 0, NBIN_O - 1); }
function aOfBin(j) { return -1.6 + (3.2 * (j + 0.5)) / NBIN_A; }
function makeHist(os, as) {              // ★ 障害物の位置の区間ごとに、通る位置 a のヒストグラム（合計 1 の確率に）
  let h = [];
  for (let i = 0; i < NBIN_O; i++) h.push(new Array(NBIN_A).fill(0));
  for (let k = 0; k < os.length; k++) h[binO(os[k])][clampv(Math.floor(((as[k] + 1.6) / 3.2) * NBIN_A), 0, NBIN_A - 1)]++;
  for (let row of h) { let s = sumOf(row); for (let j = 0; j < NBIN_A; j++) row[j] = s > 0 ? row[j] / s : 1 / NBIN_A; }
  return h;
}
function drawFromRow(row) {              // ★ 逆関数法：一様乱数 u を、累積の確率が u をこえる区間へ（区間の中は一様に）
  let u = rnd(), c = 0;
  for (let j = 0; j < row.length; j++) { c += row[j]; if (u < c) return -1.6 + (3.2 * (j + rnd())) / NBIN_A; }
  return -1.6 + 3.2 * rnd();
}
function trainReg(k) {                   // 回帰：o → a を平均二乗誤差で（ミニバッチ 32）
  for (let s = 0; s < k; s++) {
    let B = 32, X = new Float64Array(B), Y = new Float64Array(B);
    for (let n = 0; n < B; n++) { let i = Math.floor(rnd() * NDEMO); X[n] = demoO[i]; Y[n] = demoA[i]; }
    let grads = zeroGrads(regNet), l = mseStep(regNet, X, Y, B, grads); adamStep(regNet, regOpt, grads, 0.005); regSteps++;
    if (regSteps % 20 === 0) regLoss.push(l);
  }
}
function regA(o) { return netOut(regNet, [o])[0]; }
function resample() { drawn = []; let row = hist[binO(obX)]; for (let k = 0; k < nDraw; k++) drawn.push(drawFromRow(row)); }
// 道：スタート (0, −1) → 障害物の高さで a を通る → ゴール (0, 1)。線分と円の距離でぶつかるかを決める
function segDist(ax, ay, bx, by, px, py) { let dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy, u = L > 0 ? clampv(((px - ax) * dx + (py - ay) * dy) / L, 0, 1) : 0; return Math.hypot(ax + u * dx - px, ay + u * dy - py); }
function hits(a, o) { return Math.abs(a) > WALL || segDist(0, -1, a, 0, o, 0) < OB_R || segDist(a, 0, 0, 1, o, 0) < OB_R; }
function sweepRates() {                  // いろいろな障害物の位置で、ぶつかる割合（回帰 / 分布から引く）
  let nr = 0, ng = 0, tot = 0;
  for (let i = 0; i <= 40; i++) { let o = -0.9 + (1.8 * i) / 40; if (hits(regA(o), o)) nr++; for (let k = 0; k < 20; k++) { if (hits(drawFromRow(hist[binO(o)]), o)) ng++; tot++; } }
  rateReg = nr / 41; rateGen = ng / tot;
}
function wx(x) { return wv.ox + x * wv.s; }
function wy(y) { return wv.oy - y * wv.s; }
function drawPath(a, col, sw, al) { stroke(col[0], col[1], col[2], al); strokeWeight(sw); noFill(); beginShape(); vertex(wx(0), wy(-1)); vertex(wx(a), wy(0)); vertex(wx(0), wy(1)); endShape(); }

function draw() {
  paper();
  if (regSteps < 2000) { trainReg(10); if (regSteps % 200 === 0) sweepRates(); }
  if (mouseX > wv.ox - 1.3 * wv.s && mouseX < wv.ox + 1.3 * wv.s && mouseY > wy(1.25) && mouseY < wy(-1.25) && (mouseX !== pmouseX || mouseY !== pmouseY)) {
    let o = clampv((mouseX - wv.ox) / wv.s, -0.9, 0.9); if (binO(o) !== binO(obX)) { obX = o; resample(); } else obX = o;
  }
  hudTitle('平均ではなく分布を学ぶ：右からも左からも避けてよいとき', 'マウス・← → 障害物を動かす　スペース 引き直す　↑↓ 引く本数（' + nDraw + '）　R 別のお手本');
  let S = Math.min(height - 170, width * 0.46); wv = { ox: 40 + S / 2, oy: 110 + S / 2, s: S / 2.6 };
  panelBox(40, 110, S, S);
  stroke(...DIMC); strokeWeight(3); line(wx(-WALL), wy(-1.25), wx(-WALL), wy(1.25)); line(wx(WALL), wy(-1.25), wx(WALL), wy(1.25));
  noStroke(); fill(...MOSS); circle(wx(0), wy(1), 18); fill(...INK); circle(wx(0), wy(-1), 14);
  note('ゴール', wx(0) + 14, wy(1) + 5, MOSS, 13); note('スタート', wx(0) + 12, wy(-1) + 5, INK, 13);
  for (let k = 0; k < NDEMO; k += 4) if (Math.abs(demoO[k] - obX) < 0.08) drawPath(demoA[k], VERM, 1.5, 70);   // 近い位置のお手本
  for (let a of drawn) drawPath(a, hits(a, obX) ? BADC : INDIGO, 1.6, 150);
  let ra = regA(obX); drawPath(ra, PLUM, 4, 255);
  noStroke(); fill(60, 56, 70); circle(wx(obX), wy(0), 2 * OB_R * wv.s); fill(...BG); textAlign(CENTER, CENTER); textSize(12); text('障害物', wx(obX), wy(0));
  if (hits(ra, obX)) { noStroke(); fill(...BADC); textSize(15); textAlign(CENTER, CENTER); text('ぶつかる！', wx(ra), wy(0) - 0.4 * wv.s); }
  legend(40, 110 + S + 22, [[VERM, 'お手本（近い位置のもの）'], [INDIGO, '分布から引いた道（赤 = ぶつかる）'], [PLUM, '平均二乗誤差の回帰（平均の道）']]);
  // ---- 右：いまの障害物の位置での a の分布
  let px = 40 + S + 60, pw = width - px - 40;
  let g = { x: px, y: 140, w: pw, h: Math.min(220, height * 0.28), x0: -1.6, x1: 1.6, y0: 0, y1: 1 };
  plotAxes(g, '通る横位置 a', '障害物が o = ' + fmtN(obX) + ' のときの a の分布（棒 = お手本の割合、点 = 引いた a）', [-1, 0, 1], []);
  let row = hist[binO(obX)], mx = Math.max(1e-9, ...row);
  noStroke(); fill(VERM[0], VERM[1], VERM[2], 150);
  for (let j = 0; j < NBIN_A; j++) { let h2 = (row[j] / mx) * g.h * 0.9; rect(gX(g, -1.6 + (3.2 * j) / NBIN_A) + 1, g.y + g.h - h2, g.w / NBIN_A - 2, h2); }
  fill(60, 56, 70, 60); rect(gX(g, obX - OB_R), g.y, gX(g, obX + OB_R) - gX(g, obX - OB_R), g.h);
  for (let k = 0; k < drawn.length; k++) { fill(...INDIGO); circle(gX(g, drawn[k]), g.y + g.h - 8 - (k % 6) * 7, 6); }
  stroke(...PLUM); strokeWeight(3); line(gX(g, ra), g.y, gX(g, ra), g.y + g.h);
  note('灰色の帯 = 障害物。紫の線 = 回帰の答え a = ' + fmtN(ra), g.x, g.y + g.h + 52, PLUM, 14);
  // ---- 成績と学習
  let ty = g.y + g.h + 90; panelBox(px, ty, pw, 150);
  note('障害物を −0.9〜0.9 の 41 か所に置いたとき、ぶつかる割合', px + 16, ty + 28, INK, 15);
  note('回帰（平均）　' + fmtN(rateReg * 100, 0) + ' %', px + 16, ty + 60, PLUM, 17);
  note('分布から引く　' + fmtN(rateGen * 100, 0) + ' %（20 本ずつ）', px + 16, ty + 88, INDIGO, 17);
  note('まん中あたりでは回帰はほぼ必ずぶつかる。壁ぎわは道が 1 つなので回帰でも通れる', px + 16, ty + 120, DIMC, 13);
  let g2 = { x: px, y: ty + 200, w: Math.min(380, pw), h: Math.max(60, height - ty - 270), x0: 0, x1: 100, y0: -3, y1: 0 };
  if (g2.h > 50) { plotAxes(g2, '学習（× 20 回）', '回帰の損失（log10）', [0, 50, 100], [-3, -2, -1, 0]); drawCurve(g2, regLoss.map(log10s), PLUM, 2); }
  drawSelfTest();
}
function keyPressed() {
  if (key === LEFT_ARROW || key === RIGHT_ARROW) { obX = clampv(obX + (key === LEFT_ARROW ? -0.05 : 0.05), -0.9, 0.9); resample(); }
  if (key === UP_ARROW) { nDraw = Math.min(100, nDraw + 10); resample(); }
  if (key === DOWN_ARROW) { nDraw = Math.max(10, nDraw - 10); resample(); }
  if (key === ' ') resample();
  if (key === 'r' || key === 'R') { demoSeed++; rebuild(); }
  return false;
}

// やってみよう
// 1. 障害物をまん中に置いて、紫（回帰）と藍（分布から引く）をくらべよう。紫はなぜまん中を通る？
// 2. 障害物を壁ぎわへ動かすと、棒グラフの山は 2 つ → 1 つに。回帰もぶつからなくなるのはなぜ？
// 3. PASS を小さくすると（障害物すれすれのお手本）、分布から引いた道もぶつかり始める？
// 4. NBIN_O を 3 にすると（障害物の位置の区切りがあらい）、どんな失敗が起きる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(7500);
  let os = [], as = [];
  for (let k = 0; k < 300; k++) { let o = -0.95 + 1.9 * rnd(); os.push(o); as.push(o + (rnd() < 0.5 ? -1 : 1) * 0.5); }
  let h = makeHist(os, as);
  check('ヒストグラムの各行（条件つきの分布）の合計 = 1', h.every((r) => near(sumOf(r), 1, 1e-12)));
  let row = new Array(NBIN_A).fill(0); row[5] = 0.1; row[20] = 0.6; row[33] = 0.3; let cnt = [0, 0, 0];
  for (let k = 0; k < 20000; k++) { let a = drawFromRow(row), j = clampv(Math.floor(((a + 1.6) / 3.2) * NBIN_A), 0, NBIN_A - 1); cnt[j === 5 ? 0 : j === 20 ? 1 : 2]++; }
  check('逆関数法で 20000 回引いた割合 = 確率 0.1・0.6・0.3（誤差 0.015 以内）', near(cnt[0] / 20000, 0.1, 0.015) && near(cnt[1] / 20000, 0.6, 0.015) && near(cnt[2] / 20000, 0.3, 0.015));
  let sym = [-0.5, 0.5, -0.5, 0.5], m = meanOf(sym), lossAt = (c) => meanOf(sym.map((v) => (v - c) ** 2));
  check('二乗誤差を最小にする 1 つの答え = 平均 = 0（右と左のまん中 = 障害物）', m === 0 && lossAt(0) < lossAt(0.05) && lossAt(0) < lossAt(-0.05));
  let n0 = makeNet([1, 6, 5, 1]), X = new Float64Array(8), Y = new Float64Array(8);
  for (let k = 0; k < 8; k++) { X[k] = rnd() * 2 - 1; Y[k] = rnd() - 0.5; }
  let gr = zeroGrads(n0); mseStep(n0, X, Y, 8, gr);
  check('手で書いた逆伝播の勾配 = 中心差分（相対誤差 < 1e-4）', gradCheck(n0, () => mseLoss(n0, X, Y, 8), gr, 6) < 1e-4);
  let n1 = makeNet([1, 16, 16, 1]), o1 = makeAdam(n1), XA = Float64Array.from(os), YA = Float64Array.from(as), l0 = mseLoss(n1, XA, YA, 300);
  for (let s = 0; s < 200; s++) { let g2 = zeroGrads(n1); mseStep(n1, XA, YA, 300, g2); adamStep(n1, o1, g2, 0.005); }
  check('200 回学習すると回帰の損失が下がる', mseLoss(n1, XA, YA, 300) < l0);
  let agree = true;
  for (let k = 0; k < 200; k++) {
    let ax = rnd() * 2 - 1, ay = rnd() * 2 - 1, bx = rnd() * 2 - 1, by = rnd() * 2 - 1, cx = rnd() - 0.5, cy = rnd() - 0.5, d = segDist(ax, ay, bx, by, cx, cy), best = Infinity;
    for (let i = 0; i <= 2000; i++) { let u = i / 2000; best = Math.min(best, Math.hypot(ax + u * (bx - ax) - cx, ay + u * (by - ay) - cy)); }
    if (!(d <= best + 1e-12 && best - d < 2e-3)) agree = false;
  }
  check('線分と円の中心の距離 = 線分上の 2001 点の総当たり（200 通り）', agree);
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
