// ============================================
// 11 データを水増しする ─ 方策は上から見たカメラ画像（12 × 12）を見て、手先を物の位置へ動かす（行動 = 目標の位置）。
// お手本はいつも「机の左上」に物を置いて見せた数回だけ。そのまま学ぶと、ほかの場所に置かれたとき失敗する。
// 水増し：画像をずらす（正解の位置も同じだけずらす）・90° 回す（正解も回す）・ノイズを加える（正解はそのまま）。
// 「画像と正解をいっしょに変える」のがこつ。左 = 水増しなし、右 = 水増しあり。色 = その場所に置いたときの誤差。
// 1 ずらす / 2 回す / 3 ノイズ / ↑↓ お手本の数 / R 種を変える / マウス 画像を見る
// ============================================

const IMG = 12, BLOB = 0.9, CEN = (IMG - 1) / 2, SCL = 4.5;   // ★ 画像の大きさ、物のぼけ具合、画像の中心、位置 → 行動の目盛り
const TRAIN_STEPS = 3000, STEPS_PER_FRAME = 10, MAXSHIFT = 4;  // ★ 学習の回数、1 フレームの回数、ずらす最大（画素）
let nDemo = 6, useShift = true, useRot = true, useNoise = true, demos11 = [], netN, optN, netA, optA, stepsDone = 0, errN = [], errA = [], lossN = [], lossA = [], seedNo = 1;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  rebuild();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
// ★ カメラ画像を作る：位置 (cx, cy)（画素）にぼけた物。noiseSd = 画素のノイズ
function renderImg(cx, cy, noiseSd) {
  let im = new Float64Array(IMG * IMG);
  for (let y = 0; y < IMG; y++) for (let x = 0; x < IMG; x++) im[y * IMG + x] = Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * BLOB * BLOB)) + (noiseSd ? noiseSd * randn() : 0);
  return im;
}
function labelOf(cx, cy) { return [(cx - CEN) / SCL, (cy - CEN) / SCL]; }   // 正解の行動 = 物の位置（ロボットの座標）
function shiftImg(im, dx, dy) { let o = new Float64Array(IMG * IMG); for (let y = 0; y < IMG; y++) for (let x = 0; x < IMG; x++) { let sx = x - dx, sy = y - dy; if (sx >= 0 && sx < IMG && sy >= 0 && sy < IMG) o[y * IMG + x] = im[sy * IMG + sx]; } return o; }
function rotImg(im) { let o = new Float64Array(IMG * IMG); for (let y = 0; y < IMG; y++) for (let x = 0; x < IMG; x++) o[x * IMG + (IMG - 1 - y)] = im[y * IMG + x]; return o; }   // 90° 回す：(x, y) → (11 − y, x)
// ★ 水増し 1 回：画像と正解をいっしょに変える
function augment(d, opts) {
  let im = d.img, lab = d.lab.slice();
  if (opts.shift) {
    let px = lab[0] * SCL + CEN, py = lab[1] * SCL + CEN, dx = rndInt(-MAXSHIFT, MAXSHIFT), dy = rndInt(-MAXSHIFT, MAXSHIFT);
    dx = clampv(dx, Math.ceil(1.5 - px), Math.floor(IMG - 2.5 - px)); dy = clampv(dy, Math.ceil(1.5 - py), Math.floor(IMG - 2.5 - py));   // 物が画像の外に出ないように
    im = shiftImg(im, dx, dy); lab = [lab[0] + dx / SCL, lab[1] + dy / SCL];
  }
  if (opts.rot) { let k = rndInt(0, 3); for (let r = 0; r < k; r++) { im = rotImg(im); lab = [-lab[1], lab[0]]; } }
  if (opts.noise) { im = Float64Array.from(im, (v) => v + 0.08 * randn()); }
  return { img: im, lab };
}
function rebuild() {
  seedRng(7411 + seedNo * 3); demos11 = [];
  for (let k = 0; k < nDemo; k++) { let cx = 1.8 + rnd() * 3, cy = 1.8 + rnd() * 3; demos11.push({ img: renderImg(cx, cy, 0.05), lab: labelOf(cx, cy), cx, cy }); }   // お手本は左上だけ
  netN = makeNet([IMG * IMG, 32, 2]); optN = makeAdam(netN); netA = makeNet([IMG * IMG, 32, 2]); optA = makeAdam(netA);
  stepsDone = 0; lossN = []; lossA = []; evalAll();
}
function trainStep(nt, op, aug) {         // 16 個のミニバッチ（水増しありなら毎回新しく変える）
  let X = [], Y = [];
  for (let k = 0; k < 16; k++) { let d = demos11[Math.floor(rnd() * demos11.length)], e = aug ? augment(d, { shift: useShift, rot: useRot, noise: useNoise }) : d; X.push(e.img); Y.push(e.lab); }
  let idx = X.map((_, i) => i), r = mseLossGrad(nt, X, Y, idx); adamStep(nt, op, r.grads, 0.003); return r.loss;
}
function evalAll() {                       // 16 × 16 の置き場所で、手先の目標の誤差
  errN = []; errA = []; seedRng(4711);
  for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
    let cx = 1.5 + (i / 15) * (IMG - 4), cy = 1.5 + (j / 15) * (IMG - 4), im = renderImg(cx, cy, 0.05), lab = labelOf(cx, cy);
    for (let [nt, arr] of [[netN, errN], [netA, errA]]) { let o = netOut(nt, im); arr.push(Math.hypot(o[0] - lab[0], o[1] - lab[1]) * SCL); }
  }
}
function drawImg(im, x, y, px) { noStroke(); for (let k = 0; k < IMG * IMG; k++) { let v = clampv(im[k], 0, 1); fill(30 + 210 * v, 44 + 190 * v, 40 + 120 * v); rect(x + (k % IMG) * px, y + Math.floor(k / IMG) * px, px, px); } }

function draw() {
  background(...BG);
  if (stepsDone < TRAIN_STEPS) {
    seedRng(7412 + stepsDone); let a = 0, b = 0;
    for (let k = 0; k < STEPS_PER_FRAME; k++) { a += trainStep(netN, optN, false); b += trainStep(netA, optA, true); stepsDone++; }
    lossN.push(a / STEPS_PER_FRAME); lossA.push(b / STEPS_PER_FRAME);
    if (stepsDone % 300 === 0 || stepsDone >= TRAIN_STEPS) evalAll();
  }
  hudTitle('データを水増しする：画像と正解をいっしょに変える', '1 ずらす ' + (useShift ? 'ON' : 'OFF') + '　2 回す ' + (useRot ? 'ON' : 'OFF') + '　3 ノイズ ' + (useNoise ? 'ON' : 'OFF') + '　↑↓ お手本の数 ' + nDemo + '　R 種を変える　マウス 画像を見る　（学習 ' + stepsDone + ' / ' + TRAIN_STEPS + '）');
  // ---- 2 つの誤差マップ
  let M = Math.min((width * 0.62 - 90) / 2, height - 300), mx = [30, 30 + M + 40], my = 120, hov = -1;
  [[errN, '水増しなし'], [errA, '水増しあり']].forEach(([err, name], k) => {
    note(name, mx[k], my - 10, k ? PINK : SKY, 15);
    let c = M / 16;
    for (let n = 0; n < 256; n++) { let e = clampv(err[n] / 3, 0, 1); noStroke(); fill(90 + 160 * e, 200 - 140 * e, 110 - 50 * e); rect(mx[k] + (n % 16) * c, my + Math.floor(n / 16) * c, c - 1, c - 1); }
    for (let d of demos11) { noFill(); stroke(...INK); strokeWeight(2); circle(mx[k] + ((d.cx - 1.5) / (IMG - 4)) * 15 * c + c / 2, my + ((d.cy - 1.5) / (IMG - 4)) * 15 * c + c / 2, 12); }
    note('平均の誤差 ' + fmtN(meanOf(err), 2) + ' 画素', mx[k], my + M + 22, k ? PINK : SKY, 15);
    if (mouseX > mx[k] && mouseX < mx[k] + M && mouseY > my && mouseY < my + M) hov = Math.floor((mouseY - my) / c) * 16 + Math.floor((mouseX - mx[k]) / c);
  });
  note('色 = 物をそこに置いたときの手先の誤差（緑 = 小さい、赤 = 大きい）　白い丸 = お手本で置いた場所（' + nDemo + ' 回、左上だけ）', 30, my + M + 48, INK, 13);
  // ---- 右：画像と水増しの例
  let rx = mx[1] + M + 40, px = Math.max(5, Math.min(9, (width - rx - 40) / (IMG * 2 + 2)));
  if (hov < 0) hov = 15 * 16 + 15;
  let hi = hov % 16, hj = Math.floor(hov / 16), cx = 1.5 + (hi / 15) * (IMG - 4), cy = 1.5 + (hj / 15) * (IMG - 4);
  seedRng(99); let im = renderImg(cx, cy, 0.05), oN = netOut(netN, im), oA = netOut(netA, im);
  note('カメラ画像（マウスの場所）', rx, 110, INK, 14); drawImg(im, rx, 120, px * 2);
  let P = (l) => [rx + (l[0] * SCL + CEN + 0.5) * px * 2, 120 + (l[1] * SCL + CEN + 0.5) * px * 2];
  noFill(); strokeWeight(2.5); stroke(...SKY); circle(...P(oN), 14); stroke(...PINK); circle(...P(oA), 14); stroke(...CHALK); circle(...P(labelOf(cx, cy)), 6);
  note('黄 = 正解　水色 = 水増しなし　桃 = あり', rx, 120 + IMG * px * 2 + 20, INK, 12);
  let ey = 120 + IMG * px * 2 + 50; note('お手本 1 つと、水増しした 3 つ（点 = 正解の位置）', rx, ey, INK, 13);
  seedRng(7413 + Math.floor(frameCount / 90));
  let d0 = demos11[0], ex = [d0].concat([0, 1, 2].map(() => augment(d0, { shift: useShift, rot: useRot, noise: useNoise })));
  ex.forEach((e, i) => { let x = rx + (i % 2) * (IMG * px + 16), y = ey + 12 + Math.floor(i / 2) * (IMG * px + 16); drawImg(e.img, x, y, px); noStroke(); fill(...CHALK); circle(x + (e.lab[0] * SCL + CEN + 0.5) * px, y + (e.lab[1] * SCL + CEN + 0.5) * px, 5); });
  // ---- 学習曲線
  let g = { x: 60, y: my + M + 90, w: mx[1] + M - 60, h: Math.max(60, height - (my + M + 90) - 60), x0: 0, x1: TRAIN_STEPS / STEPS_PER_FRAME, y0: -4, y1: 0 };
  plotAxes(g, '学習', '訓練の損失 log10（水増しなしはすぐ 0 に近づく = 覚えただけ）', [], [-4, -2, 0]); drawCurve(g, lossN.map(log10s), SKY, 2); drawCurve(g, lossA.map(log10s), PINK, 2);
  drawSelfTest();
}

function keyPressed() {
  if (key === '1') { useShift = !useShift; rebuild(); }
  if (key === '2') { useRot = !useRot; rebuild(); }
  if (key === '3') { useNoise = !useNoise; rebuild(); }
  if (key === 'r' || key === 'R') { seedNo++; rebuild(); }
  if (key === UP_ARROW && nDemo < 20) { nDemo++; rebuild(); }
  if (key === DOWN_ARROW && nDemo > 1) { nDemo--; rebuild(); }
  return false;
}

// やってみよう
// 1. 1 2 3 で水増しを 1 つずつ切って、どれがいちばん効くか見よう（右下に置いたときは？）
// 2. お手本を 20 回にしても、左上だけなら水増しなしは右下を当てられる？
// 3. augment で画像だけずらして正解をずらさないと（まちがった水増し）、どうなる？
// 4. 本物のロボットでは、色や明るさを変える水増しもよく使う。どんな変え方なら正解は変わらない？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(7411);
  let a = renderImg(4.2, 5.3, 0), b = renderImg(5.2, 5.3, 0), s = shiftImg(a, 1, 0), worst = 0;
  for (let y = 0; y < IMG; y++) for (let x = 1; x < IMG; x++) worst = Math.max(worst, Math.abs(s[y * IMG + x] - b[y * IMG + x]));
  check('画像を 1 画素ずらす = 物を 1 画素ずらして撮った画像（差 ' + worst.toExponential(1) + '）', worst < 1e-12);
  let r = renderImg(3.4, 7.1, 0), rr = r; for (let k = 0; k < 4; k++) rr = rotImg(rr);
  check('90° 回すのを 4 回 = もとの画像', rr.every((v, i) => v === r[i]));
  let r1 = rotImg(r), lab = labelOf(3.4, 7.1), lab1 = [-lab[1], lab[0]], pos1 = [lab1[0] * SCL + CEN, lab1[1] * SCL + CEN], ref = renderImg(pos1[0], pos1[1], 0), w2 = 0;
  for (let i = 0; i < r1.length; i++) w2 = Math.max(w2, Math.abs(r1[i] - ref[i]));
  check('回した画像 = 回した正解の位置に物を置いて撮った画像（差 ' + w2.toExponential(1) + '）', w2 < 1e-12);
  let okAug = true, d = { img: renderImg(3, 3.5, 0), lab: labelOf(3, 3.5) };
  for (let k = 0; k < 60; k++) { let e = augment(d, { shift: true, rot: true, noise: false }), p = [e.lab[0] * SCL + CEN, e.lab[1] * SCL + CEN], ref2 = renderImg(p[0], p[1], 0); for (let i = 0; i < ref2.length; i++) if (Math.abs(e.img[i] - ref2[i]) > 1e-3) okAug = false; }
  check('水増し（ずらす + 回す）60 回：変えた画像 = 変えた正解の位置に置いて撮った画像（ラベルがずれない）', okAug);
  let e3 = augment(d, { shift: false, rot: false, noise: true });
  check('ノイズだけの水増しは正解を変えない', e3.lab[0] === d.lab[0] && e3.lab[1] === d.lab[1] && e3.img.some((v, i) => v !== d.img[i]));
  let X = [], Y = []; for (let k = 0; k < 8; k++) { let cx = 2 + rnd() * 7, cy = 2 + rnd() * 7; X.push(renderImg(cx, cy, 0.05)); Y.push(labelOf(cx, cy)); }
  let nt = makeNet([IMG * IMG, 6, 2]), idx = [0, 1, 2, 3], rg = mseLossGrad(nt, X, Y, idx), err = gradCheck(nt, () => mseLossGrad(nt, X, Y, idx).loss, rg.grads, 6);
  check('画像 → 行動のネットの勾配 = 差分の勾配（相対誤差 ' + err.toExponential(1) + '）', err < 1e-4);
  let op = makeAdam(nt), l0 = datasetLoss(nt, X, Y); for (let k = 0; k < 100; k++) fitStep(nt, op, X, Y, 8, 0.003);
  check('損失が下がる（' + l0.toExponential(1) + ' → ' + datasetLoss(nt, X, Y).toExponential(1) + '）', datasetLoss(nt, X, Y) < l0);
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
