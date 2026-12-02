// ============================================
// 04 右から避けても左から避けてもよい ─ 障害物の右からも左からも避けるお手本（ポテンシャル場の計画、回る向きは毎回くじ）。
// 平均二乗誤差の回帰（水色）は「同じ場所での行動の平均」を学ぶので、右と左の平均 = まっすぐ → ぶつかる。
// 混合密度ネットワーク（MDN、桃）は行動の「分布」を K 個の正規分布の重ね合わせで出すので、2 つの道を両方表せる。
// 正規分布の混合を EM で当てはめる話はシリーズ 61 の 08、拡散モデル・フローで行動を作る方策はシリーズ 75 で。
// マウス 調べる場所 / スペース 新しく走らせる / ↑↓ 山の数 K / R 種を変える
// ============================================

const NDEMO = 30, NRUN = 8;               // ★ お手本の本数と、走らせる台数
const TRAIN_STEPS = 2000, STEPS_PER_FRAME = 8;   // ★ 学習の回数（それぞれ）と 1 フレームの回数
let nMix = 3;                                // ★ 混合の山の数
let demoX = [], demoY = [], demoPaths = [], netS, optS, netM, optM, stepsDone = 0, lossS = [], lossM = [], accS = 0, accM = 0;
let runsS = [], runsM = [], seedNo = 1, fx = 0, fy = 0, fs = 1, okS = 0, okM = 0, triesN = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  rebuild();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function obsOf(x, y) { return [x * 2, y * 2 - 1]; }   // 観測：位置（−1〜1 に）
function rebuild() {
  seedRng(7440 + seedNo * 13); demoX = []; demoY = []; demoPaths = [];
  for (let d = 0; d < NDEMO; d++) {
    let side = rnd() < 0.5 ? 1 : -1, x0 = (rnd() - 0.5) * 0.2, r = fieldRun((p) => fieldPhi(p.x, p.y, side), x0, 200);
    for (let q of r.path.slice(0, -1)) { demoX.push(obsOf(q[0], q[1])); demoY.push([fieldPhi(q[0], q[1], side)]); }
    demoPaths.push({ path: r.path, side });
  }
  netS = makeNet([2, 24, 24, 1]); optS = makeAdam(netS); netM = makeMdn([2, 24, 24], nMix); optM = makeAdam(netM);
  stepsDone = 0; lossS = []; lossM = []; accS = 0; accM = 0; okS = 0; okM = 0; triesN = 0; runsS = []; runsM = [];
}
function mseU(p) { return netOut(netS, obsOf(p.x, p.y))[0]; }
function newRuns() {                     // 同じスタート位置から、回帰と MDN を NRUN 台ずつ
  runsS = []; runsM = [];
  for (let k = 0; k < NRUN; k++) { let x0 = (rnd() - 0.5) * 0.2; runsS.push({ p: { x: x0, y: 0, hit: false }, path: [[x0, 0]] }); runsM.push({ p: { x: x0, y: 0, hit: false }, path: [[x0, 0]], comp: -1 }); }
  triesN += NRUN;
}
// ★ MDN の方策：山を 1 つくじで選び、その平均の向きへ進む（選んだ山の重みが小さくなったら選び直す）
function mdnU(run) {
  let pp = mdnParts(netOut(netM, obsOf(run.p.x, run.p.y)), nMix);
  if (run.comp < 0 || pp.pi[run.comp] < 0.2) run.comp = mdnSample(pp);
  return pp.mu[run.comp];
}
function stepRuns() {
  for (let rs of [runsS, runsM]) for (let r of rs) {
    if (r.p.hit || r.p.y >= GOAL_Y) continue;
    fieldStep(r.p, rs === runsS ? mseU(r.p) : mdnU(r)); r.path.push([r.p.x, r.p.y]);
    if (r.p.y >= GOAL_Y && !r.p.hit) { if (rs === runsS) okS++; else okM++; }
  }
}
function toX(x) { return fx + (x + 0.5) * fs; }
function toY(y) { return fy + (1 - y) * fs; }

function draw() {
  background(...BG);
  let training = stepsDone < TRAIN_STEPS;
  if (training) {
    seedRng(7449 + stepsDone);
    for (let k = 0; k < STEPS_PER_FRAME; k++) {
      accS += fitStep(netS, optS, demoX, demoY, 32, 0.003);
      let r = mdnLossGrad(netM, nMix, demoX, demoY, pickBatch(demoX.length, 32)); adamStep(netM, optM, r.grads, 0.003); accM += r.loss;
      if (++stepsDone % 25 === 0) { lossS.push(accS / 25); lossM.push(accM / 25); accS = 0; accM = 0; }
    }
    if (!training || stepsDone >= TRAIN_STEPS) newRuns();
  } else {
    for (let k = 0; k < 3; k++) stepRuns();
    if ([...runsS, ...runsM].every((r) => r.p.hit || r.p.y >= GOAL_Y) && frameCount % 40 === 0) newRuns();
  }
  hudTitle('右から避けても左から避けてもよい：平均をとるとぶつかる', 'マウス 調べる場所　スペース 新しく走らせる　↑↓ 山の数 K = ' + nMix + '　R 種を変える　（学習 ' + stepsDone + ' / ' + TRAIN_STEPS + '）');
  // ---- 場
  fs = Math.min(height - 150, width * 0.42); fx = 40; fy = 100;
  noStroke(); fill(...PANEL); rect(fx, fy, fs, fs, 6);
  stroke(...LEAF); strokeWeight(3); line(fx, toY(GOAL_Y), fx + fs, toY(GOAL_Y));
  noStroke(); fill(90, 70, 70); circle(toX(OB_X), toY(OB_Y), 2 * OB_R * fs); fill(...INK); textAlign(CENTER, CENTER); textSize(13); text('障害物', toX(OB_X), toY(OB_Y));
  for (let d of demoPaths) { stroke(...(d.side > 0 ? CHALK : ORNG), 110); strokeWeight(1.5); polyline(d.path.map((q) => [toX(q[0]), toY(q[1])])); }
  for (let r of runsS) { stroke(...SKY); strokeWeight(2.5); polyline(r.path.map((q) => [toX(q[0]), toY(q[1])])); if (r.p.hit) { noStroke(); fill(255, 90, 90); circle(toX(r.p.x), toY(r.p.y), 9); } }
  for (let r of runsM) { stroke(...PINK); strokeWeight(2.5); polyline(r.path.map((q) => [toX(q[0]), toY(q[1])])); if (r.p.hit) { noStroke(); fill(255, 90, 90); circle(toX(r.p.x), toY(r.p.y), 9); } }
  legend(fx, fy + fs + 22, [[CHALK, 'お手本（右回り）・橙 = 左回り'], [SKY, '平均二乗誤差の回帰'], [PINK, '混合密度ネットワーク（K = ' + nMix + '）']]);
  // ---- 調べる場所での行動の分布
  let qx = 0, qy = 0.32;
  if (mouseX > fx && mouseX < fx + fs && mouseY > fy && mouseY < fy + fs) { qx = (mouseX - fx) / fs - 0.5; qy = 1 - (mouseY - fy) / fs; }
  noFill(); stroke(...INK); strokeWeight(2); circle(toX(qx), toY(qy), 0.1 * fs);
  let px = fx + fs + 60, pw = width - px - 40;
  let g = { x: px + 20, y: 130, w: pw - 20, h: Math.min(230, height * 0.3), x0: -PHI_MAX, x1: PHI_MAX, y0: 0, y1: 1 };
  let pp = mdnParts(netOut(netM, obsOf(qx, qy)), nMix), dens = [], xs = [], hist = new Array(26).fill(0), mx = 0;
  for (let i = 0; i <= 120; i++) { let a = -PHI_MAX + (2 * PHI_MAX * i) / 120, v = 0; for (let k = 0; k < nMix; k++) v += (pp.pi[k] * Math.exp(-0.5 * ((a - pp.mu[k]) / pp.sg[k]) ** 2)) / (pp.sg[k] * Math.sqrt(2 * Math.PI)); dens.push(v); xs.push(a); mx = Math.max(mx, v); }
  for (let n = 0; n < demoX.length; n++) if (Math.hypot(demoX[n][0] / 2 - qx, (demoX[n][1] + 1) / 2 - qy) < 0.05) hist[clampv(Math.floor(((demoY[n][0] + PHI_MAX) / (2 * PHI_MAX)) * 26), 0, 25)]++;
  let hm = Math.max(1, ...hist); g.y1 = 1;
  plotAxes(g, '向き φ（左 ← 0 → 右）', '丸の中での行動：お手本の数（棒）・MDN の分布（桃）・回帰の答え（水色）', [-1, 0, 1], []);
  noStroke(); fill(CHALK[0], CHALK[1], CHALK[2], 120);
  for (let b = 0; b < 26; b++) { let h = (hist[b] / hm) * g.h * 0.9; rect(g.x + (b / 26) * g.w + 1, g.y + g.h - h, g.w / 26 - 2, h); }
  drawCurve(g, dens.map((v) => (mx > 0 ? (0.9 * v) / mx : 0)), PINK, 3, 0, xs);
  let ms = netOut(netS, obsOf(qx, qy))[0]; stroke(...SKY); strokeWeight(3); line(gX(g, ms), g.y, gX(g, ms), g.y + g.h);
  let ty = g.y + g.h + 56;
  note('MDN の山：' + pp.pi.map((w, k) => 'π=' + fmtN(w, 2) + ' μ=' + fmtN(pp.mu[k], 2)).join('　'), g.x, ty, PINK, 13);
  note('回帰の答え φ = ' + fmtN(ms, 2) + '（右と左の平均に近い）', g.x, ty + 22, SKY, 13);
  // ---- 学習曲線と成績
  let h = { x: px + 20, y: ty + 70, w: (pw - 20) * 0.55, h: Math.max(80, height - ty - 150), x0: 0, x1: TRAIN_STEPS / 25, y0: -2, y1: 1 };
  plotAxes(h, '学習（× 25）', '損失（回帰は log10、MDN は負の対数尤度 ÷ 2）', [0, 40, 80], [-2, -1, 0, 1]);
  drawCurve(h, lossS.map(log10s), SKY, 2); drawCurve(h, lossM.map((v) => v / 2), PINK, 2);
  let sx = h.x + h.w + 30;
  note('上に着いた台数', sx, h.y + 14, INK, 14);
  note('回帰　 ' + okS + ' / ' + triesN, sx, h.y + 40, SKY, 15); note('MDN　 ' + okM + ' / ' + triesN, sx, h.y + 64, PINK, 15);
  if (training) note('学習中…', sx, h.y + 96, CHALK, 14);
  drawSelfTest();
}

function keyPressed() {
  if (key === ' ' && stepsDone >= TRAIN_STEPS) newRuns();
  if (key === 'r' || key === 'R') { seedNo++; rebuild(); }
  if (key === UP_ARROW && nMix < 6) { nMix++; rebuild(); }
  if (key === DOWN_ARROW && nMix > 1) { nMix--; rebuild(); }
  return false;
}

// やってみよう
// 1. マウスを障害物のすぐ下に置くと、棒（お手本）と桃の曲線（MDN）は山が 2 つ。水色の線（回帰）はどこ？
// 2. K = 1 にすると MDN は 1 つの正規分布 = 回帰と同じ失敗をする？
// 3. お手本を全部「右回り」にすると（rebuild の side を 1 に）、回帰でも避けられる？
// 4. 山を選んだあと μ だけでなく σ の分ゆらすとどうなる？ 拡散モデルの方策（シリーズ 75）は山の形を何で表す？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(7404);
  let okW = true;
  for (let t = 0; t < 50; t++) { let out = []; for (let j = 0; j < 9; j++) out.push(randn() * 5); let p = mdnParts(out, 3); if (!near(sumOf(p.pi), 1, 1e-12) || p.sg.some((s) => !(s >= SIG_MIN))) okW = false; }
  check('MDN の混合の重み π の合計 = 1、幅 σ ≥ 下限（でたらめな出力 50 通り）', okW);
  check('log-sum-exp は大きな数でもあふれない：log(e^1000 + e^1000) = 1000 + log 2', near(logSumExp([1000, 1000]), 1000 + Math.LN2, 1e-9));
  let p1 = mdnParts([0, 0.3, Math.log(0.5 - SIG_MIN)], 1), nll1 = mdnNll([0, 0.3, Math.log(0.5 - SIG_MIN)], 1, 0.8).nll;
  check('K = 1 の負の対数尤度 = 正規分布の式 (y − μ)²/2σ² + log σ + log√(2π)', near(nll1, (0.5 * 0.25) / 0.25 + Math.log(0.5) + 0.5 * Math.log(2 * Math.PI), 1e-9) && near(p1.sg[0], 0.5, 1e-12));
  let X = [], Y = [];
  for (let d = 0; d < 6; d++) { let side = d % 2 ? 1 : -1, r = fieldRun((p) => fieldPhi(p.x, p.y, side), 0.02 * (d - 3), 200); for (let q of r.path) { X.push(obsOf(q[0], q[1])); Y.push([fieldPhi(q[0], q[1], side)]); } }
  let nm = makeMdn([2, 8], 3), idx = [0, 40, 80, 120, 160], r = mdnLossGrad(nm, 3, X, Y, idx), err = gradCheck(nm, () => mdnLossGrad(nm, 3, X, Y, idx).loss, r.grads, 6);
  check('MDN の負の対数尤度の勾配 = 差分の勾配（相対誤差 ' + err.toExponential(1) + '）', err < 1e-4);
  check('お手本（ポテンシャル場）は右回りでも左回りでも障害物にぶつからない', [1, -1].every((s) => fieldRun((p) => fieldPhi(p.x, p.y, s), 0, 300).ok));
  // 左右対称な 2 つの答え ±a だけのデータ（入力はいつも同じ）
  let A = 0.6, TX = [], TY = [];
  for (let n = 0; n < 200; n++) { TX.push([0.5]); TY.push([(n % 2 ? A : -A) + 0.05 * randn()]); }
  let ns = makeNet([1, 8, 1]), os = makeAdam(ns), nd = makeMdn([1, 8], 3), od = makeAdam(nd);
  for (let k = 0; k < 400; k++) { fitStep(ns, os, TX, TY, 32, 0.01); let rr = mdnLossGrad(nd, 3, TX, TY, pickBatch(200, 32)); adamStep(nd, od, rr.grads, 0.01); }
  let ms = netOut(ns, [0.5])[0], pd = mdnParts(netOut(nd, [0.5]), 3), ord = [0, 1, 2].sort((a, b) => pd.pi[b] - pd.pi[a]), m2 = [pd.mu[ord[0]], pd.mu[ord[1]]].sort((a, b) => a - b);
  check('答えが ±' + A + ' 半分ずつ：平均二乗誤差の回帰は ≈ 0（平均）を出す（' + fmtN(ms, 3) + '）', Math.abs(ms) < 0.15);
  check('MDN の重みの大きい 2 つの山の平均 ≈ ±' + A + '（' + fmtN(m2[0], 2) + ', ' + fmtN(m2[1], 2) + '）', Math.abs(m2[0] + A) < 0.15 && Math.abs(m2[1] - A) < 0.15);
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
// ---- 混合密度ネットワーク（MDN）：ネットの出力 3K 個 = [重みのロジット K, 平均 K, log 幅 K]
const SIG_MIN = 0.02;                     // ★ 幅の下限（1 つの点に幅 0 で張り付かないように）
function mdnParts(out, K) {              // 出力 → 混合の重み π（ソフトマックス、合計 1）、平均 μ、幅 σ
  let m = -Infinity; for (let k = 0; k < K; k++) m = Math.max(m, out[k]);
  let e = [], s = 0; for (let k = 0; k < K; k++) { let v = Math.exp(out[k] - m); e.push(v); s += v; }
  let pi = e.map((v) => v / s), mu = [], sg = [];
  for (let k = 0; k < K; k++) { mu.push(out[K + k]); sg.push(SIG_MIN + Math.exp(clampv(out[2 * K + k], -8, 3))); }
  return { pi, mu, sg };
}
function logSumExp(a) { let m = -Infinity; for (let v of a) if (v > m) m = v; if (m === -Infinity) return -Infinity; let s = 0; for (let v of a) s += Math.exp(v - m); return m + Math.log(s); }
// ★ 負の対数尤度 −log Σ_k π_k N(y; μ_k, σ_k)（log-sum-exp で計算）と、出力についての勾配
function mdnNll(out, K, y) {
  let p = mdnParts(out, K), lp = [];
  for (let k = 0; k < K; k++) { let z = (y - p.mu[k]) / p.sg[k]; lp.push(Math.log(p.pi[k]) - 0.5 * z * z - Math.log(p.sg[k]) - 0.5 * Math.log(2 * Math.PI)); }
  let L = logSumExp(lp), g = new Float64Array(3 * K);
  for (let k = 0; k < K; k++) {
    let r = Math.exp(lp[k] - L), z = (y - p.mu[k]) / p.sg[k], ls = clampv(out[2 * K + k], -8, 3), inside = out[2 * K + k] > -8 && out[2 * K + k] < 3;
    g[k] = p.pi[k] - r;                                   // ロジット
    g[K + k] = -r * z / p.sg[k];                          // 平均
    g[2 * K + k] = inside ? r * (1 - z * z) * Math.exp(ls) / p.sg[k] : 0;   // log 幅（σ = 下限 + e^ls）
  }
  return { nll: -L, g, parts: p };
}
function mdnLossGrad(net, K, X, Y, idx) {
  let grads = zeroGrads(net), loss = 0;
  for (let n of idx) { let hs = netForward(net, X[n]), r = mdnNll(hs[hs.length - 1], K, Y[n][0]); loss += r.nll / idx.length; netBackward(net, hs, r.g.map((v) => v / idx.length), grads); }
  return { loss, grads };
}
function makeMdn(sizesIn, K) {           // 平均の初期値を −1〜1 に広げておく（全部が同じ山に集まらないように）
  let net = makeNet(sizesIn.concat([3 * K])), last = net.L[net.L.length - 1];
  for (let k = 0; k < K; k++) last.b[K + k] = K === 1 ? 0 : -1 + (2 * k) / (K - 1);
  return net;
}
function mdnSample(p) { let u = rnd(), c = 0; for (let k = 0; k < p.pi.length; k++) { c += p.pi[k]; if (u < c) return k; } return p.pi.length - 1; }
// ---- 障害物をよける 2D の場（よこ x ∈ [−0.5, 0.5]、たて y ∈ [0, 1]）。ロボットは一定の速さで、向き φ（0 = まっすぐ上）に進む
const OB_X = 0, OB_Y = 0.5, OB_R = 0.15, GOAL_Y = 1, SPD = 0.012, PHI_MAX = 1.3;
// ★ お手本（ポテンシャル場の計画）：ゴールに引かれ、障害物に押し返され、障害物のまわりを side（+1 右回り / −1 左回り）に回る流れ
function fieldPhi(x, y, side) {
  let ax = -x * 0.8, ay = GOAL_Y + 0.2 - y, al = Math.hypot(ax, ay) || 1; ax /= al; ay /= al;
  let dx = x - OB_X, dy = y - OB_Y, d = Math.hypot(dx, dy) || 1e-9, nx = dx / d, ny = dy / d, reach = 0.12;
  let w = d < OB_R + reach ? Math.pow((OB_R + reach - d) / reach, 2) : 0;
  let fx = ax + w * (1.2 * nx + 2.5 * side * -ny), fy = ay + w * (1.2 * ny + 2.5 * side * nx);
  return clampv(Math.atan2(fx, fy), -PHI_MAX, PHI_MAX);
}
function fieldStep(p, phi) { p.x = clampv(p.x + SPD * Math.sin(phi), -0.5, 0.5); p.y += SPD * Math.cos(phi); p.hit = p.hit || Math.hypot(p.x - OB_X, p.y - OB_Y) < OB_R; return p; }
function fieldRun(polFn, x0, maxT) {   // polFn(p) → 向き φ で、障害物にぶつかるか上に着くまで走らせる
  let p = { x: x0, y: 0, hit: false }, path = [[p.x, p.y]];
  for (let t = 0; t < maxT && p.y < GOAL_Y && !p.hit; t++) { fieldStep(p, polFn(p)); path.push([p.x, p.y]); }
  return { path, hit: p.hit, ok: !p.hit && p.y >= GOAL_Y };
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
