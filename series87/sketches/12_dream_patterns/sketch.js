// ============================================
// 12 ネットワークが好む模様 ─ ランダムな（学習していない）3 層の畳み込みネットワーク（3 → 8 → 8 → 6 チャンネル、だんだん広い範囲を見る）。
// 最後の層の 1 つのチャンネル（ユニット）を選び、その反応が大きくなるように、入力の画像そのものを勾配で少しずつ変える（活性化の最大化）。
// すると、そのユニットが「好きな」模様が画像に浮かび上がる。ディープドリーム（2015）のしくみを小さくしたおもちゃ版。
// 本物は大量の写真で学習したネットワークを使うので、目や動物のような形が出る。ここは学習していないので、出てくるのは縞や網目
// 入口では「まわりの平均との差」だけを見るので、一様な色では反応できない → 模様が出てくる
// 1〜6 ユニットを選ぶ / M 画像全体の平均 ⇄ 中心の 1 点 / I 始めの画像（静物 / 灰色のノイズ） / N 新しいネットワーク（種） / スペース 止める・動かす / S 保存
// ============================================

const N12 = 40;                          // ★ 画像の大きさ（40 × 40）
const LR12 = 0.004;                      // ★ 1 回に画素を動かす大きさ（勾配を平均の大きさで割ってから）
const SMOOTH12 = 4;                      // ★ 勾配をぼかす回数（多いほど大きな模様）
const CHS12 = [3, 8, 8, 6], DIL12 = [1, 2, 4];   // ★ 各層のチャンネル数と、見る間隔（だんだん広く）
let seed12 = 1, run12 = true, unit12 = 0, mode12 = 0, init12 = 0, net12 = null, x12 = null, act12 = [], it12 = 0, buf12 = null, start12 = null;

function setup() {
  createCanvas(windowWidth, windowHeight); pixelDensity(1);
  selfTest();
  buf12 = makeBuf(N12, N12); start12 = makeBuf(N12, N12);
  restart12();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function netMake12() { let L = []; for (let l = 0; l < 3; l++) L.push(convMake(CHS12[l], CHS12[l + 1], 1.2)); return L; }
function box3(x, n, c) { let N = n * n, out = new Float64Array(x.length); for (let q = 0; q < c; q++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let s = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s += x[q * N + ((j + dy + n) % n) * n + ((i + dx + n) % n)]; out[q * N + j * n + i] = s / 9; } return out; }
function blur121(x, n, c) { let N = n * n, out = new Float64Array(x.length), wt = [1, 2, 1]; for (let q = 0; q < c; q++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let s = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s += wt[dy + 1] * wt[dx + 1] * x[q * N + ((j + dy + n) % n) * n + ((i + dx + n) % n)]; out[q * N + j * n + i] = s / 16; } return out; }   // 1-2-1 のぼかし（向きを逆にしない）
function highPass(x, n) { let b = box3(x, n, 3); return x.map((v, i) => 2 * (v - b[i])); }   // 入口：まわりの平均との差（一様な色には反応しない）
function fwd12(net, x, n) { let Fs = [highPass(x, n)]; for (let l = 0; l < 3; l++) Fs.push(convFwd(net[l], Fs[l], n, n, DIL12[l]).map(Math.tanh)); return Fs; }
function objective(Fs, n, u, md) {      // ユニット u の反応：画像全体の平均（md 0）か、中心の 1 点（md 1）
  let N = n * n, F = Fs[3];
  if (md === 1) return F[u * N + (n >> 1) * n + (n >> 1)];
  let s = 0; for (let p = 0; p < N; p++) s += F[u * N + p]; return s / N;
}
function actGrad(net, x, n, u, md) {    // 反応と、画素についての勾配（手で書いた逆伝播）
  let Fs = fwd12(net, x, n), N = n * n, d = new Float64Array(CHS12[3] * N);
  if (md === 1) d[u * N + (n >> 1) * n + (n >> 1)] = 1; else for (let p = 0; p < N; p++) d[u * N + p] = 1 / N;
  for (let l = 2; l >= 0; l--) { let F = Fs[l + 1], dz = d.map((v, q) => v * (1 - F[q] * F[q])); d = convBwd(net[l], dz, n, n, DIL12[l]); }
  let b = box3(d, n, 3);                  // 入口（highPass）の逆伝播：3 × 3 の平均は左右対称なので、同じ計算でよい
  return { a: objective(Fs, n, u, md), g: d.map((v, i) => 2 * (v - b[i])) };
}
function ascend(net, x, n, u, md, lr) { // 1 歩：勾配を 1-2-1 で何回かならし、平均の大きさで割って、上る向きへ（画素は 0〜1）
  let r = actGrad(net, x, n, u, md), sm = r.g, m = 0;
  for (let k = 0; k < SMOOTH12; k++) sm = blur121(sm, n, 3);
  for (let v of sm) m += Math.abs(v);
  m = m / x.length + 1e-12;
  for (let i = 0; i < x.length; i++) x[i] = clampv(x[i] + (lr * sm[i]) / m, 0, 1);
  return r.a;
}
function startImg(k, n) {               // 始めの画像：自作の静物か、灰色のノイズ
  if (k === 0) { let rgb = stillLife(n, n, 0), x = new Float64Array(3 * n * n); for (let p = 0; p < n * n; p++) for (let c = 0; c < 3; c++) x[c * n * n + p] = rgb[3 * p + c]; return x; }
  let x = new Float64Array(3 * n * n); for (let i = 0; i < x.length; i++) x[i] = clampv(0.5 + 0.1 * randn(), 0, 1); return x;
}
function restart12(keepNet) {
  rngPush(seed12); if (!keepNet) net12 = netMake12(); rngPop();
  rngPush(seed12 + 77); x12 = startImg(init12, N12); rngPop();
  putRGB(start12, chwToRgb(x12, N12, N12), N12, N12); act12 = []; it12 = 0;
}

function draw() {
  greenBoard();
  hudTitle('ネットワークが好む模様：ユニットの反応が大きくなるように、画像を勾配で変える', '1〜6 ユニットを選ぶ　M 平均 ⇄ 中心の 1 点　I 始めの画像（静物 / ノイズ）　N 新しいネットワーク（種）　スペース 止める・動かす　S 保存');
  if (run12 && it12 < 2000) { let t0 = performance.now(); while (performance.now() - t0 < 6) { act12.push(ascend(net12, x12, N12, unit12, mode12, LR12)); it12++; } }
  putRGB(buf12, chwToRgb(x12, N12, N12), N12, N12);
  image(buf12, 40, 110, 520, 520);
  if (mode12 === 1) { noFill(); stroke(...SUN); strokeWeight(2); circle(40 + 260, 110 + 260, 30); }
  note('ユニット ' + (unit12 + 1) + ' / 6　' + (mode12 ? '中心の 1 点の反応（黄色の丸）' : '画像全体の平均の反応') + '　くり返し ' + it12, 40, 656, INK, 15);
  note('はじめの画像', 600, 124, DIMC, 13); image(start12, 600, 134, 144, 144);
  let px = 600, g = { x: px + 30, y: 330, w: 580, h: 200, x0: 0, x1: Math.max(100, act12.length), y0: Math.min(-1, ...act12.slice(0, 1)), y1: 1 };
  plotAxes(g, 'くり返し', '選んだユニットの反応（tanh なので −1〜1）', [0, g.x1], [g.y0, 0, 1].map((v) => +v.toFixed(2)));
  drawCurve(g, act12, SUN, 2);
  note('反応 ' + (act12.length ? fmtN(act12[act12.length - 1], 3) : '…') + '（はじめ ' + (act12.length ? fmtN(act12[0], 3) : '…') + '）　種 ' + seed12, px, 590, SUN, 15);
  note('層 1 は 3 × 3、層 2 は 1 つおき、層 3 は 3 つおきに見る → 最後のユニットは 15 × 15 の範囲を見る', px, 620, DIMC, 13);
  note('勾配は 1-2-1 のぼかしを ' + SMOOTH12 + ' 回かけてから使う（細かすぎるノイズをおさえる）', px, 642, DIMC, 13);
  note('平均を上げると模様が画像全体に、中心の 1 点だと中心のまわりにだけ現れる', px, 664, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if ('123456'.includes(key)) { unit12 = +key - 1; restart12(true); }
  if (key === 'm' || key === 'M') { mode12 = 1 - mode12; restart12(true); }
  if (key === 'i' || key === 'I') { init12 = 1 - init12; restart12(true); }
  if (key === 'n' || key === 'N') { seed12++; restart12(); }
  if (key === ' ') run12 = !run12;
  if (key === 's' || key === 'S') saveCanvas('dream_pattern', 'png');
  return false;
}

// やってみよう
// 1. 6 つのユニットをくらべよう。それぞれ、どんな模様（縞の向き、色、点）が「好き」？
// 2. M で中心の 1 点にすると、模様はどこまで広がる？ それはなぜ？（見る範囲 15 × 15）
// 3. ★ DIL12 を [1, 1, 1] にすると、模様の大きさはどう変わる？ SMOOTH12 を 0 や 10 にすると？
// 4. 反応を「小さく」する向き（lr をマイナス）に動かすと、何が出てくる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let n = 8; rngPush(121); let net = netMake12(), x = new Float64Array(3 * n * n); for (let i = 0; i < x.length; i++) x[i] = rnd();
  let worst = 0, nchk = 0;
  for (let md = 0; md < 2; md++) {
    let r = actGrad(net, x, n, 2, md);
    for (let t = 0; t < 10; t++) { let i = rndInt(x.length), keep = x[i], h = 1e-5; x[i] = keep + h; let ap = objective(fwd12(net, x, n), n, 2, md); x[i] = keep - h; let am = objective(fwd12(net, x, n), n, 2, md); x[i] = keep; if (Math.abs(r.g[i]) > 1e-6) { worst = Math.max(worst, relErr(r.g[i], (ap - am) / (2 * h))); nchk++; } }
  }
  rngPop();
  check('画素についての勾配（逆伝播）= 差分（平均と中心の両方で ' + nchk + ' 画素、相対誤差 ' + worst.toExponential(1) + ' < 1e-4）', nchk >= 8 && worst < 1e-4);
  let run = (u, md) => { rngPush(122); let nt = netMake12(), xx = startImg(1, 16); rngPop(); let a0 = objective(fwd12(nt, xx, 16), 16, u, md); for (let k = 0; k < 60; k++) ascend(nt, xx, 16, u, md, 3 * LR12); return [a0, objective(fwd12(nt, xx, 16), 16, u, md), hashQ(Array.from(xx))]; };
  let r0 = run(0, 0), r1 = run(3, 1), r0b = run(0, 0);
  check('大きめの歩幅で 60 歩上ると、選んだユニットの反応が上がる：平均 ' + fmtN(r0[0], 3) + ' → ' + fmtN(r0[1], 3) + '、中心 ' + fmtN(r1[0], 3) + ' → ' + fmtN(r1[1], 3), r0[1] > r0[0] + 0.05 && r1[1] > r1[0] + 0.1);
  check('同じ種 → 60 歩後の画像の指紋が一致', r0[2] === r0b[2]);
  rngPush(123); let nt = netMake12(), xx = startImg(1, 16); let Fs = fwd12(nt, xx, 16), inr = Fs.slice(1).every((F) => F.every((v) => v >= -1 && v <= 1)); rngPop();
  check('始めのノイズの画素は 0〜1、各層の反応は −1〜1', xx.every((v) => v >= 0 && v <= 1) && inr);
  reportSelfTest();
}

// ==================================================
// ここから下は「進化の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（温室：深い緑の地、ミントの白い文字、蘭の紫とひまわりの黄色）
const BG = [14, 26, 20];                 // 背景（深い緑）
const INK = [232, 246, 236];             // 文字（ミントがかった白）
const ORC = [214, 130, 232], SUN = [255, 204, 64], MINT = [120, 220, 170], CORAL = [255, 120, 100], SKY = [120, 186, 250];
const DIMC = [146, 176, 158], PANEL = [22, 40, 31], LINEC = [52, 84, 66], GRIDC = [20, 36, 28];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
let boardBuf = null;
function greenBoard() {                 // 深い緑の地にうすい点（一度だけ描いて使い回す）
  if (!boardBuf || boardBuf.width !== width || boardBuf.height !== height) {
    boardBuf = createGraphics(width, height); boardBuf.pixelDensity(1); boardBuf.background(...BG); boardBuf.noStroke(); boardBuf.fill(...GRIDC);
    for (let x = 20; x < width; x += 40) for (let y = 20; y < height; y += 40) boardBuf.circle(x, y, 3);
  }
  image(boardBuf, 0, 0);
}
function frameSel(x, y, w, h, col, sw) { noFill(); stroke(...col); strokeWeight(sw || 3); rect(x - 2, y - 2, w + 4, h + 4, 6); }
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 同じ作品をもう一度つくれる）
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
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 数の列の「指紋」：1e-6 に丸めた整数で FNV-1a ハッシュ（同じ遺伝子なら同じ指紋）
function hashQ(arr) {
  let h = 2166136261 >>> 0;
  let feed = (v) => {
    if (Array.isArray(v) || ArrayBuffer.isView(v)) { for (let u of v) feed(u); h = Math.imul(h ^ 59, 16777619) >>> 0; return; }
    if (typeof v === 'string') { for (let i = 0; i < v.length; i++) h = Math.imul(h ^ v.charCodeAt(i), 16777619) >>> 0; return; }
    let q = Math.round(v * 1e6);
    for (let k = 0; k < 4; k++) { h = Math.imul(h ^ (((q % 256) + 256) % 256), 16777619) >>> 0; q = Math.floor(q / 256); }
  };
  feed(arr); return ('0000000' + h.toString(16)).slice(-8);
}
// ---- 色の道具：t（0〜1）→ やわらかい色（コサインの配色）、HSV → RGB（どちらも 0〜1）
function cosPal(t, ph) { let a = 2 * Math.PI * (0.75 * t + ph); return [0.52 + 0.43 * Math.cos(a), 0.52 + 0.43 * Math.cos(a - 1.0), 0.52 + 0.43 * Math.cos(a - 2.0)]; }   // 位相を少しずつずらした 3 本の波
function hsv2rgb(h, s, v) {
  h = ((h % 1) + 1) % 1; let i = Math.floor(h * 6), f = h * 6 - i, p = v * (1 - s), q = v * (1 - f * s), t = v * (1 - (1 - f) * s);
  return [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][i % 6];
}
function putRGB(g, rgb, w, h) {         // 0〜1 の RGB 配列（w×h×3）→ 画像バッファ g（w×h）
  g.loadPixels(); let px = g.pixels;
  for (let i = 0; i < w * h; i++) { px[4 * i] = 255 * clampv(rgb[3 * i], 0, 1); px[4 * i + 1] = 255 * clampv(rgb[3 * i + 1], 0, 1); px[4 * i + 2] = 255 * clampv(rgb[3 * i + 2], 0, 1); px[4 * i + 3] = 255; }
  g.updatePixels();
}
function makeBuf(w, h) { let g = createGraphics(w, h); g.pixelDensity(1); return g; }
// ---- 自作の目標画像：空のグラデーション・太陽・丘・花びん・机（式で描く。写真や絵は読み込まない）
function stillLife(w, h, variant) {
  let out = new Float32Array(w * h * 3), v = variant || 0;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    let x = (i + 0.5) / w, y = (j + 0.5) / h, c;
    c = v === 1 ? [0.95 - 0.5 * y, 0.55 - 0.2 * y, 0.35 + 0.3 * y] : [0.35 + 0.4 * y, 0.6 + 0.25 * y, 0.85 - 0.1 * y];   // 空
    if ((x - 0.75) ** 2 + ((y - 0.28) * h / w) ** 2 < 0.012) c = v === 1 ? [0.98, 0.9, 0.55] : [1, 0.82, 0.25];   // 太陽
    if (y > 0.62 + 0.08 * Math.sin(6 * x + v)) c = [0.2 + 0.1 * x, 0.45 - 0.1 * y, 0.25];   // 丘
    let vx = (x - 0.32) / 0.11, vy = (y - 0.62) / 0.2;          // 花びん（だ円 + 首）
    if (vx * vx + vy * vy < 1 || (Math.abs(x - 0.32) < 0.04 && y > 0.36 && y < 0.5)) c = [0.75, 0.3 + 0.2 * vy, 0.6];
    if (y > 0.84) c = [0.45, 0.3, 0.2];                          // 机
    let o = 3 * (j * w + i); out[o] = c[0]; out[o + 1] = c[1]; out[o + 2] = c[2];
  }
  return out;
}
// ---- 3×3 のたたみこみ（画像の端は反対側につながる）。x は チャンネル × 高さ × 幅 の 1 列。dil = 間をあける幅
function convMake(cin, cout, sc) {
  let w = new Float64Array(cout * cin * 9), b = new Float64Array(cout);
  for (let i = 0; i < w.length; i++) w[i] = randn() * (sc || 1) / Math.sqrt(cin * 9);
  for (let i = 0; i < cout; i++) b[i] = 0.1 * randn();
  return { w, b, cin, cout };
}
function convFwd(cv, x, h, w, dil) {    // 戻り値：活性化の前の値（cout × h × w）
  let y = new Float64Array(cv.cout * h * w), n = h * w;
  for (let o = 0; o < cv.cout; o++) for (let c = 0; c < cv.cin; c++) for (let k = 0; k < 9; k++) {
    let wt = cv.w[(o * cv.cin + c) * 9 + k]; if (wt === 0) continue;
    let dy = (Math.floor(k / 3) - 1) * dil, dx = (k % 3 - 1) * dil;
    for (let j = 0; j < h; j++) { let jj = ((j + dy) % h + h) % h, ro = o * n + j * w, ri = c * n + jj * w; for (let i = 0; i < w; i++) y[ro + i] += wt * x[ri + ((i + dx) % w + w) % w]; }
  }
  for (let o = 0; o < cv.cout; o++) for (let p = 0; p < n; p++) y[o * n + p] += cv.b[o];
  return y;
}
function convBwd(cv, gy, h, w, dil) {   // 出力についての微分 → 入力についての微分（重みは学習しないので重みの微分は計算しない）
  let gx = new Float64Array(cv.cin * h * w), n = h * w;
  for (let o = 0; o < cv.cout; o++) for (let c = 0; c < cv.cin; c++) for (let k = 0; k < 9; k++) {
    let wt = cv.w[(o * cv.cin + c) * 9 + k]; if (wt === 0) continue;
    let dy = (Math.floor(k / 3) - 1) * dil, dx = (k % 3 - 1) * dil;
    for (let j = 0; j < h; j++) { let jj = ((j + dy) % h + h) % h, ro = o * n + j * w, ri = c * n + jj * w; for (let i = 0; i < w; i++) gx[ri + ((i + dx) % w + w) % w] += wt * gy[ro + i]; }
  }
  return gx;
}
function chwToRgb(x, h, w) { let out = new Float32Array(h * w * 3), n = h * w; for (let p = 0; p < n; p++) for (let c = 0; c < 3; c++) out[3 * p + c] = x[c * n + p]; return out; }
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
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
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function relErr(a, b) { return Math.abs(a - b) / Math.max(1e-6, Math.abs(a) + Math.abs(b)); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? MINT : CORAL)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
