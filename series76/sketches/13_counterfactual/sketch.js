// ============================================
// 13 もしも ─ 同じ場面から「左に押したら」「押さなかったら」「右に押したら」の 3 つの未来を、世界モデルの中で同時に描く。1 つ選んで本物で確かめる
// 世界：でこぼこの坂を走る台車（坂の傾きで加速・まさつあり）。モデル：(位置, 速さ, 押す力) → 次の変化 の小さな MLP（隠れ 32）。ずっと学び続ける
// 3 本の「もしも」は同じ場面から始まり（まったく同じ点）、押し方だけがちがう。旗にいちばん近づく未来を選ぶ
// ← ↓ → 左に押す / 押さない / 右に押す を選ぶ（4 秒さわらなければ、モデルがいちばん良いと思ったものを自動で）/ スペース 場面を変える / R やり直し
// ============================================

const DT13 = 0.05, HZ13 = 50, PUSH = 1.6, GRAV = 3, FRIC = 0.4, TRAIN13 = 6000;   // ★ 刻み・何歩先まで描くか・押す力・重力・まさつ・学ぶ回数
const ACTS = [-1, 0, 1], ACT_NAMES = ['← 左に押す', '↓ 押さない', '→ 右に押す'];
function actCol(a) { return [AQUA, LILAC, CORAL][a]; }
let flagX = 0.8, net13, dataX13 = [], dataY13 = [], steps13 = 0, scene = null, phase = 'choose', waitT = 0, chosen = -1, runK = 0, branchM = [], branchT = [], score = [0, 0], lossHist13 = [], runNo = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  restart();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
// ---- 本物の世界：坂の高さ hgt(x)、傾き slope(x) = hgt'(x)
function hgt(x) { return 0.5 * x ** 4 + 0.12 * Math.sin(5 * x + 0.5) - 0.06 * x; }
function slope(x) { return 2 * x ** 3 + 0.6 * Math.cos(5 * x + 0.5) - 0.06; }
function trueStep(s, u) { let acc = PUSH * u - GRAV * slope(s[0]) - FRIC * s[1], v = s[1] + DT13 * acc; return [s[0] + DT13 * v, v]; }
// ---- モデル：入力 (x, v / 2, u) → 出力 ((x' − x) / DT / 2, (v' − v) / DT / 5)（だいたい −1〜1 にそろえる）
function mIn(s, u) { return Float64Array.from([s[0], s[1] / 2, u]); }
function modelStep(net, s, u) { let o = mlpOut(net, mIn(s, u)); return [s[0] + DT13 * 2 * o[0], s[1] + DT13 * 5 * o[1]]; }
function makeData13(n) { dataX13 = []; dataY13 = []; for (let k = 0; k < n; k++) { let s = [rndRange(-1.15, 1.15), rndRange(-2.4, 2.4)], u = ACTS[rndInt(3)], t = trueStep(s, u); dataX13.push(mIn(s, u)); dataY13.push(Float64Array.from([(t[0] - s[0]) / DT13 / 2, (t[1] - s[1]) / DT13 / 5])); } }
function branch(stepFn, s0, u, n) { let out = [s0.slice()], s = s0.slice(); for (let k = 0; k < n; k++) { s = stepFn(s, u); s = [clampv(s[0], -1.5, 1.5), clampv(s[1], -6, 6)]; out.push(s); } return out; }   // ★ 同じ s0 から、押し方 u をずっと続ける
function closest(tr) { return Math.min(...tr.map((s) => Math.abs(s[0] - flagX))); }
function newScene() {
  let s = [rndRange(-0.5, 0.5), rndRange(-0.8, 0.8)]; flagX = (rnd() < 0.5 ? -1 : 1) * rndRange(0.3, 0.85);   // 旗は毎回ちがう場所
  scene = s; phase = 'choose'; waitT = 0; chosen = -1; runK = 0;
  branchM = ACTS.map((u) => branch((q, a) => modelStep(net13, q, a), s, u, HZ13));
  branchT = ACTS.map((u) => branch(trueStep, s, u, HZ13));
}
function restart() { seedRng(76 + runNo++); net13 = mlpNew([3, 32, 2]); makeData13(4000); steps13 = 0; score = [0, 0]; lossHist13 = []; newScene(); }
function pick(k) {
  if (phase !== 'choose') return; chosen = k; phase = 'run'; runK = 0;
  branchM = ACTS.map((u) => branch((q, a) => modelStep(net13, q, a), scene, u, HZ13));   // 選んだ瞬間のモデルで描き直す
  let bestM = argMin(branchM.map(closest)), bestT = argMin(branchT.map(closest));
  score[1]++; if (bestM === bestT) score[0]++;
}

function draw() {
  tankBg();
  hudTitle('もしも：同じ場面から 3 つの未来を世界モデルで描いて、1 つ選び、本物で確かめる', '← ↓ → 左に押す / 押さない / 右に押す を選ぶ（4 秒で自動）　スペース 場面を変える　R やり直し');
  if (steps13 < TRAIN13) { for (let k = 0; k < 8; k++) { mlpTrain(net13, dataX13, dataY13, randBatch(dataX13.length, 32), 3e-3); steps13++; } if (frameCount % 15 === 0) { lossHist13.push(mlpLoss(net13, dataX13.slice(0, 300), dataY13.slice(0, 300))); } }
  if (phase === 'choose') {
    if (frameCount % 10 === 0) branchM = ACTS.map((u) => branch((q, a) => modelStep(net13, q, a), scene, u, HZ13));
    waitT++; if (waitT > 240) pick(argMin(branchM.map(closest)));
  } else if (phase === 'run') { runK = Math.min(HZ13, runK + 0.5); if (runK >= HZ13) { phase = 'done'; waitT = 0; } }
  else { waitT++; if (waitT > 120) newScene(); }
  // ---- 坂と台車
  let TW = Math.min(width - 460, 760), tx = 40, ty = 160, TH = 300, toS = (x) => { x = clampv(x, -1.2, 1.2); return [tx + (x + 1.2) / 2.4 * TW, ty + TH - 20 - (hgt(x) + 0.15) / 1.4 * (TH - 40)]; };
  noStroke(); fill(...PANEL); rect(tx, ty, TW, TH, 6);
  stroke(...DIMC); strokeWeight(3); noFill(); let pts = []; for (let x = -1.2; x <= 1.2001; x += 0.02) pts.push(toS(x)); polyline(pts);
  let fq = toS(flagX); stroke(...MINT); strokeWeight(2); line(fq[0], fq[1], fq[0], fq[1] - 50); noStroke(); fill(...MINT); triangle(fq[0], fq[1] - 50, fq[0] + 22, fq[1] - 43, fq[0], fq[1] - 36);
  let t = phase === 'choose' ? (frameCount % 100) / 100 * HZ13 : runK;
  for (let a = 0; a < 3; a++) {          // もしもの台車（モデルの予測）
    let tr = branchM[a], q = toS(tr[Math.floor(t)][0]), on = chosen < 0 || chosen === a;
    noStroke(); fill(...actCol(a), on ? 170 : 50); circle(q[0], q[1] - 10, 18);
    if (phase !== 'choose' && a === chosen) { let r = toS(branchT[a][Math.floor(t)][0]); fill(...GOLD); rect(r[0] - 14, r[1] - 22, 28, 16, 4); }
  }
  let sq0 = toS(scene[0]); noFill(); stroke(...INK); strokeWeight(2); circle(sq0[0], sq0[1] - 10, 26);
  note('白い輪 = いまの場面（3 本ともここから）　色の玉 = モデルの「もしも」　金の台車 = 本物', tx, ty + TH + 24, DIMC, 13);
  // ---- 位置のグラフ：3 本のもしも（実線 = モデル、点線 = 本物。本物は選んだあとに見せる）
  let g = { x: tx, y: ty + TH + 70, w: TW, h: Math.max(120, height - ty - TH - 140), x0: 0, x1: HZ13 * DT13, y0: -1.3, y1: 1.3 };
  plotAxes(g, '時間 [秒]', '台車の位置（緑の線 = 旗）', [0, 1, 2], [-1, 0, 1]);
  stroke(...MINT, 140); strokeWeight(1); line(g.x, gY(g, flagX), g.x + g.w, gY(g, flagX));
  let ts = branchM[0].map((_, k) => k * DT13);
  for (let a = 0; a < 3; a++) {
    drawCurve(g, branchM[a].map((s) => s[0]), actCol(a), a === chosen ? 4 : 2, ts);
    if (phase !== 'choose') { drawingContext.setLineDash([5, 5]); drawCurve(g, branchT[a].map((s) => s[0]), actCol(a), 1.5, ts); drawingContext.setLineDash([]); }
  }
  // ---- 右のパネル
  let rx = tx + TW + 30, pw = width - rx - 40;
  panelBox(rx, 160, pw, 300);
  note(phase === 'choose' ? 'どれを選ぶ？（' + Math.max(0, Math.ceil((240 - waitT) / 60)) + ' 秒で自動）' : phase === 'run' ? '本物で確かめ中…' : '結果', rx + 16, 190, INK, 16);
  for (let a = 0; a < 3; a++) {
    let y = 226 + a * 52, cm = closest(branchM[a]), ct = closest(branchT[a]);
    noStroke(); fill(...actCol(a)); circle(rx + 24, y - 5, 14);
    note(ACT_NAMES[a] + (a === chosen ? '　← 選んだ' : ''), rx + 40, y, a === chosen ? GOLD : INK, 14);
    note('旗までいちばん近く：モデル ' + fmtN(cm, 2) + (phase !== 'choose' ? '　本物 ' + fmtN(ct, 2) : '　本物 ？'), rx + 40, y + 20, DIMC, 13);
  }
  note('モデルの一番 = 本物の一番：' + score[0] + ' / ' + score[1] + ' 回', rx + 16, 400, score[1] && score[0] === score[1] ? MINT : INK, 14);
  note('学習 ' + Math.min(steps13, TRAIN13) + ' / ' + TRAIN13 + ' 回', rx + 16, 428, DIMC, 13);
  let g2 = { x: rx, y: 510, w: pw, h: 110, x0: 0, x1: Math.max(1, lossHist13.length - 1), y0: -5, y1: 0 };
  plotAxes(g2, '時間 →', 'モデルの損失（log10）', [], [-5, 0]);
  drawCurve(g2, lossHist13.map(log10Safe), GOLD, 2);
  drawSelfTest();
}
function keyPressed() {
  if (key === LEFT_ARROW) pick(0); if (key === DOWN_ARROW) pick(1); if (key === RIGHT_ARROW) pick(2);
  if (key === ' ') newScene();
  if (key === 'r' || key === 'R') restart();
  return false;
}

// やってみよう
// 1. 学び始め（モデルがまだ下手）のときに選ぶと、モデルの一番と本物の一番は合う？
// 2. 「押さない」のに旗に近づくのはどんな場面？（坂の勢い）
// 3. HZ13 を 100 にすると（遠い未来まで描く）、実線と点線のずれはどうなる？（03 を思い出そう）
// 4. 4 つ目の「もしも」（右に押してから左に押す）を足すには、branch をどう変える？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  check('坂の傾き slope = 高さ hgt の中心差分（1e-6）', [-1, -0.3, 0.2, 0.9].every((x) => near(slope(x), (hgt(x + 1e-5) - hgt(x - 1e-5)) / 2e-5, 1e-6)));
  seedRng(131); makeData13(300); let n1 = mlpNew([3, 5, 2]);
  check('モデルの逆伝播の勾配 = 中心差分（相対 1e-4）', mlpGradCheck(n1, dataX13.slice(0, 6), dataY13.slice(0, 6)) < 1e-4);
  let n2 = mlpNew([3, 32, 2]), l0 = mlpLoss(n2, dataX13, dataY13);
  for (let k = 0; k < 300; k++) mlpTrain(n2, dataX13, dataY13, randBatch(dataX13.length, 32), 3e-3);
  check('300 回学ぶと、損失が半分より小さくなる', mlpLoss(n2, dataX13, dataY13) < 0.5 * l0);
  let s0 = [-0.2, 0.3], bm = ACTS.map((u) => branch((q, a) => modelStep(n2, q, a), s0, u, 20)), bt = ACTS.map((u) => branch(trueStep, s0, u, 20));
  check('3 本のもしもは、まったく同じ場面から始まる（モデルも本物も）', [...bm, ...bt].every((tr) => tr[0][0] === s0[0] && tr[0][1] === s0[1]) && bm[0][1][0] !== bm[2][1][0]);
  let b1 = branch(trueStep, s0, 1, 20), b2 = branch(trueStep, s0, 1, 20);
  check('同じ押し方なら、同じ未来（くり返しても同じ）', b1.every((s, k) => s[0] === b2[k][0] && s[1] === b2[k][1]));
  check('本物：右に押し続けた未来は、左に押し続けた未来より右（20 歩後）', bt[2][20][0] > bt[0][20][0] + 0.1);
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
