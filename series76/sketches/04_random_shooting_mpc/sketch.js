// ============================================
// 04 頭の中で試す ─ ランダムシューティングのモデル予測制御（MPC）
// 毎コマ、「これから 12 歩の力の並べ方」をランダムに 64 通り作り、世界モデルの中で全部ためして、腕の先が目標に近いものをえらぶ
// いちばん良かった並べ方の「最初の 1 歩」だけを本物で実行し、次のコマでまた最初から考える（くり返し計画し直すので、ずれにも強い）
// 腕は重力のある縦の面で動く 2 関節。世界モデル = 小さな MLP（はじめにばらばらに動かしたデータから学ぶ。学び終わるまでは本物の式で計画）
// クリック 目標を置く / T 計画に使うモデル：学んだ MLP ⇔ 本物の式 / ↑↓ 候補の数 / ← → 先を読む歩数 / スペース 腕を乱す / R やり直し
// ============================================

const DT4 = 0.05, TQ = 8, DAMP4 = 1.5, GRAV4 = 3, L1 = 1.0, L2 = 0.8;   // ★ 刻み・モータの強さ・摩擦・重力・腕の長さ [m]
const NCAND_LIST = [8, 16, 32, 64, 128], HOR_LIST = [3, 6, 12, 20];        // ★ 候補の数・先を読む歩数
let ncIdx = 3, hIdx = 2, arm, goalP = [1.2, 0.6], useTrue = false, wm = null, dataX = [], dataY = [], trainSteps = 0, cands = [], bestIdx = 0, distHist = [], autoGoalT = 0, lastLoss = 0;
const TRAIN_MAX = 2500;                  // ★ 世界モデルを学ぶ回数（1 コマに 8 回）

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  restart();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
// ---- 本物の腕：s = [θ1, θ2, ω1, ω2]（θ1 は水平から、θ2 は 1 本目に対して）、a = [τ1, τ2]（−1〜1）
function gravTq(th1, th2) { let c1 = Math.cos(th1), c12 = Math.cos(th1 + th2); return [GRAV4 * (1.5 * c1 + 0.5 * c12), GRAV4 * 0.5 * c12]; }
function accTrue(s, a) { let gq = gravTq(s[0], s[1]); return [TQ * clampv(a[0], -1, 1) - DAMP4 * s[2] - gq[0], TQ * clampv(a[1], -1, 1) - DAMP4 * s[3] - gq[1]]; }
function integrate(s, acc) { let w1 = clampv(s[2] + DT4 * acc[0], -8, 8), w2 = clampv(s[3] + DT4 * acc[1], -8, 8); return [s[0] + DT4 * w1, s[1] + DT4 * w2, w1, w2]; }
function trueStep(s, a) { return integrate(s, accTrue(s, a)); }
// ---- 世界モデル：MLP が角加速度を予測（角度は速度を足すだけ）
function mFeat(s, a) { return Float64Array.from([Math.cos(s[0]), Math.sin(s[0]), Math.cos(s[0] + s[1]), Math.sin(s[0] + s[1]), s[2] / 4, s[3] / 4, a[0], a[1]]); }
function modelStep(s, a) { let o = mlpOut(wm, mFeat(s, a)); return integrate(s, [10 * o[0], 10 * o[1]]); }
function tip(s) { let x1 = L1 * Math.cos(s[0]), y1 = L1 * Math.sin(s[0]); return [x1 + L2 * Math.cos(s[0] + s[1]), y1 + L2 * Math.sin(s[0] + s[1])]; }
function makeData(n) {                  // ばらばらな姿勢・速さ・力で 1 歩ずつためした記録（赤ちゃんが手足を動かすように）
  let xs = [], ys = [];
  for (let k = 0; k < n; k++) { let s = [rndRange(-Math.PI, Math.PI), rndRange(-Math.PI, Math.PI), rndRange(-4, 4), rndRange(-4, 4)], a = [rndRange(-1, 1), rndRange(-1, 1)], acc = accTrue(s, a); xs.push(mFeat(s, a)); ys.push(Float64Array.from([acc[0] / 10, acc[1] / 10])); }
  return { xs, ys };
}
// ---- ★ ランダムシューティング：候補を作る → モデルの中で走らせる → 費用がいちばん小さいものの最初の 1 歩
function seqCost(stepFn, s0, seq, goal, keep) {
  let s = s0, c = 0, path = keep ? [tip(s0)] : null;
  for (let t = 0; t < seq.length; t++) { s = stepFn(s, seq[t]); let p = tip(s); c += (p[0] - goal[0]) ** 2 + (p[1] - goal[1]) ** 2 + 0.01 * (seq[t][0] ** 2 + seq[t][1] ** 2); if (keep) path.push(p); }
  return { c, path };
}
function shoot(stepFn, s0, goal, nc, hor, keep) {
  let out = [], best = 0;
  for (let k = 0; k < nc; k++) {
    let seq = []; for (let t = 0; t < hor; t++) seq.push([rndRange(-1, 1), rndRange(-1, 1)]);
    let r = seqCost(stepFn, s0, seq, goal, keep); out.push({ seq, c: r.c, path: r.path }); if (r.c < out[best].c) best = k;
  }
  return { out, best };
}
function restart() {
  seedRng(76); arm = [-Math.PI / 2, 0, 0, 0]; let d = makeData(3000); dataX = d.xs; dataY = d.ys;
  wm = mlpNew([8, 32, 2]); trainSteps = 0; distHist = []; useTrue = false;
}

function draw() {
  tankBg();
  hudTitle('頭の中で試す：64 通りの未来を世界モデルの中でためし、いちばん良い最初の 1 歩だけ実行する', 'クリック 目標を置く　T 計画のモデル：学んだ MLP ⇔ 本物の式　↑↓ 候補の数　← → 先を読む歩数　スペース 腕を乱す　R やり直し');
  if (trainSteps < TRAIN_MAX) for (let k = 0; k < 8; k++) { mlpTrain(wm, dataX, dataY, randBatch(dataX.length, 32), 3e-3); trainSteps++; }
  if (frameCount % 30 === 1) lastLoss = mlpLoss(wm, dataX.slice(0, 300), dataY.slice(0, 300));
  let ready = trainSteps >= 600, planTrue = useTrue || !ready;   // 600 回学ぶまでは本物の式で計画
  if (--autoGoalT < 0) { autoGoalT = 300; let r = rndRange(0.6, 1.7), a = rndRange(-0.4, Math.PI + 0.4); goalP = [r * Math.cos(a), r * Math.sin(a)]; }   // 5 秒ごとに目標を動かす（クリックでも置ける）
  let nc = NCAND_LIST[ncIdx], hor = HOR_LIST[hIdx], res = shoot(planTrue ? trueStep : modelStep, arm, goalP, nc, hor, true);
  cands = res.out; bestIdx = res.best;
  arm = trueStep(arm, cands[bestIdx].seq[0]);   // 最初の 1 歩だけ本物で
  let p = tip(arm), dist = Math.hypot(p[0] - goalP[0], p[1] - goalP[1]); distHist.push(dist); if (distHist.length > 400) distHist.shift();
  // ---- 腕と候補
  let cx = Math.min(420, width * 0.33), cy = 430, sc = 150, toS = (q) => [cx + q[0] * sc, cy - q[1] * sc];
  noFill(); stroke(...LINEC); strokeWeight(1); circle(cx, cy, 2 * (L1 + L2) * sc);
  for (let k = 0; k < cands.length; k++) { if (k === bestIdx) continue; stroke(...AQUA, 50); strokeWeight(1); polyline(cands[k].path.map(toS)); }
  stroke(...GOLD); strokeWeight(3); polyline(cands[bestIdx].path.map(toS));
  let e1 = [L1 * Math.cos(arm[0]), L1 * Math.sin(arm[0])], P0 = toS([0, 0]), P1 = toS(e1), P2 = toS(p);
  stroke(...INK); strokeWeight(10); line(P0[0], P0[1], P1[0], P1[1]); strokeWeight(7); line(P1[0], P1[1], P2[0], P2[1]);
  noStroke(); fill(...DIMC); circle(P0[0], P0[1], 18); fill(...INK); circle(P1[0], P1[1], 12); fill(...GOLD); circle(P2[0], P2[1], 14);
  let gp = toS(goalP); noFill(); stroke(...CORAL); strokeWeight(3); circle(gp[0], gp[1], 30); line(gp[0] - 8, gp[1], gp[0] + 8, gp[1]); line(gp[0], gp[1] - 8, gp[0], gp[1] + 8);
  note('水色 = 頭の中でためした ' + nc + ' 通りの未来（腕の先の通り道）　金 = えらんだ未来', 40, height - 60, INK, 14);
  note('重力が下向きにかかるので、何もしないと腕は垂れる', 40, height - 38, DIMC, 13);
  // ---- 右のパネル
  let rx = cx + (L1 + L2) * sc + 60, gw = Math.max(260, width - rx - 40);
  panelBox(rx, 110, gw, 230);
  note('計画に使うモデル：' + (planTrue ? (ready ? '本物の式（T）' : '本物の式（MLP は学習中）') : '学んだ MLP（T）'), rx + 16, 140, planTrue ? INK : GOLD, 16);
  note('MLP の学習 ' + Math.min(trainSteps, TRAIN_MAX) + ' / ' + TRAIN_MAX + ' 回　損失 ' + lastLoss.toExponential(2), rx + 16, 168, DIMC, 13);
  note('候補 ' + nc + ' 通り（↑↓）× 先読み ' + hor + ' 歩（← →）= 毎コマ ' + nc * hor + ' 回の予測', rx + 16, 196, INK, 14);
  note('えらんだ未来の費用 ' + fmtN(cands[bestIdx].c, 3) + '（距離² の合計 + 力の大きさ）', rx + 16, 222, DIMC, 13);
  note('目標までの距離 ' + fmtN(dist, 3) + ' m', rx + 16, 250, dist < 0.1 ? MINT : INK, 15);
  note('ランダムに作るだけなので、候補が少ないとふらつく。', rx + 16, 280, DIMC, 13);
  note('先読みが短いと、重力に負けたり遠回りしたりする', rx + 16, 300, DIMC, 13);
  let g = { x: rx, y: 400, w: gw, h: 160, x0: 0, x1: 399, y0: 0, y1: 2 };
  plotAxes(g, '時間 →（目標は 5 秒ごとに動く）', '腕の先と目標の距離 [m]', [], [0, 1, 2]);
  drawCurve(g, distHist, GOLD, 2);
  drawSelfTest();
}
function mousePressed() { if (mouseY > 100) { let cx = Math.min(420, width * 0.33), q = [(mouseX - cx) / 150, (430 - mouseY) / 150], r = Math.hypot(q[0], q[1]); if (r > 0.05) { let k = Math.min(1, (L1 + L2 - 0.02) / r); goalP = [q[0] * k, q[1] * k]; autoGoalT = 600; } } }
function keyPressed() {
  if (key === 't' || key === 'T') useTrue = !useTrue;
  if (key === UP_ARROW || key === DOWN_ARROW) ncIdx = clampv(ncIdx + (key === UP_ARROW ? 1 : -1), 0, NCAND_LIST.length - 1);
  if (key === LEFT_ARROW || key === RIGHT_ARROW) hIdx = clampv(hIdx + (key === RIGHT_ARROW ? 1 : -1), 0, HOR_LIST.length - 1);
  if (key === ' ') arm = [arm[0] + rndRange(-1.5, 1.5), arm[1] + rndRange(-1.5, 1.5), rndRange(-4, 4), rndRange(-4, 4)];
  if (key === 'r' || key === 'R') { ncIdx = 3; hIdx = 2; restart(); }
  return false;
}

// やってみよう
// 1. 候補を 8 通りにすると、腕の動きはどう変わる？ 128 通りでは？
// 2. 先読みを 3 歩にすると、目標が上にあるとき届く？（重力に勝つには先を読む必要がある）
// 3. T で本物の式と学んだ MLP をくらべよう。ちがいは見える？
// 4. GRAV4 を 6 にすると、計画はどうなる？（MLP は学び直しが必要：R）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let s = [0.3, -0.4, 1, -2], a = [0.5, -1], acc = accTrue(s, a), gq = gravTq(0.3, -0.4);
  check('本物の腕の角加速度 = 力 − 摩擦 − 重力（式どおり）', near(acc[0], TQ * 0.5 - DAMP4 * 1 - gq[0], 1e-12) && near(acc[1], -TQ + DAMP4 * 2 - gq[1], 1e-12));
  let t0 = tip([0, 0, 0, 0]), t1 = tip([Math.PI / 2, 0, 0, 0]);
  check('腕の先の位置：まっすぐ水平なら (1.8, 0)、真上なら (0, 1.8)', near(t0[0], 1.8, 1e-12) && near(t0[1], 0, 1e-12) && near(t1[0], 0, 1e-12) && near(t1[1], 1.8, 1e-12));
  seedRng(41); let st = [-Math.PI / 2, 0, 0, 0], goal = [1.2, 0.6];
  for (let n = 0; n < 50; n++) { let r = shoot(trueStep, st, goal, 64, 12, false); st = trueStep(st, r.out[r.best].seq[0]); }
  let pe = tip(st);
  check('本物の式でのランダムシューティング：50 歩で目標から 0.2 m 以内に届く', Math.hypot(pe[0] - goal[0], pe[1] - goal[1]) < 0.2);
  let z = [[0, 0], [0, 0]], c = seqCost(trueStep, [0, 0, 0, 0], z, [0, 0], false).c, s1 = trueStep([0, 0, 0, 0], [0, 0]), s2 = trueStep(s1, [0, 0]);
  check('費用の計算 = 2 歩ぶんの（距離²）の合計（手で計算）', near(c, tip(s1)[0] ** 2 + tip(s1)[1] ** 2 + tip(s2)[0] ** 2 + tip(s2)[1] ** 2, 1e-12));
  seedRng(42); let d = makeData(400), net = mlpNew([8, 6, 2]);
  check('世界モデルの逆伝播の勾配 = 中心差分（相対 1e-4）', mlpGradCheck(net, d.xs.slice(0, 6), d.ys.slice(0, 6)) < 1e-4);
  let n2 = mlpNew([8, 16, 2]), l0 = mlpLoss(n2, d.xs, d.ys); for (let k = 0; k < 300; k++) mlpTrain(n2, d.xs, d.ys, randBatch(400, 16), 3e-3);
  check('300 回学ぶと、世界モデルの損失が半分より小さくなる', mlpLoss(n2, d.xs, d.ys) < 0.5 * l0);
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
