// ============================================
// 02 DAgger ─ 学んだ方策で走ってみて、そのとき訪れた状態に、お手本（専門家）が「ここではこう切る」と正解のハンドルを付け足す。
// データを足して学び直す、をくり返す（データ集めを方策に任せる → お手本に無い状態が埋まっていく）。
// くらべる相手：同じ数の（観測, 行動）を、お手本がふつうに走って集めただけの行動クローニング。
// ラウンドごとに、ゆらぎ入りで 8 回走らせて 1 周できた割合をグラフに。
// スペース 一時停止 / F 速さ / R やり直す
// ============================================

const ROUNDS = 8;                         // ★ DAgger のラウンド数
const TRAIN_PER_ROUND = 1200, STEPS_PER_FRAME = 15;   // ★ 1 ラウンドに学ぶ回数（ネット 2 つぶん）と 1 フレームの回数
const EVAL_RUNS = 8, EVAL_NOISE = 0.1;    // ★ 成功率を測る回数とハンドルのゆらぎ
let trk, view, dgX = [], dgY = [], bcX = [], bcY = [], netD, optD, netB, optB;
let phase = 'train', roundNo = 0, trainLeft = 0, runCarD = null, runPts = [], newPts = [], labelTimer = 0;
let rateD = [], rateB = [], sizes = [], paused = false, fast = false, seedNo = 1, demoPaths = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  trk = makeTrack(400); restart();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart() {
  seedRng(7420 + seedNo); dgX = []; dgY = []; bcX = []; bcY = []; demoPaths = [];
  collectDemos(trk, 1, 0, carGps, dgX, dgY, demoPaths);           // ラウンド 0：お手本 1 周（どちらも同じ）
  bcX = dgX.slice(); bcY = dgY.slice();
  netD = makeNet([4, 32, 32, 1]); optD = makeAdam(netD); netB = makeNet([4, 32, 32, 1]); optB = makeAdam(netB);
  roundNo = 0; rateD = []; rateB = []; sizes = []; runPts = []; newPts = []; phase = 'train'; trainLeft = TRAIN_PER_ROUND * 2;
}
// ★ DAgger の 1 ラウンド：方策で走って訪れた状態を集める（コースアウトしたらその場から立て直して続ける）
function startRun() { seedRng(7429 + roundNo * 13 + seedNo); runCarD = newCar(trk, rndInt(0, trk.n - 1), 0, 0); runPts = []; newPts = []; phase = 'run'; }
function runStep() {
  let o = carGps(runCarD);
  newPts.push({ x: runCarD.x, y: runCarD.y, obs: o, label: expertU(trk, runCarD) });   // ★ お手本が正解を付ける（実際に切るのは方策）
  carStep(trk, runCarD, netOut(netD, o)[0] + 0.1 * randn()); runPts.push([runCarD.x, runCarD.y]);
  if (runCarD.crashed) { let i = runCarD.i; runCarD = newCar(trk, i, 0, 0); }
  return newPts.length >= lapSteps(trk);
}
function aggregate() {                  // ★ 古いデータは捨てずに、全部をためる（Dataset Aggregation）
  for (let p of newPts) { dgX.push(p.obs); dgY.push([p.label]); }
  seedRng(7431 + roundNo + seedNo * 7);
  while (bcX.length < dgX.length) collectDemos(trk, 1, 0, carGps, bcX, bcY);   // くらべる相手：同じ数だけお手本の走りを足す
  bcX.length = dgX.length; bcY.length = dgY.length;
}
function successRate(nt) {
  seedRng(4242); let ok = 0;
  for (let k = 0; k < EVAL_RUNS; k++) if (rollout(trk, (c) => netOut(nt, carGps(c))[0], { i: k * 50, d: 0, psi: 0 }, lapSteps(trk), EVAL_NOISE).ok) ok++;
  return ok / EVAL_RUNS;
}

function draw() {
  background(...BG);
  let reps = fast ? 4 : 1;
  for (let rp = 0; rp < reps && !paused; rp++) {
    if (phase === 'train') {
      seedRng(7433 + trainLeft + roundNo * 9999);
      for (let k = 0; k < STEPS_PER_FRAME && trainLeft > 0; k++) { fitStep(netD, optD, dgX, dgY, 32, 0.003); fitStep(netB, optB, bcX, bcY, 32, 0.003); trainLeft -= 2; }
      if (trainLeft <= 0) { rateD.push(successRate(netD)); rateB.push(successRate(netB)); sizes.push(dgX.length); phase = roundNo < ROUNDS ? 'ready' : 'done'; }
    } else if (phase === 'ready') startRun();
    else if (phase === 'run') { for (let k = 0; k < 4; k++) if (runStep()) { phase = 'label'; labelTimer = 40; break; } }
    else if (phase === 'label') { if (--labelTimer <= 0) { aggregate(); roundNo++; phase = 'train'; trainLeft = TRAIN_PER_ROUND * 2; } }
  }
  let msg = { train: 'ネットを学習中', ready: '', run: '方策で走って、訪れた状態を集めている', label: 'お手本が正解のハンドルを付けた（短い線）', done: '終わり（R でやり直し）' }[phase];
  hudTitle('DAgger：方策が訪れた状態に、お手本が正解を付け足す', 'スペース 一時停止　F 速さ ' + (fast ? '×4' : '×1') + '　R やり直す　　ラウンド ' + roundNo + ' / ' + ROUNDS + '：' + msg);
  let tw = Math.min(width * 0.52, 700); view = trkFit(trk, 20, 96, tw, height - 130);
  drawTrack(trk, view);
  for (let p of demoPaths) drawPathW(view, p, CHALK, 2, 120);
  // これまでに集めた状態（DAgger のデータ）
  noStroke(); fill(SKY[0], SKY[1], SKY[2], 90);
  for (let n = 0; n < dgX.length; n += 2) circle(scrX(view, dgX[n][0] * 4), scrY(view, dgX[n][1] * 3), 3);
  if (phase === 'run' || phase === 'label') {
    drawPathW(view, runPts, PINK, 2);
    if (phase === 'label') {             // 正解のハンドルを短い線で：向き = 曲がりたい方向
      stroke(...CHALK); strokeWeight(1.5);
      for (let n = 0; n < newPts.length; n += 4) { let p = newPts[n], th = Math.atan2(p.obs[3], p.obs[2]) + p.label * 0.6, x = scrX(view, p.x), y = scrY(view, p.y); line(x, y, x + 12 * Math.cos(th), y - 12 * Math.sin(th)); }
    }
    if (runCarD) drawCar(view, runCarD, PINK);
  }
  note('黄 = 最初のお手本 1 周　水色の点 = DAgger がためた状態（' + dgX.length + ' 個）　桃 = いまの方策の走り', 30, height - 18, INK, 14);
  // ---- 成功率のグラフ
  let px = 20 + tw + 50, pw = width - px - 40;
  let g = { x: px + 30, y: 130, w: pw - 30, h: Math.min(280, height * 0.38), x0: 0, x1: ROUNDS, y0: 0, y1: 1 };
  plotAxes(g, 'ラウンド', '1 周できた割合（' + EVAL_RUNS + ' 回、ゆらぎ ' + EVAL_NOISE + '）', [0, 2, 4, 6, 8], [0, 0.5, 1]);
  drawCurve(g, rateB, CHALK, 3); drawCurve(g, rateD, PINK, 3);
  noStroke();
  for (let r = 0; r < rateD.length; r++) { fill(...CHALK); circle(gX(g, r), gY(g, rateB[r]) + 3, 9); fill(...PINK); circle(gX(g, r), gY(g, rateD[r]) - 3, 9); }
  legend(g.x + 10, g.y + g.h + 50, [[PINK, 'DAgger（方策が集めた状態 + お手本の正解）'], [CHALK, '行動クローニング（同じ数をお手本の走りで）']]);
  let ty = g.y + g.h + 110;
  note('ラウンド　データの数　DAgger　クローニング', g.x, ty, DIMC, 13);
  for (let r = 0; r < rateD.length && ty + 22 * (r + 1) < height - 40; r++) note('  ' + r + '　　　' + sizes[r] + '　　　' + Math.round(rateD[r] * 100) + '%　　' + Math.round(rateB[r] * 100) + '%', g.x, ty + 22 * (r + 1), INK, 13);
  drawSelfTest();
}

function keyPressed() {
  if (key === ' ') paused = !paused;
  if (key === 'f' || key === 'F') fast = !fast;
  if (key === 'r' || key === 'R') { seedNo++; restart(); }
  return false;
}

// やってみよう
// 1. 水色の点（DAgger のデータ）は、ラウンドが進むとコースのどこに増える？ お手本の黄色の線とくらべよう
// 2. EVAL_NOISE を 0.3 にすると、2 つの差は大きくなる？
// 3. runStep で「実際に切るハンドル」をお手本にすると（= ふつうのクローニング）どうなる？
// 4. 本物のロボットでは、お手本の人がいつも横で正解を言えるとは限らない。どんな工夫がいる？（13 の人の介入へ）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(7402);
  let tk = makeTrack(400), X = [], Y = [];
  collectDemos(tk, 1, 0, carGps, X, Y);
  let nt = makeNet([4, 8, 8, 1]), op = makeAdam(nt);
  for (let k = 0; k < 100; k++) fitStep(nt, op, X, Y, 32, 0.003);
  let okGrow = true, okLabel = true, okKeep = true, sizesT = [X.length];
  for (let r = 0; r < 2; r++) {
    let car = newCar(tk, rndInt(0, 399), 0, 0), add = [], firstObs = X[0];
    for (let t = 0; t < 60; t++) { let o = carGps(car); add.push([o, expertU(tk, car)]); carStep(tk, car, netOut(nt, o)[0]); if (car.crashed) car = newCar(tk, car.i, 0, 0); }
    let before = X.length;
    for (let [o, u] of add) { X.push(o); Y.push([u]); }
    if (X.length !== before + add.length) okGrow = false;
    if (X[0] !== firstObs) okKeep = false;
    for (let k = before; k < X.length; k++) { let ang = Math.atan2(X[k][3], X[k][2]), cx = { x: X[k][0] * 4, y: X[k][1] * 3, th: ang }; let L = trkLocate(tk, cx.x, cx.y); cx.i = L.i; cx.d = L.d; if (!near(expertU(tk, cx), Y[k][0], 1e-9)) okLabel = false; }
    sizesT.push(X.length);
    for (let k = 0; k < 40; k++) fitStep(nt, op, X, Y, 32, 0.003);
  }
  check('DAgger のデータは 1 ラウンドでちょうど「付け足した状態の数」だけ増える（' + sizesT.join(' → ') + '）', okGrow && sizesT[1] - sizesT[0] === 60 && sizesT[2] - sizesT[1] === 60);
  check('古いデータは捨てない（最初の例がそのまま残る）', okKeep);
  check('付け足した正解 = その状態でのお手本の行動（観測から状態を戻して計算し直しても同じ）', okLabel);
  let idx = [0, 100, 300, 350], r = mseLossGrad(nt, X, Y, idx), err = gradCheck(nt, () => mseLossGrad(nt, X, Y, idx).loss, r.grads, 6);
  check('ネットの勾配 = 差分の勾配（相対誤差 ' + err.toExponential(1) + '）', err < 1e-4);
  let allOk = true; seedRng(4242);
  for (let k = 0; k < EVAL_RUNS; k++) if (!rollout(tk, (c) => expertU(tk, c), { i: k * 50, d: 0, psi: 0 }, lapSteps(tk), EVAL_NOISE).ok) allOk = false;
  check('ものさしの確認：お手本そのものなら、同じ測り方で ' + EVAL_RUNS + ' 回とも 1 周できる', allOk);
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function noNaN(v) { return Array.isArray(v) || ArrayBuffer.isView(v) ? Array.from(v).every(noNaN) : !(typeof v === 'number' && v !== v); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? LEAF : [255, 90, 90])); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
