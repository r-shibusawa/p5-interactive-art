// ============================================
// 10 潜在空間で予測する ─ 画像を 6 個の数 z に縮め（09 の自己符号化器）、z の上で「次の z」を予測する。予測した z を画像に戻すと「予測の動画」になる
// 次の z = いまの z + f(いまの z, 1 つ前の z)。f は小さな MLP（隠れ 32）。2 コマ見れば速さがわかる
// 最初の 2 コマだけ本物を見せ、そのあとは自分の予測だけで先へ進める（03 のロールアウトと同じ）。何コマ先までボールらしく見える？
// ← → 確かめ用の動画をえらぶ / スペース 最初から学び直す / P 再生 止める ⇔ 動かす / R やり直し
// 同じ「前の状態から次を作る」形は再帰型ニューラルネット（RNN、シリーズ 68 の 11）。ここでは潜在の上でそれを学ぶ
// ============================================

const ZD10 = 6, HID10 = 32, HPRED = 12, AE_FIRST = 300, PER_FRAME10 = 6;   // ★ 潜在の数・隠れ層・予測するコマ数・先に自己符号化器だけ学ぶ回数・1 コマに学ぶ回数
let clips10 = [], testClips = [], enc, dec, dyn, aeN = 0, dynN = 0, pick = 0, playing = true, playT = 0, errM = [], errC = [], imgs = [], runNo = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  for (let k = 0; k < 2 * HPRED + 4; k++) imgs.push(createImage(PIX, PIX));
  seedRng(1010); clips10 = ballClips(40, 24); testClips = ballClips(8, HPRED + 2);
  restart();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart() { seedRng(76 + runNo++); enc = mlpNew([NPIX, HID10, ZD10]); dec = mlpNew([ZD10, HID10, NPIX]); dyn = mlpNew([2 * ZD10, 32, ZD10]); aeN = 0; dynN = 0; errM = []; errC = []; }
function zz(z1, z0) { let v = new Float64Array(2 * ZD10); v.set(z1, 0); v.set(z0, ZD10); return v; }
function aeStep() {                     // 自己符号化器（09 と同じ）
  mlpZero(enc); mlpZero(dec);
  for (let q = 0; q < 16; q++) {
    let c = clips10[rndInt(clips10.length)], x = c[rndInt(c.length)], ae = mlpForward(enc, x), ad = mlpForward(dec, ae[ae.length - 1]), y = ad[ad.length - 1];
    mlpBackward(enc, ae, mlpBackward(dec, ad, y.map((v, i) => (v - x[i]) / 16)));
  }
  adamStep(enc, 3e-3, 1); adamStep(dec, 3e-3, 1); aeN++;
}
function dynGrad(net, trip) {           // ★ 次の z の予測の損失 ½|f(z1, z0) − (z2 − z1)|² の勾配。trip = [[z0, z1, z2], …]（z は止めた値）
  mlpZero(net);
  for (let [z0, z1, z2] of trip) { let a = mlpForward(net, zz(z1, z0)), o = a[a.length - 1]; mlpBackward(net, a, o.map((v, i) => (v - (z2[i] - z1[i])) / trip.length)); }
}
function dynLoss(net, trip) { let s = 0; for (let [z0, z1, z2] of trip) { let o = mlpOut(net, zz(z1, z0)); for (let i = 0; i < ZD10; i++) s += 0.5 * (o[i] - (z2[i] - z1[i])) ** 2; } return s / trip.length; }
function dynStep() {
  let trip = []; for (let q = 0; q < 16; q++) { let c = clips10[rndInt(clips10.length)], t = 1 + rndInt(c.length - 2); trip.push([encode(c[t - 1]), encode(c[t]), encode(c[t + 1])]); }
  dynGrad(dyn, trip); adamStep(dyn, 3e-3, 1); dynN++;
}
function encode(x) { return mlpOut(enc, x); }
function decode(z) { return mlpOut(dec, z); }
function predictClip(c, n) {           // 最初の 2 コマだけ本物 → n コマ先まで自分の予測でつなぐ
  let z0 = encode(c[0]), z1 = encode(c[1]), out = [];
  for (let h = 0; h < n; h++) { let d = mlpOut(dyn, zz(z1, z0)), z2 = z1.map((v, i) => clampv(v + d[i], -20, 20)); out.push(decode(z2)); z0 = z1; z1 = z2; }
  return out;
}
function sqErr(a, b) { let s = 0; for (let i = 0; i < NPIX; i++) s += (a[i] - b[i]) ** 2; return s; }
function updateErr() {                 // h コマ先の誤差（確かめ用 8 本の平均）：予測 ⇔ 「最後に見たコマのまま」
  errM = new Array(HPRED).fill(0); errC = new Array(HPRED).fill(0);
  for (let c of testClips) { let p = predictClip(c, HPRED); for (let h = 0; h < HPRED; h++) { errM[h] += sqErr(p[h], c[h + 2]) / testClips.length; errC[h] += sqErr(c[1], c[h + 2]) / testClips.length; } }
}

function draw() {
  tankBg();
  hudTitle('潜在空間で予測する：6 個の数 z の上で「次の z」を予測して、画像に戻す', '← → 確かめ用の動画をえらぶ　スペース 最初から学び直す　P 再生 止める ⇔ 動かす　R やり直し');
  for (let k = 0; k < PER_FRAME10; k++) { aeStep(); if (aeN > AE_FIRST) dynStep(); }
  if (frameCount % 20 === 1) updateErr();
  let c = testClips[pick], pred = predictClip(c, HPRED), s = clampv(Math.floor((width - 120) / (HPRED + 2) / (PIX + 1)), 3, 5), x0 = 40, y0 = 130, step = PIX * s + 6;
  // ---- 帯：本物の動画と、予測した動画
  note('本物の動画（はじめの 2 コマだけモデルに見せる）', x0, y0 - 10, INK, 13);
  for (let t = 0; t < HPRED + 2; t++) drawPixels(imgs[t], c[t], x0 + t * step, y0, s, t < 2 ? INK : AQUA);
  note('潜在 z の上で予測して戻した動画（3 コマ目から）', x0, y0 + PIX * s + 26, INK, 13);
  for (let h = 0; h < HPRED; h++) drawPixels(imgs[HPRED + 2 + h], pred[h], x0 + (h + 2) * step, y0 + PIX * s + 36, s, GOLD);
  for (let t = 0; t < HPRED + 2; t++) note(t < 2 ? '見る' : '+' + (t - 1), x0 + t * step + 4, y0 + 2 * PIX * s + 58, DIMC, 11);
  // ---- 左下：大きく再生
  if (playing && frameCount % 8 === 0) playT = (playT + 1) % HPRED;
  let by = y0 + 2 * PIX * s + 100, big = 11;
  drawPixels(imgs[2 * HPRED + 2], c[playT + 2], x0, by, big, AQUA); drawPixels(imgs[2 * HPRED + 3], pred[playT], x0 + PIX * big + 20, by, big, GOLD);
  note('本物', x0, by + PIX * big + 20, AQUA, 14); note('予測（' + (playT + 1) + ' コマ先）', x0 + PIX * big + 20, by + PIX * big + 20, GOLD, 14);
  // ---- 右下：誤差のグラフ
  let rx = x0 + 2 * PIX * big + 80, gw = Math.max(240, width - rx - 50), g = { x: rx, y: by, w: gw, h: 170, x0: 1, x1: HPRED, y0: 0, y1: 40 };
  plotAxes(g, '何コマ先か', 'h コマ先の画素の誤差（二乗の和、8 本の平均）', [1, 4, 8, 12], [0, 20, 40]);
  if (errM.length) { drawCurve(g, errC, DIMC, 2, errC.map((_, h) => h + 1)); drawCurve(g, errM, GOLD, 3, errM.map((_, h) => h + 1)); }
  legend(rx, by + 220, [[GOLD, '潜在で予測'], [DIMC, '最後に見たコマのまま（くらべる用）']]);
  let holds = 0; while (holds < errM.length && errM[holds] < errC[holds]) holds++;
  panelBox(rx, by + 270, gw, 90);
  note(aeN <= AE_FIRST ? 'まず自己符号化器だけ学ぶ ' + aeN + ' / ' + AE_FIRST : '自己符号化器 ' + aeN + ' 回、次の z の予測 ' + dynN + ' 回', rx + 16, by + 296, INK, 14);
  note('「くらべる用」より小さい誤差のまま、' + holds + ' コマ先までもつ', rx + 16, by + 322, holds > 3 ? MINT : DIMC, 14);
  note('はね返りの近くで予測がくずれやすい', rx + 16, by + 346, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === LEFT_ARROW || key === RIGHT_ARROW) { pick = (pick + (key === RIGHT_ARROW ? 1 : testClips.length - 1)) % testClips.length; playT = 0; }
  if (key === ' ' || key === 'r' || key === 'R') restart();
  if (key === 'p' || key === 'P') playing = !playing;
  return false;
}

// やってみよう
// 1. 学び始めの予測の動画は、どんな絵？ いつごろからボールが動いて見える？
// 2. 何コマ先までボールらしく見える？ くずれるとき、ボールはどうなる？（ぼやける・消える・止まる）
// 3. 次の z を「いまの z だけ」から予測するように変えると（zz の z0 を 0 に）、うまくいく？ なぜ 2 コマ必要？
// 4. ZD10 を 2 や 12 にすると、予測は長くもつ？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(101); let trip = []; for (let k = 0; k < 5; k++) trip.push([0, 1, 2].map(() => Float64Array.from({ length: ZD10 }, () => randn())));
  let n1 = mlpNew([2 * ZD10, 5, ZD10]); dynGrad(n1, trip);
  check('次の z の予測の勾配 = 中心差分（相対 1e-4）', gradAgree(netParams(n1), () => dynLoss(n1, trip)) < 1e-4);
  seedRng(102); let cv = []; for (let k = 0; k < 40; k++) { let a = Float64Array.from({ length: ZD10 }, () => randn()), v = Float64Array.from({ length: ZD10 }, () => 0.3 * randn()); cv.push([a.map((q, i) => q - v[i]), a, a.map((q, i) => q + v[i])]); }   // 等速の z（次 = いま + 速さ）
  let n2 = mlpNew([2 * ZD10, 16, ZD10]), l0 = dynLoss(n2, cv);
  for (let k = 0; k < 300; k++) { dynGrad(n2, cv); adamStep(n2, 3e-3, 1); }
  check('等速で動く z を 300 回学ぶと、損失が半分より小さくなる', dynLoss(n2, cv) < 0.5 * l0);
  seedRng(103); enc = mlpNew([NPIX, 4, ZD10]); dec = mlpNew([ZD10, 4, NPIX]); dyn = mlpNew([2 * ZD10, 4, ZD10]);
  let c = ballClips(1, 6)[0], p = predictClip(c, 4);
  check('予測の動画：4 コマ、どれも 256 画素', p.length === 4 && p.every((q) => q.length === NPIX));
  let z0 = encode(c[0]), z1 = encode(c[1]), d = mlpOut(dyn, zz(z1, z0)), z2 = z1.map((v, i) => v + d[i]);
  check('1 コマ目の予測 = decode(z1 + f(z1, z0))（つなぎ方が式どおり）', sqErr(p[0], decode(z2)) < 1e-20);
  check('「最後に見たコマのまま」の誤差：同じコマなら 0、ちがうコマなら正', sqErr(c[1], c[1]) === 0 && sqErr(c[1], c[3]) > 0);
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
// ---- 画素の配列を拡大して描く（0〜1 → 色）。im は createImage(PIX, PIX) などで作っておく
function drawPixels(im, px, x, y, s, tint, signed) {
  im.loadPixels(); let n = im.width * im.height;
  for (let k = 0; k < n; k++) {
    let v = px[k], a = clampv(Math.abs(v), 0, 1), i = 4 * k;
    if (signed) { im.pixels[i] = v > 0 ? 40 + a * 215 : 20 + a * 60; im.pixels[i + 1] = v > 0 ? 50 + a * 70 : 50 + a * 170; im.pixels[i + 2] = v > 0 ? 60 + a * 40 : 60 + a * 190; }
    else { a = clampv(v, 0, 1); im.pixels[i] = 6 + a * (tint[0] - 6); im.pixels[i + 1] = 30 + a * (tint[1] - 30); im.pixels[i + 2] = 40 + a * (tint[2] - 40); }
    im.pixels[i + 3] = 255;
  }
  im.updatePixels(); noSmooth(); image(im, x, y, s * im.width, s * im.height); smooth();
  noFill(); stroke(...LINEC); strokeWeight(1); rect(x, y, s * im.width, s * im.height);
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
