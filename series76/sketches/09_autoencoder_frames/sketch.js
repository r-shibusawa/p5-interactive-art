// ============================================
// 09 画像を少ない数に ─ 自己符号化器（オートエンコーダ）で、16 × 16 = 256 画素の画像を 6 個の数（潜在変数 z）に縮めて、また画像に戻す
// 画像 = 「ボールが跳ねる」動画のコマ。エンコーダ 256 → 32 → 6、デコーダ 6 → 32 → 256。「戻した画像 = もとの画像」になるように学ぶ
// 6 個の数だけで画像を作り直せるなら、その 6 個は「ボールがどこにあるか」を覚えている。右下の板で z の 2 つを動かすと、絵が変わる
// ← → 見本の画像をえらぶ / ↑↓ 動かす z の組 / マウスで板をドラッグ z を動かす / スペース 最初から学び直す
// 活性化関数をなくした直線の自己符号化器は、主成分分析（PCA）と同じ部分空間を見つける（シリーズ 60 の 07）
// ============================================

const ZD9 = 6, HID9 = 32, BATCH9 = 16, PER_FRAME9 = 5, LR9 = 3e-3;   // ★ 潜在の数・隠れ層・ミニバッチ・1 コマに学ぶ回数・学習率
const PAIRS = [[0, 1], [2, 3], [4, 5], [0, 3]];
let frames9 = [], enc, dec, steps9 = 0, runNo = 0, lossHist = [], pick = 0, pairIdx = 0, padZ = null, imBig, imSmall = [], testIdx = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  imBig = createImage(PIX, PIX); for (let k = 0; k < 16; k++) imSmall.push(createImage(PIX, PIX));
  seedRng(909); frames9 = ballClips(40, 20).flat();
  for (let k = 0; k < 8; k++) testIdx.push(k * 97 % frames9.length);
  restart();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart() { seedRng(76 + runNo++); enc = mlpNew([NPIX, HID9, ZD9]); dec = mlpNew([ZD9, HID9, NPIX]); steps9 = 0; lossHist = []; padZ = null; }
function encode(x) { return mlpOut(enc, x); }
function decode(z) { return mlpOut(dec, z); }
function aeLoss(xs) { let s = 0; for (let x of xs) { let y = decode(encode(x)); for (let i = 0; i < NPIX; i++) s += 0.5 * (y[i] - x[i]) ** 2; } return s / xs.length; }
function aeGrad(xs) {                  // ★ 損失 ½|dec(enc(x)) − x|² の勾配：デコーダを逆伝播 → その入力の勾配をエンコーダへ
  mlpZero(enc); mlpZero(dec);
  for (let x of xs) {
    let ae = mlpForward(enc, x), ad = mlpForward(dec, ae[ae.length - 1]), y = ad[ad.length - 1], dy = new Float64Array(NPIX);
    for (let i = 0; i < NPIX; i++) dy[i] = (y[i] - x[i]) / xs.length;
    let gz = mlpBackward(dec, ad, dy); mlpBackward(enc, ae, gz);
  }
}
function aeTrain() { let xs = randBatch(frames9.length, BATCH9).map((k) => frames9[k]); aeGrad(xs); adamStep(enc, LR9, 1); adamStep(dec, LR9, 1); steps9++; }

function draw() {
  tankBg();
  hudTitle('画像を少ない数に：256 画素の画像を 6 個の数（潜在 z）に縮めて、また戻す', '← → 見本の画像をえらぶ　↑↓ 動かす z の組　マウスで右下の板をドラッグ z を動かす　スペース 最初から学び直す');
  for (let k = 0; k < PER_FRAME9; k++) aeTrain();
  if (frameCount % 10 === 0) { lossHist.push(aeLoss(testIdx.map((k) => frames9[k]))); if (lossHist.length > 300) lossHist.shift(); }
  // ---- 上：見本 8 枚、もと（上の段）と戻した画像（下の段）
  let s = clampv(Math.floor(((width - 380) / 8 - 10) / PIX), 3, 7), x0 = 40, y0 = 120;
  note('もとの画像（256 画素）', x0, y0 - 10, INK, 13);
  for (let k = 0; k < 8; k++) {
    let x = frames9[testIdx[k]], y = decode(encode(x)), px = x0 + k * (PIX * s + 10);
    drawPixels(imSmall[k], x, px, y0, s, AQUA); drawPixels(imSmall[8 + k], y, px, y0 + PIX * s + 30, s, GOLD);
    if (k === pick % 8) { noFill(); stroke(...CORAL); strokeWeight(3); rect(px - 4, y0 - 4, PIX * s + 8, 2 * PIX * s + 38); }
  }
  note('6 個の数から戻した画像', x0, y0 + PIX * s + 22, INK, 13);
  // ---- 下左：えらんだ見本の z
  let cur = frames9[testIdx[pick % 8]], z = encode(cur), by = y0 + 2 * PIX * s + 80;
  note('えらんだ画像の潜在 z（6 個の数）', x0, by, INK, 14);
  for (let i = 0; i < ZD9; i++) { let h = clampv(z[i], -3, 3) * 22, xx = x0 + 20 + i * 46; noStroke(); fill(...(PAIRS[pairIdx].includes(i) ? CORAL : LILAC)); rect(xx, by + 90 - Math.max(0, h), 26, Math.abs(h)); note('z' + (i + 1), xx + 4, by + 170, DIMC, 12); }
  stroke(...LINEC); strokeWeight(1); line(x0 + 10, by + 90, x0 + 20 + ZD9 * 46, by + 90);
  let g = { x: x0 + 360, y: by + 20, w: 300, h: 140, x0: 0, x1: 299, y0: -1.5, y1: 1 };
  plotAxes(g, '時間 →', '復元の誤差（log10、見本 8 枚）', [], [-1, 0, 1]);
  drawCurve(g, lossHist.map(log10Safe), GOLD, 2);
  note('学んだ回数 ' + steps9, g.x, g.y + g.h + 50, DIMC, 13);
  // ---- 右：z の 2 つを動かす板
  let pr = PAIRS[pairIdx], padW = 240, px0 = width - padW - 60, py0 = 130, rangeZ = 3;
  if (!padZ) padZ = Array.from(z);
  if (mouseIsPressed && mouseX > px0 && mouseX < px0 + padW && mouseY > py0 && mouseY < py0 + padW) { padZ = Array.from(z); padZ[pr[0]] = ((mouseX - px0) / padW * 2 - 1) * rangeZ; padZ[pr[1]] = (1 - (mouseY - py0) / padW * 2) * rangeZ; }
  noStroke(); fill(...PANEL); rect(px0, py0, padW, padW, 6); stroke(...LINEC); line(px0 + padW / 2, py0, px0 + padW / 2, py0 + padW); line(px0, py0 + padW / 2, px0 + padW, py0 + padW / 2);
  for (let k = 0; k < testIdx.length; k++) { let zz = encode(frames9[testIdx[k]]); noStroke(); fill(...AQUA, 160); circle(px0 + (clampv(zz[pr[0]] / rangeZ, -1, 1) + 1) / 2 * padW, py0 + (1 - clampv(zz[pr[1]] / rangeZ, -1, 1)) / 2 * padW, 7); }
  noStroke(); fill(...CORAL); circle(px0 + (clampv(padZ[pr[0]] / rangeZ, -1, 1) + 1) / 2 * padW, py0 + (1 - clampv(padZ[pr[1]] / rangeZ, -1, 1)) / 2 * padW, 14);
  note('z' + (pr[0] + 1) + ' →　（↑ z' + (pr[1] + 1) + '）　水色 = 見本 8 枚の位置', px0, py0 + padW + 22, INK, 13);
  drawPixels(imBig, decode(Float64Array.from(padZ)), px0 + 20, py0 + padW + 50, 12.5, CORAL);
  note('板の z から作った画像（ドラッグで動く）', px0, py0 + padW + 50 + PIX * 12.5 + 22, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === LEFT_ARROW || key === RIGHT_ARROW) { pick = (pick + (key === RIGHT_ARROW ? 1 : 7)) % 8; padZ = null; }
  if (key === UP_ARROW || key === DOWN_ARROW) { pairIdx = (pairIdx + (key === UP_ARROW ? 1 : PAIRS.length - 1)) % PAIRS.length; padZ = null; }
  if (key === ' ') restart();
  return false;
}

// やってみよう
// 1. 学び始めは、戻した画像はどれも同じ「ぼんやりした平均」。いつごろからボールの位置が出てくる？
// 2. 板をドラッグすると、ボールは動く？ 消えたり 2 つになったりする場所はある？（見本がない所）
// 3. ZD9 を 2 にすると（数を 2 個に）、戻した画像はどうなる？ 12 にすると？
// 4. ボールの位置は 2 個の数で決まるのに、なぜ 6 個あると楽なのだろう？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let b = { x: 5, y: 7, vx: 0.9, vy: -0.6 }; for (let t = 0; t < 50; t++) ballStep(b);
  check('ボールは 50 コマはね返っても箱の中、速さの大きさは同じ', b.x >= 1.5 && b.x <= PIX - 1.5 && b.y >= 1.5 && b.y <= PIX - 1.5 && Math.abs(b.vx) === 0.9 && Math.abs(b.vy) === 0.6);
  let px = ballPixels({ x: 8.5, y: 6.5 });
  check('ボールの画像：256 画素、中心の画素がいちばん明るい', px.length === NPIX && px.indexOf(Math.max(...px)) === 6 * PIX + 8);
  seedRng(91); let xs = ballClips(2, 3).flat(); enc = mlpNew([NPIX, 4, 2]); dec = mlpNew([2, 4, NPIX]);
  aeGrad(xs);
  check('エンコーダ → デコーダをつないだ勾配 = 中心差分（相対 1e-4）', gradAgree([...netParams(enc), ...netParams(dec)], () => aeLoss(xs)) < 1e-4);
  check('形：z は 2 個（この小さなテスト版）、戻した画像は 256 画素', encode(xs[0]).length === 2 && decode(encode(xs[0])).length === NPIX);
  seedRng(92); let tr = ballClips(10, 10).flat(); enc = mlpNew([NPIX, 16, 4]); dec = mlpNew([4, 16, NPIX]); let l0 = aeLoss(tr);
  for (let k = 0; k < 150; k++) { aeGrad(randBatch(tr.length, 8).map((i) => tr[i])); adamStep(enc, LR9, 1); adamStep(dec, LR9, 1); }
  check('150 回学ぶと、復元の誤差が半分より小さくなる', aeLoss(tr) < 0.5 * l0);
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
