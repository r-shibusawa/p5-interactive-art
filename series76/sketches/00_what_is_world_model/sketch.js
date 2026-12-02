// ============================================
// 00 世界モデルとは ─ 「こうしたら、こうなる」を頭の中で予測するモデル
// 左の水槽の金の円盤 = 本物の世界（シミュレータ）。さんご色の円盤 = 頭の中のモデル（小さな MLP）が「同じ行動を入れたら、こう動くはず」と想像した位置
// 最初のモデルは何も知らないので外れる。動かしたデータ（状態・行動 → 次の状態）を集めて学ぶと、だんだん本物に重なる
// 矢印キー 押す（さわらなければ自動で動く）/ スペース 想像を本物に合わせ直す / L 学習 止める ⇔ 再開 / R データとモデルを消してやり直し
// 本物の世界を人が式で書いたものが物理シミュレータ（シリーズ 73）。世界モデルは、それをデータから学ぶ
// ============================================

const SIM_DT = 0.05, PUSH = 2.5, DRAG = 0.8, SWIRL = 1.2;   // ★ 刻み [秒]・押す強さ・水の抵抗・渦の強さ
const SYNC_EVERY = 80, BUF_MAX = 4000, BATCH = 32, PER_FRAME = 4, LR = 3e-3;   // ★ 何歩ごとに合わせ直すか・データの最大数・学習の量
let realS, ghostS, wm, bufX = [], bufY = [], testSet = [], errHist = [], dataCount = 0, sinceSync = 0, learning = true, autoA = [0, 0], autoT = 0, trailR = [], trailG = [], driftHist = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  resetAll();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
// ---- 本物の世界：水槽の中の円盤。押す力 + 水の抵抗 + 場所で変わる渦（曲がった世界）+ 壁ではね返る
function swirlAt(x, y) { return [-SWIRL * Math.sin(2 * y), SWIRL * Math.sin(2 * x)]; }
function trueStep(s, a) {
  let ax = clampv(a[0], -1, 1), ay = clampv(a[1], -1, 1), w = swirlAt(s[0], s[1]);
  let vx = s[2] + SIM_DT * (PUSH * ax - DRAG * s[2] + w[0]), vy = s[3] + SIM_DT * (PUSH * ay - DRAG * s[3] + w[1]);
  let x = s[0] + SIM_DT * vx, y = s[1] + SIM_DT * vy;
  if (x < -1) { x = -2 - x; vx = -0.8 * vx; } if (x > 1) { x = 2 - x; vx = -0.8 * vx; }
  if (y < -1) { y = -2 - y; vy = -0.8 * vy; } if (y > 1) { y = 2 - y; vy = -0.8 * vy; }
  return [clampv(x, -1, 1), clampv(y, -1, 1), clampv(vx, -5, 5), clampv(vy, -5, 5)];
}
// ---- 頭の中のモデル：入力 (x, y, vx, vy, ax, ay) → 変化 Δs（10 倍して学ぶ）
function modelIn(s, a) { return Float64Array.from([s[0], s[1], s[2] / 2, s[3] / 2, a[0], a[1]]); }
function modelTarget(s, s2) { return Float64Array.from([10 * (s2[0] - s[0]), 10 * (s2[1] - s[1]), 10 * (s2[2] - s[2]), 10 * (s2[3] - s[3])]); }
function modelStep(net, s, a) {
  let d = mlpOut(net, modelIn(s, a));
  return [clampv(s[0] + d[0] / 10, -1.2, 1.2), clampv(s[1] + d[1] / 10, -1.2, 1.2), clampv(s[2] + d[2] / 10, -5, 5), clampv(s[3] + d[3] / 10, -5, 5)];
}
function makeTestSet(sd, n) {           // 学習には使わない確かめ用のデータ（壁から少しはなれた、ばらばらの場所と行動）
  seedRng(sd); let xs = [], ys = [];
  for (let k = 0; k < n; k++) { let s = [rndRange(-0.85, 0.85), rndRange(-0.85, 0.85), rndRange(-1, 1), rndRange(-1, 1)], a = [rndRange(-1, 1), rndRange(-1, 1)]; xs.push(modelIn(s, a)); ys.push(modelTarget(s, trueStep(s, a))); }
  return { xs, ys };
}
function resetAll() {
  seedRng(76); wm = mlpNew([6, 32, 4]); bufX = []; bufY = []; errHist = []; dataCount = 0; driftHist = [];
  testSet = makeTestSet(7600, 200); realS = [-0.5, -0.3, 0, 0]; syncGhost();
  errHist.push([0, mlpLoss(wm, testSet.xs, testSet.ys)]); seedRng(77);
}
function syncGhost() { ghostS = realS.slice(); sinceSync = 0; trailR = []; trailG = []; }
function currentAction() {              // 矢印キーがあればそれ、なければ自動（ときどき向きを変える）
  let a = [0, 0];
  if (keyIsDown(LEFT_ARROW)) a[0] -= 1; if (keyIsDown(RIGHT_ARROW)) a[0] += 1;
  if (keyIsDown(UP_ARROW)) a[1] += 1; if (keyIsDown(DOWN_ARROW)) a[1] -= 1;
  if (a[0] !== 0 || a[1] !== 0) return a;
  if (autoT-- <= 0) { autoA = [rndRange(-0.8, 0.8), rndRange(-0.8, 0.8)]; autoT = 30 + rndInt(40); }   // 自動：ときどき行き先を変え、そこへ向かって押す（少しゆらぎ）
  return [clampv(2 * (autoA[0] - realS[0]) - 0.6 * realS[2] + 0.4 * randn(), -1, 1), clampv(2 * (autoA[1] - realS[1]) - 0.6 * realS[3] + 0.4 * randn(), -1, 1)];
}

function draw() {
  tankBg();
  hudTitle('世界モデルとは：本物の世界と、頭の中のモデルに同じ行動を入れる', '矢印キー 押す（さわらなければ自動）　スペース 想像を本物に合わせ直す　L 学習 止める ⇔ 再開　R データとモデルを消してやり直し');
  // ---- 1 歩進める：本物とモデルに同じ行動
  let a = currentAction(), s2 = trueStep(realS, a);
  bufX.push(modelIn(realS, a)); bufY.push(modelTarget(realS, s2)); dataCount++; if (bufX.length > BUF_MAX) { bufX.shift(); bufY.shift(); }
  realS = s2; ghostS = modelStep(wm, ghostS, a); sinceSync++;
  trailR.push(realS.slice(0, 2)); trailG.push(ghostS.slice(0, 2));
  let drift = Math.hypot(realS[0] - ghostS[0], realS[1] - ghostS[1]);
  if (sinceSync >= SYNC_EVERY) { driftHist.push(drift); if (driftHist.length > 40) driftHist.shift(); syncGhost(); }
  // ---- 学習（1 コマに少しずつ）
  if (learning && bufX.length >= BATCH) {
    for (let k = 0; k < PER_FRAME; k++) mlpTrain(wm, bufX, bufY, randBatch(bufX.length, BATCH), LR);
  }
  if (frameCount % 30 === 0) { errHist.push([dataCount, mlpLoss(wm, testSet.xs, testSet.ys)]); if (errHist.length > 300) errHist.splice(1, 1); }
  // ---- 水槽
  let T = Math.min(560, height - 190, width - 560), ox = 40, oy = 110, vw = { x: ox, y: oy, s: T / 2 };
  drawTank(vw, T);
  let px = (v) => ox + (v[0] + 1) * vw.s, py = (v) => oy + (1 - v[1]) * vw.s;
  stroke(...GOLD, 120); strokeWeight(2); polyline(trailR.map((v) => [px(v), py(v)]));
  stroke(...CORAL, 150); strokeWeight(2); polyline(trailG.map((v) => [px(v), py(v)]));
  noStroke(); fill(...CORAL, 170); circle(px(ghostS), py(ghostS), 26); fill(...GOLD); circle(px(realS), py(realS), 26);
  noFill(); stroke(...INK, 90); strokeWeight(1); circle(ox + (autoA[0] + 1) * vw.s, oy + (1 - autoA[1]) * vw.s, 14);   // 自動運転の行き先
  stroke(...INK); strokeWeight(2); if (a[0] || a[1]) arrowLine(px(realS), py(realS), px(realS) + a[0] * 40, py(realS) - a[1] * 40, 8);
  note('金 = 本物の世界　さんご色 = モデルの想像（同じ行動を入れている）', ox, oy + T + 26, INK, 14);
  note('想像は ' + SYNC_EVERY + ' 歩ごとに本物の位置へ合わせ直す（あと ' + (SYNC_EVERY - sinceSync) + ' 歩）', ox, oy + T + 48, DIMC, 13);
  // ---- 右：誤差のグラフ
  let rx = ox + T + 70, gw = Math.max(260, width - rx - 50);
  let xmax = Math.max(2000, Math.ceil(dataCount / 1000) * 1000), g = { x: rx, y: 130, w: gw, h: 200, x0: 0, x1: xmax, y0: -4, y1: 1 };
  plotAxes(g, 'これまでに集めたデータの数', '1 歩先の予測誤差（log10、確かめ用の 200 個）', [0, xmax / 2, xmax], [-4, -3, -2, -1, 0, 1]);
  stroke(...AQUA); strokeWeight(2); polyline(errHist.map((p) => [gX(g, p[0]), gY(g, log10Safe(p[1]))]));
  let g2 = { x: rx, y: 400, w: gw, h: 140, x0: 0, x1: 39, y0: 0, y1: 1.5 };
  plotAxes(g2, '合わせ直した回（新しい順に右へ）', SYNC_EVERY + ' 歩想像したあとの、本物とのずれ [水槽の半分 = 1]', [], [0, 0.5, 1, 1.5]);
  for (let i = 0; i < driftHist.length; i++) { noStroke(); fill(...CORAL); let x = gX(g2, i), y = gY(g2, driftHist[i]); rect(x - 3, y, 6, g2.y + g2.h - y); }
  panelBox(rx, 590, gw, 130);
  note('データ ' + bufX.length + ' 個（最大 ' + BUF_MAX + '）　学習 ' + (learning ? 'ON' : 'OFF（L）') + '　いまの 1 歩誤差 ' + fmtN(errHist[errHist.length - 1][1], 4), rx + 16, 618, INK, 15);
  note('モデルの中身：入力 6 個（位置・速さ・行動）→ 隠れ 32 → 変化 4 個', rx + 16, 644, DIMC, 13);
  note('渦と壁のはね返りがあるので、まっすぐな式（01）ではうまく当たらない', rx + 16, 666, DIMC, 13);
  note('合っていれば、試す前に「こうしたら、こうなる」を頭の中で考えられる', rx + 16, 688, AQUA, 13);
  drawSelfTest();
}
function drawTank(vw, T) {
  noFill(); stroke(...LINEC); strokeWeight(2); rect(vw.x, vw.y, T, T, 6);
  stroke(...AQUA, 80); fill(...AQUA, 80); strokeWeight(1.5);                 // 渦の向き（矢印の場）
  for (let i = -0.8; i <= 0.81; i += 0.4) for (let j = -0.8; j <= 0.81; j += 0.4) {
    let w = swirlAt(i, j), x = vw.x + (i + 1) * vw.s, y = vw.y + (1 - j) * vw.s; arrowLine(x, y, x + w[0] * 22, y - w[1] * 22, 5);
  }
}
function keyPressed() {
  if (key === ' ') syncGhost();
  if (key === 'l' || key === 'L') learning = !learning;
  if (key === 'r' || key === 'R') resetAll();
  return false;
}

// やってみよう
// 1. L で学習を止めたまま動かすと、さんご色の想像はどこへ行く？ 学習を再開すると？
// 2. ずっと同じ角に押しつけてから（データがかたよる）、反対の角へ行くと想像は当たる？
// 3. SWIRL を 0 にすると（渦なし）、モデルは早く当たるようになる？
// 4. SYNC_EVERY を 200 にすると、ずれはどのくらい大きくなる？（03 で「予測を重ねるとずれる」を調べる）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let s = [0.3, -0.2, 0.5, 0.1], a = [1, -0.5], s1 = trueStep(s, a), s2 = trueStep(s, a);
  check('本物の世界：同じ状態と行動なら、いつも同じ次の状態', s1.every((v, i) => v === s2[i]));
  let w = swirlAt(0.3, -0.2), vx = 0.5 + SIM_DT * (PUSH * 1 - DRAG * 0.5 + w[0]);
  check('本物の世界：壁から遠いとき、速度の更新 = 式（押す力 − 抵抗 + 渦）', near(s1[2], vx, 1e-12) && near(s1[0], 0.3 + SIM_DT * vx, 1e-12));
  let far = trueStep([0.99, 0, 3, 0], [1, 0]);
  check('壁ではね返る：位置は水槽の中、速度は逆向き', far[0] <= 1 && far[2] < 0);
  seedRng(5); let net = mlpNew([6, 8, 4]), ts = makeTestSet(11, 6);
  check('モデルの逆伝播の勾配 = 中心差分（相対 1e-4）', mlpGradCheck(net, ts.xs, ts.ys) < 1e-4);
  let tr = makeTestSet(12, 300); seedRng(6); let net2 = mlpNew([6, 16, 4]), l0 = mlpLoss(net2, tr.xs, tr.ys);
  for (let k = 0; k < 300; k++) mlpTrain(net2, tr.xs, tr.ys, randBatch(tr.xs.length, 16), 3e-3);
  check('300 回学ぶと、損失が半分より小さくなる', mlpLoss(net2, tr.xs, tr.ys) < 0.5 * l0);
  let g1 = modelStep(net2, s, a);
  check('モデルの予測も、同じ入力なら同じ答え（くり返せる）', g1.every((v, i) => v === modelStep(net2, s, a)[i]));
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
