// ============================================
// 13 ガウシアン・スプラッティング（2D おもちゃ版）─ 絵を「ぼんやりした楕円（ガウス分布）」の重ね合わせで表す
//   楕円 i は 位置 μ・形（2 方向の大きさと回転）・色 c・不透明度 o を持つ。画素 p での不透明さ α_i = o_i exp(−½ dᵀΣ⁻¹d)（d = p − μ）
//   手前から順に重ねる：色 = Σ T_i α_i c_i + T_N × 背景、T_i = Π_{j<i}(1 − α_j)（12 の NeRF と同じ式）。奥から順に重ねても同じ結果
//   目標の絵との差の二乗が小さくなるように、全部のパラメータを勾配降下（Adam）で動かす。本物の 3DGS は 3D の楕円体を何十万個も使う
// スペース 学習 止める/再開 / R 最初から / ↑↓ 楕円の数 / E 楕円の輪郭 / 1 2 3 目標の絵
// ============================================

const TS = 40;                          // ★ 目標の絵の大きさ（画素）
let nG = 64;                            // ★ 楕円の数
let training = true, showEll = true, picture = 1, gs = [], adam = null, target = null, lossHist = [], iters = 0, outPix, tgtPix;
const BG2 = [0.05, 0.06, 0.09];         // 背景の色
const LR = [0.25, 0.25, 0.04, 0.04, 0.05, 0.06, 0.06, 0.06, 0.06];   // ★ 学習率：μx μy 大きさx 大きさy 回転 r g b 不透明度

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  outPix = makePix(TS, TS); tgtPix = makePix(TS, TS); restart();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function makeTarget(k, n) {             // 目標の絵（式で描く）
  let out = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let u = (x + 0.5) / n, v = (y + 0.5) / n, c;
    if (k === 1) {                      // 家と太陽
      c = v < 0.65 ? [0.25 + 0.3 * v, 0.45 + 0.3 * v, 0.85] : [0.25, 0.6, 0.3];
      if (Math.hypot(u - 0.78, v - 0.2) < 0.11) c = [1, 0.85, 0.3];
      if (u > 0.2 && u < 0.55 && v > 0.45 && v < 0.75) c = [0.9, 0.85, 0.75];
      if (v > 0.25 && v <= 0.45 && Math.abs(u - 0.375) < (v - 0.25) * 1.1) c = [0.8, 0.25, 0.25];
      if (u > 0.32 && u < 0.42 && v > 0.58 && v < 0.75) c = [0.4, 0.25, 0.15];
    } else if (k === 2) {               // 同心円
      let r = Math.hypot(u - 0.5, v - 0.5); c = Math.floor(r * 10) % 2 ? [0.95, 0.3, 0.6] : [0.2, 0.8, 0.6];
    } else c = [0.5 + 0.5 * Math.sin(6 * u), 0.5 + 0.5 * Math.sin(5 * v + 1), 0.5 + 0.5 * Math.cos(4 * (u + v))];   // なめらかな模様
    out.push(c);
  }
  return out;
}
function sigm(a) { return 1 / (1 + Math.exp(-a)); }
// 楕円のパラメータ g = [μx, μy, log 大きさx, log 大きさy, 回転, 色 r g b（の生の値）, 不透明度（の生の値）]。並び順 = 奥行き（手前から）
function initGauss(n, size, sd) {
  seedRng(sd); let out = [];
  for (let i = 0; i < n; i++) out.push([rndIn(0, size), rndIn(0, size), Math.log(size / Math.sqrt(n) * 0.7), Math.log(size / Math.sqrt(n) * 0.7), rndIn(0, Math.PI), randn() * 0.5, randn() * 0.5, randn() * 0.5, 0]);
  return out;
}
function prep(G) {                      // 楕円ごとの cos・sin・大きさ・色を先に計算しておく（画素ごとに計算し直さない）
  return G.map((g) => ({ mx: g[0], my: g[1], c: Math.cos(g[4]), s: Math.sin(g[4]), sx: Math.exp(g[2]), sy: Math.exp(g[3]), o: sigm(g[8]), cc: [sigm(g[5]), sigm(g[6]), sigm(g[7])] }));
}
function alphaAt(e, px, py) {           // → [α, u, v, q]。q > 40（α < 1e-9）は 0 とみなす
  let dx = px - e.mx, dy = py - e.my, u = e.c * dx + e.s * dy, v = -e.s * dx + e.c * dy, q = (u * u) / (e.sx * e.sx) + (v * v) / (e.sy * e.sy);
  return [q > 40 ? 0 : Math.min(0.99, e.o * Math.exp(-0.5 * q)), u, v, q];
}
// ★ 1 画素の色：手前から順に重ねる（P = prep(G)）
function renderPixel(P, px, py, keep) {
  let Tr = 1, col = [0, 0, 0], rec = keep ? [] : null;
  for (let i = 0; i < P.length; i++) {
    let a = alphaAt(P[i], px, py), cc = P[i].cc;
    if (a[0] > 0) for (let k = 0; k < 3; k++) col[k] += Tr * a[0] * cc[k];
    if (keep) rec.push({ a, cc, T: Tr });
    Tr *= 1 - a[0];
  }
  for (let k = 0; k < 3; k++) col[k] += Tr * BG2[k];
  return { col, rec, TN: Tr };
}
function renderBackToFront(G, px, py) { let P = prep(G), col = BG2.slice(); for (let i = G.length - 1; i >= 0; i--) { let a = alphaAt(P[i], px, py)[0]; for (let k = 0; k < 3; k++) col[k] = a * sigm(G[i][5 + k]) + (1 - a) * col[k]; } return col; }   // 奥から「上に重ねる」
// ★ 誤差と勾配（手で書いた逆伝播）。dC/dα_i = T_i c_i − (後ろの色の合計) / (1 − α_i)
function lossGrad(G, tgt, n, grads) {
  let loss = 0, P = prep(G);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let r = renderPixel(P, x + 0.5, y + 0.5, !!grads), t = tgt[y * n + x], e = [r.col[0] - t[0], r.col[1] - t[1], r.col[2] - t[2]];
    loss += e[0] * e[0] + e[1] * e[1] + e[2] * e[2];
    if (!grads) continue;
    let behind = [r.TN * BG2[0], r.TN * BG2[1], r.TN * BG2[2]];
    for (let i = G.length - 1; i >= 0; i--) {
      let { a, cc, T: Ti } = r.rec[i], al = a[0], gr = grads[i], dA = 0;
      for (let k = 0; k < 3; k++) { dA += 2 * e[k] * (Ti * cc[k] - behind[k] / (1 - al)); gr[5 + k] += 2 * e[k] * Ti * al * cc[k] * (1 - cc[k]); }
      for (let k = 0; k < 3; k++) behind[k] += Ti * al * cc[k];
      if (al >= 0.99 || al === 0) continue;                          // 上限で止まっている所・遠すぎる所は動かない
      let [, u, v] = a, ep = P[i], sx = ep.sx, sy = ep.sy, o = ep.o, c = ep.c, s = ep.s, dq = -0.5 * al * dA;   // dL/dq
      gr[0] += dq * -(2 * u * c / (sx * sx) - 2 * v * s / (sy * sy));
      gr[1] += dq * -(2 * u * s / (sx * sx) + 2 * v * c / (sy * sy));
      gr[2] += dq * (-2 * u * u / (sx * sx)); gr[3] += dq * (-2 * v * v / (sy * sy));
      gr[4] += dq * 2 * u * v * (1 / (sx * sx) - 1 / (sy * sy));
      gr[8] += dA * al * (1 - o);                                     // α = o·exp(…)、do/draw = o(1 − o)
    }
  }
  return loss / (n * n);
}
function adamStep(G, A, tgt, n) {
  let grads = G.map(() => new Array(9).fill(0)), loss = lossGrad(G, tgt, n, grads); A.k++;
  for (let i = 0; i < G.length; i++) for (let j = 0; j < 9; j++) {
    let g = grads[i][j] / (n * n), m = (A.m[i][j] = 0.9 * A.m[i][j] + 0.1 * g), v = (A.v[i][j] = 0.999 * A.v[i][j] + 0.001 * g * g);
    G[i][j] -= (LR[j] * m) / (1 - Math.pow(0.9, A.k)) / (Math.sqrt(v / (1 - Math.pow(0.999, A.k))) + 1e-8);
    if (j === 2 || j === 3) G[i][j] = clampv(G[i][j], Math.log(0.4), Math.log(n / 2));
    if (j <= 1) G[i][j] = clampv(G[i][j], -2, n + 2);
  }
  return loss;
}
function restart() {
  target = makeTarget(picture, TS); gs = initGauss(nG, TS, 13); adam = { m: gs.map(() => new Array(9).fill(0)), v: gs.map(() => new Array(9).fill(0)), k: 0 }; lossHist = []; iters = 0;
  target.forEach((c, i) => setPix(tgtPix, i % TS, Math.floor(i / TS), c.map((x) => 255 * x)));
}

function draw() {
  background(...BG);
  if (training) { let reps = nG <= 16 ? 3 : nG <= 32 ? 2 : 1; for (let r = 0; r < reps; r++) { let l = adamStep(gs, adam, target, TS); iters++; if (iters % 2 === 0) { lossHist.push(Math.log10(Math.max(1e-5, l))); if (lossHist.length > 500) lossHist.shift(); } } }
  let PP = prep(gs); for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) setPix(outPix, x, y, renderPixel(PP, x + 0.5, y + 0.5, false).col.map((v) => 255 * clampv(v, 0, 1)));
  hudTitle('ガウシアン・スプラッティング（2D おもちゃ版）：半透明の楕円を重ねて絵を作る', 'スペース 学習 ' + (training ? 'ON' : 'OFF') + '　R 最初から　↑↓ 楕円の数 ' + nG + '　E 輪郭 ' + (showEll ? 'ON' : 'OFF') + '　1 2 3 目標の絵　学習 ' + iters + ' 回');
  let sc = Math.min(8.5, (width - 140) / (3 * TS)), x1 = 30, y1 = 112, x2 = x1 + TS * sc + 30;
  showPix(tgtPix, x1, y1, TS * sc, TS * sc); showPix(outPix, x2, y1, TS * sc, TS * sc);
  note('目標の絵 ' + TS + '×' + TS, x1, y1 - 10, INK, 14); note('楕円 ' + nG + ' 個を重ねた絵（白い線 = 楕円の 1σ の輪郭）', x2, y1 - 10, LID, 14);
  if (showEll) {
    drawingContext.save(); drawingContext.beginPath(); drawingContext.rect(x2, y1, TS * sc, TS * sc); drawingContext.clip();   // 絵の外ははみ出さない
    noFill(); strokeWeight(1);
    for (let g of gs) { stroke(255, 255, 255, 40 + 140 * sigm(g[8])); push(); translate(x2 + g[0] * sc, y1 + g[1] * sc); rotate(g[4]); ellipse(0, 0, 2 * Math.exp(g[2]) * sc, 2 * Math.exp(g[3]) * sc); pop(); }
    drawingContext.restore();
  }
  let gx = x2 + TS * sc + 50, gw = width - gx - 40;
  if (gw > 160) {
    let g = { x: gx, y: 130, w: gw, h: 200, x0: 0, x1: 500, y0: -3, y1: -0.5 };
    plotAxes(g, '学習の進み（×2 回）', '誤差（画素の色の差の二乗平均、log10）', [0, 250, 500], [-3, -2, -1]);
    drawCurve(g, lossHist, AMB, 2);
    let ty = g.y + g.h + 60;
    note('1 つの楕円のパラメータは 9 個', gx, ty, INK, 14);
    note('位置 2・大きさ 2・回転 1・色 3・不透明度 1', gx, ty + 22, DIMC, 13);
    note('全部で ' + 9 * nG + ' 個を、勾配で少しずつ動かす', gx, ty + 44, DIMC, 13);
    note('数を増やすと細かい所まで描ける（↑）', gx, ty + 74, DIMC, 13);
    note('NeRF（12）は光線ごとに空間を調べるが、', gx, ty + 104, DIMC, 13);
    note('こちらは楕円を画面に「ぺたっと」置くだけ → 速い', gx, ty + 124, DIMC, 13);
  }
  drawSelfTest();
}

function keyPressed() {
  if (key === ' ') training = !training;
  if (key === 'r' || key === 'R') restart();
  if (key === 'e' || key === 'E') showEll = !showEll;
  if (key === UP_ARROW) { nG = Math.min(128, nG * 2); restart(); }
  if (key === DOWN_ARROW) { nG = Math.max(8, nG / 2); restart(); }
  if (key === '1' || key === '2' || key === '3') { picture = Number(key); restart(); }
  return false;
}

// やってみよう
// 1. 楕円を 8 個にすると、どんな絵になる？ 128 個では？
// 2. 2（同心円）は楕円でまねしやすい？ 細い輪はどう表される？
// 3. LR の不透明度の学習率を 0 にすると（全部半分すきとおったまま）どうなる？
// 4. 楕円の輪郭を見ながら学習を止めて、1 つ 1 つの楕円が何を担当しているか見よう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let n = 10, G = initGauss(6, n, 5), tgt = makeTarget(1, n);
  let okT = true, okW = true, eq = 0;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let r = renderPixel(prep(G), x + 0.5, y + 0.5, true), ws = 0; for (let k = 0; k < r.rec.length; k++) { ws += r.rec[k].T * r.rec[k].a[0]; if (k && r.rec[k].T > r.rec[k - 1].T + 1e-15) okT = false; }
    if (ws + r.TN > 1 + 1e-12 || ws > 1 + 1e-12) okW = false;
    let b = renderBackToFront(G, x + 0.5, y + 0.5); eq = Math.max(eq, Math.abs(b[0] - r.col[0]), Math.abs(b[1] - r.col[1]), Math.abs(b[2] - r.col[2]));
  }
  check('届く割合 T_i は重ねるたびに増えない', okT);
  check('重み Σ T_i α_i ≤ 1（残りは背景）', okW);
  check('手前から足す式 = 奥から順に「上に重ねる」式（1e-12）', eq < 1e-12);
  G.forEach((g, i) => (g[3] += 0.1 * (i + 1)));                 // 楕円の形を少しずつ変える（円だと回転の勾配が 0 になる）
  let grads = G.map(() => new Array(9).fill(0)); lossGrad(G, tgt, n, grads);
  let worst = 0, cnt = 0;
  for (let i of [0, 2, 5]) for (let j = 0; j < 9; j++) {
    let h = 1e-6, keep = G[i][j]; G[i][j] = keep + h; let lp = lossGrad(G, tgt, n, null); G[i][j] = keep - h; let lm = lossGrad(G, tgt, n, null); G[i][j] = keep;
    let fd = ((lp - lm) / (2 * h)) * n * n, an = grads[i][j]; worst = Math.max(worst, Math.abs(fd - an) / (Math.abs(fd) + Math.abs(an) + 1e-3)); cnt++;
  }
  check('手で書いた勾配 = 有限差分（楕円 3 個 × 9 パラメータ、相対誤差 ' + worst.toExponential(1) + ' < 1e-4）', worst < 1e-4);
  let one = [[5, 5, Math.log(30), Math.log(30), 0, 3, -3, 0, 4.5]], c1 = renderPixel(prep(one), 5, 5, false).col, a1 = Math.min(0.99, sigm(4.5));
  check('大きな楕円 1 つのまん中：色 = α × 楕円の色 + (1 − α) × 背景', near(c1[0], a1 * sigm(3) + (1 - a1) * BG2[0], 1e-12) && near(c1[2], a1 * 0.5 + (1 - a1) * BG2[2], 1e-12));
  let A = { m: G.map(() => new Array(9).fill(0)), v: G.map(() => new Array(9).fill(0)), k: 0 }, l0 = lossGrad(G, tgt, n, null);
  for (let k = 0; k < 30; k++) adamStep(G, A, tgt, n);
  let l1 = lossGrad(G, tgt, n, null);
  check('楕円 6 個・10×10 の絵で 30 回学習：誤差が下がる（' + fmtN(l0, 4) + ' → ' + fmtN(l1, 4) + '）', l1 < l0 && G.every((g) => noNaN(g)));
  reportSelfTest();
}

// ==================================================
// ここから下は「空間知覚の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（点群の夜：黒い夜空に、LiDAR の緑と深さのマゼンタ）
const BG = [10, 12, 17];                // 背景（ほぼ黒）
const INK = [236, 240, 245];            // 文字（白）
const LID = [70, 236, 140], MAG = [226, 72, 176], SKY = [90, 180, 245], AMB = [250, 196, 84], VIO = [160, 132, 245], CORAL = [250, 120, 100];
const DIMC = [140, 148, 162], PANEL = [24, 28, 37], LINEC = [58, 66, 82];
function clampv(v, a, b) { return v < a ? a : v > b ? b : v !== v ? a : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(tt, sub) {            // 左上の見出しと操作の説明
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(tt, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { noStroke(); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function mixCol(a, b, u) { return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; }
// ★ 深さの色：近い = マゼンタ → 紫 → 青 → 遠い = 緑（u = 0〜1）
const DEPTH_STOPS = [[255, 80, 190], [170, 90, 245], [70, 150, 245], [50, 210, 190], [90, 240, 120]];
function depthCol(u) {
  u = clampv(u, 0, 1) * (DEPTH_STOPS.length - 1); let i = Math.min(DEPTH_STOPS.length - 2, Math.floor(u));
  return mixCol(DEPTH_STOPS[i], DEPTH_STOPS[i + 1], u - i);
}
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 実験をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数（mulberry32）
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let a = rngState;
  a = Math.imul(a ^ (a >>> 15), a | 1);
  a ^= a + Math.imul(a ^ (a >>> 7), a | 61);
  return ((a ^ (a >>> 14)) >>> 0) / 4294967296;
}
function rndInt(a, b) { return a + Math.floor(rnd() * (b - a + 1)); }
function rndIn(a, b) { return a + (b - a) * rnd(); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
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
function drawCurve(g, arr, col, sw, xOff) {   // arr[i] を x = i (+ xOff) に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, i + (xOff || 0)), gY(g, arr[i])]);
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
// ---- 画素の道具：小さな画像を配列で計算して、拡大して描く（たくさんの点を 1 つずつ描くより速い）
function makePix(w, h) { let im = createImage(w, h); im.loadPixels(); return im; }
function setPix(im, x, y, c, a) { let i = 4 * (y * im.width + x); im.pixels[i] = c[0]; im.pixels[i + 1] = c[1]; im.pixels[i + 2] = c[2]; im.pixels[i + 3] = a === undefined ? 255 : a; }
function showPix(im, x, y, w, h) { im.updatePixels(); push(); noSmooth(); image(im, x, y, w, h); pop(); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function noNaN(v) { return Array.isArray(v) || ArrayBuffer.isView(v) ? Array.from(v).every(noNaN) : !(typeof v === 'number' && v !== v); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? LID : [255, 90, 90])); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
