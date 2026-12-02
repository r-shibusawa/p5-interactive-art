// ============================================
// 12 NeRF のしくみ（おもちゃ版）─ 空間の各点に「密度 σ」と「色 c」があるとして、光線に沿って足し合わせる（ボリュームレンダリング）
//   色 C = Σ T_i α_i c_i + T_N × 背景、α_i = 1 − exp(−σ_i δ)（そこで止まる割合）、T_i = Π_{j<i} (1 − α_j)（そこまで届く割合）
//   本物の NeRF はニューラルネット。ここでは 16×16×16 の小さなボクセル格子の σ と c を、8 枚の画像に合うように勾配降下（Adam）で学ぶ
//   学習に使っていない「新しい視点」から見た画像がだんだん正しくなる（光線追跡はシリーズ 36）
// スペース 学習 止める/再開 / R 最初から / ← → 視点を回す / A 自動で回る / 1 2 3 学習に使う画像 2・4・8 枚 / ↑↓ 学習率
// ============================================

const GN = 16;                          // ★ 格子の細かさ（GN×GN×GN）
const IMG = 24;                         // ★ 学習用の画像の大きさ（画素）
const NS = 32;                          // ★ 1 本の光線のサンプル数
const NOVEL = 56;                       // 新しい視点の画像の大きさ
const BGC = [0.05, 0.06, 0.09];         // 背景の色
const SIG_SCALE = 10;                   // σ = 10 × softplus(パラメータ)
let lr = 0.05;                          // ★ 学習率
let nViews = 8, views = [], rays = [], net, training = true, lossHist = [], iters = 0, spin = true, novelAng = 0.4;
let novelPix, truthPix, slicePix, probe = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  novelPix = makePix(NOVEL, NOVEL); truthPix = makePix(NOVEL, NOVEL); slicePix = makePix(GN, GN);
  restart();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

// ---- 本物の世界（式で書いた 3 つの物）。学習する側はこれを知らず、画像だけを見る
function trueField(p) {                 // → [σ, r, g, b]
  if (vLen(vSub(p, [-0.38, -0.25, 0.05])) < 0.42) return [30, 0.95, 0.3, 0.7];
  if (Math.abs(p[0] - 0.4) < 0.28 && Math.abs(p[1] + 0.1) < 0.4 && Math.abs(p[2] + 0.15) < 0.28) return [30, 0.3, 0.9, 0.55];
  if (vLen(vSub(p, [0.05, 0.45, 0.25])) < 0.25) return [30, 1, 0.78, 0.3];
  return [0, 0, 0, 0];
}
// ---- カメラ：原点を向き、半径 3.2 の円の上。光線 = { o, d }
function camRay(ang, hgt, sz, u, v) {
  let eye = [3.2 * Math.sin(ang), hgt, -3.2 * Math.cos(ang)], fw = vUnit(vMul(eye, -1)), rt = vUnit(vCross([0, 1, 0], fw)), up = vCross(fw, rt);
  let fl = sz / (2 * Math.tan(0.36)), x = (u + 0.5 - sz / 2) / fl, y = -(v + 0.5 - sz / 2) / fl;
  return { o: eye, d: vUnit(vAdd(fw, vAdd(vMul(rt, x), vMul(up, y)))) };
}
function boxSpan(o, d) {                // 光線が立方体 [−1, 1]³ を通る区間 [t0, t1]（通らなければ null）
  let t0 = 0, t1 = 1e9;
  for (let k = 0; k < 3; k++) { if (Math.abs(d[k]) < 1e-12) { if (Math.abs(o[k]) > 1) return null; continue; } let a = (-1 - o[k]) / d[k], b = (1 - o[k]) / d[k]; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); }
  return t0 < t1 ? [t0, t1] : null;
}
function cellOf(p, g) { let f = (x) => Math.min(g - 1, Math.max(0, Math.floor(((x + 1) / 2) * g))); return f(p[0]) + g * (f(p[1]) + g * f(p[2])); }
function softplus(a) { return a > 20 ? a : Math.log1p(Math.exp(a)); }
function sigm(a) { return 1 / (1 + Math.exp(-a)); }
// ---- ボクセル格子のモデル：dens[i] と col[3i..3i+2] が学習するパラメータ
function makeNet(g) { let n = g * g * g, m = { g, dens: new Float64Array(n).fill(-2), col: new Float64Array(3 * n), mo: null }; m.mo = adamState(4 * n); return m; }
// ★ ボリュームレンダリング：光線の上の NS 個のサンプルを手前から足す。field(p) → [σ, r, g, b] または 格子のセル番号
function renderRay(ry, m, keep) {
  let span = boxSpan(ry.o, ry.d), out = { c: BGC.slice(), T: [1], w: [], cells: [], sig: [], cs: [], dl: 0 };
  if (!span) return out;
  let dl = (span[1] - span[0]) / NS, Tr = 1, c = [0, 0, 0]; out.dl = dl;
  for (let i = 0; i < NS; i++) {
    let p = vAdd(ry.o, vMul(ry.d, span[0] + (i + 0.5) * dl)), sg, cc, cell = -1;
    if (m) { cell = cellOf(p, m.g); sg = SIG_SCALE * softplus(m.dens[cell]); cc = [sigm(m.col[3 * cell]), sigm(m.col[3 * cell + 1]), sigm(m.col[3 * cell + 2])]; }
    else { let f = trueField(p); sg = f[0]; cc = [f[1], f[2], f[3]]; }
    let al = 1 - Math.exp(-sg * dl), wi = Tr * al;
    for (let k = 0; k < 3; k++) c[k] += wi * cc[k];
    Tr *= 1 - al;
    if (keep) { out.w.push(wi); out.T.push(Tr); out.cells.push(cell); out.sig.push(sg); out.cs.push(cc); }
  }
  for (let k = 0; k < 3; k++) c[k] += Tr * BGC[k];
  out.c = c; return out;
}
// ★ 勾配（手で書いた逆伝播）：dC/dc_i = w_i、dC/dσ_i = δ (T_{i+1} c_i − (後ろの w_j c_j の合計 + T_N × 背景))
function rayGrad(ry, m, target, gD, gC) {
  let r = renderRay(ry, m, true), n = r.w.length, e = [0, 0, 0], loss = 0;
  for (let k = 0; k < 3; k++) { e[k] = r.c[k] - target[k]; loss += e[k] * e[k]; }
  if (!n) return loss;
  let behind = [r.T[n] * BGC[0], r.T[n] * BGC[1], r.T[n] * BGC[2]];
  for (let i = n - 1; i >= 0; i--) {
    let cell = r.cells[i], cc = r.cs[i], dS = 0;
    for (let k = 0; k < 3; k++) {
      dS += 2 * e[k] * r.dl * (r.T[i + 1] * cc[k] - behind[k]);
      gC[3 * cell + k] += 2 * e[k] * r.w[i] * cc[k] * (1 - cc[k]);            // × sigmoid の微分
    }
    gD[cell] += dS * SIG_SCALE * sigm(m.dens[cell]);                              // × softplus の微分
    for (let k = 0; k < 3; k++) behind[k] += r.w[i] * cc[k];
  }
  return loss;
}
function adamState(n) { return { m: new Float64Array(n), v: new Float64Array(n), k: 0 }; }
function trainBatch(m, batch, rate) {   // 光線のミニバッチ 1 つで Adam を 1 歩
  let n = m.dens.length, gD = new Float64Array(n), gC = new Float64Array(3 * n), loss = 0;
  for (let b of batch) loss += rayGrad(b.ry, m, b.c, gD, gC);
  let A = m.mo; A.k++; let b1 = 0.9, b2 = 0.999, c1 = 1 - Math.pow(b1, A.k), c2 = 1 - Math.pow(b2, A.k);
  for (let i = 0; i < 4 * n; i++) {
    let g = (i < n ? gD[i] : gC[i - n]) / batch.length;
    A.m[i] = b1 * A.m[i] + (1 - b1) * g; A.v[i] = b2 * A.v[i] + (1 - b2) * g * g;
    let upd = (rate * A.m[i]) / c1 / (Math.sqrt(A.v[i] / c2) + 1e-8);
    if (i < n) m.dens[i] = clampv(m.dens[i] - upd, -8, 8); else m.col[i - n] = clampv(m.col[i - n] - upd, -8, 8);
  }
  return loss / batch.length;
}
function makeViews(cnt, sz) {           // 学習用の画像：本物の世界を同じ方法で描く
  let out = [];
  for (let k = 0; k < cnt; k++) {
    let ang = (2 * Math.PI * k) / cnt + 0.2, hgt = k % 2 ? 1.3 : -0.4, px = [];
    for (let v = 0; v < sz; v++) for (let u = 0; u < sz; u++) { let ry = camRay(ang, hgt, sz, u, v); px.push({ ry, c: renderRay(ry, null, false).c }); }
    out.push({ ang, hgt, px });
  }
  return out;
}
function restart() {
  seedRng(12); net = makeNet(GN); views = makeViews(nViews, IMG); rays = []; for (let vw of views) rays.push(...vw.px);
  lossHist = []; iters = 0;
}

function draw() {
  background(...BG);
  if (training) for (let rep = 0; rep < 4; rep++) {
    let batch = []; for (let b = 0; b < 192; b++) batch.push(rays[Math.floor(rnd() * rays.length)]);
    let l = trainBatch(net, batch, lr); iters++; if (iters % 4 === 0) { lossHist.push(Math.log10(Math.max(1e-6, l))); if (lossHist.length > 400) lossHist.shift(); }
  }
  if (spin) novelAng += 0.01;
  hudTitle('NeRF のしくみ（おもちゃ版）：光線に沿って密度と色を足し、画像に合うように学ぶ', 'スペース 学習 ' + (training ? 'ON' : 'OFF') + '　R 最初から　← → 視点　A 自動 ' + (spin ? 'ON' : 'OFF') + '　1 2 3 学習の画像 2・4・8 枚（いま ' + nViews + '）　↑↓ 学習率 ' + fmtN(lr, 3) + '　学習 ' + iters + ' 回');
  // ---- 学習用の画像（本物）
  let tx = 30, ty = 110, ts = 3;
  note('学習に使う画像（本物を ' + nViews + ' 方向から）', tx, ty - 10, INK, 14);
  views.forEach((vw, k) => { let x = tx + (k % 4) * (IMG * ts + 8), y = ty + Math.floor(k / 4) * (IMG * ts + 8); drawRGB(vw.px.map((q) => q.c), IMG, x, y, ts); });
  // ---- 新しい視点：本物と学習中のモデル
  let hgt = 0.55 + 0.5 * Math.sin(novelAng * 0.7), nx = 30, ny = 340, ns = 4.2;
  for (let v = 0; v < NOVEL; v++) for (let u = 0; u < NOVEL; u++) {
    let ry = camRay(novelAng, hgt, NOVEL, u, v);
    setPix(novelPix, u, v, renderRay(ry, net, false).c.map((x) => 255 * clampv(x, 0, 1)));
    setPix(truthPix, u, v, renderRay(ry, null, false).c.map((x) => 255 * clampv(x, 0, 1)));
  }
  showPix(truthPix, nx, ny, NOVEL * ns, NOVEL * ns); showPix(novelPix, nx + NOVEL * ns + 20, ny, NOVEL * ns, NOVEL * ns);
  note('新しい視点：本物', nx, ny - 10, INK, 14); note('学習した格子（この向きは見ていない）', nx + NOVEL * ns + 20, ny - 10, LID, 14);
  // 1 本の光線の中身（マウスの画素。なければ中央）
  let mu = Math.floor((mouseX - nx - NOVEL * ns - 20) / ns), mv = Math.floor((mouseY - ny) / ns);
  if (!(mu >= 0 && mu < NOVEL && mv >= 0 && mv < NOVEL)) { mu = NOVEL / 2; mv = NOVEL / 2; }
  noFill(); stroke(...AMB); strokeWeight(2); rect(nx + NOVEL * ns + 20 + mu * ns - 2, ny + mv * ns - 2, ns + 4, ns + 4);
  probe = renderRay(camRay(novelAng, hgt, NOVEL, mu, mv), net, true);
  let gx = Math.max(560 + NOVEL * ns - 200, 30 + 2 * NOVEL * ns + 60), gw = width - gx - 40;
  let g1 = { x: gx, y: 120, w: gw, h: 170, x0: 0, x1: NS, y0: 0, y1: 1 };
  plotAxes(g1, 'サンプル i（手前 → 奥）', '黄の画素の光線：T_i = 届く割合（緑）、重み w_i = T_i α_i（マゼンタ）', [0, 8, 16, 24, 32], [0, 0.5, 1]);
  if (probe.w.length) {
    for (let i = 0; i < probe.w.length; i++) { noStroke(); fill(...MAG); let x = gX(g1, i), h = probe.w[i] * g1.h; rect(x + 1, g1.y + g1.h - h, g1.w / NS - 2, h); }
    drawCurve(g1, probe.T, LID, 2.5);
    note('Σ w_i = ' + fmtN(sumOf(probe.w), 3) + '（≤ 1）　残り T_N = ' + fmtN(probe.T[probe.T.length - 1], 3) + ' は背景の色', gx, g1.y + g1.h + 50, DIMC, 13);
  } else note('この光線は格子の箱を通らない（背景の色）', gx, g1.y + g1.h + 50, DIMC, 13);
  let g2 = { x: gx, y: 390, w: gw, h: 150, x0: 0, x1: 400, y0: -3.5, y1: -0.5 };
  plotAxes(g2, '学習の進み（×4 回）', '誤差（log10、学習用の光線 192 本の平均二乗）', [0, 100, 200, 300, 400], [-3, -2, -1]);
  drawCurve(g2, lossHist, AMB, 2);
  // 密度の格子を上から（各列の最大）
  for (let z = 0; z < GN; z++) for (let x = 0; x < GN; x++) { let mx = 0; for (let y = 0; y < GN; y++) mx = Math.max(mx, softplus(net.dens[x + GN * (y + GN * z)])); setPix(slicePix, x, GN - 1 - z, mixCol(PANEL, LID, clampv(mx / 3, 0, 1))); }
  showPix(slicePix, gx, 600, 150, 150);
  note('密度の格子を上から見た図（明るい緑 = 濃い）', gx, 592, INK, 13);
  note('学習の画像を 2 枚にすると、見ていない方向は', gx + 170, 640, DIMC, 13); note('うまく描けない（3 で 8 枚に戻す）', gx + 170, 660, DIMC, 13);
  note('本物の NeRF：ニューラルネット・数百枚の写真・何万回もの学習', gx + 170, 700, DIMC, 13);
  drawSelfTest();
}
function drawRGB(arr, sz, x, y, s) { noStroke(); for (let i = 0; i < arr.length; i++) { let c = arr[i]; fill(255 * c[0], 255 * c[1], 255 * c[2]); rect(x + (i % sz) * s, y + Math.floor(i / sz) * s, s, s); } }

function keyPressed() {
  if (key === ' ') training = !training;
  if (key === 'r' || key === 'R') restart();
  if (key === 'a' || key === 'A') spin = !spin;
  if (key === LEFT_ARROW) { novelAng -= 0.2; spin = false; }
  if (key === RIGHT_ARROW) { novelAng += 0.2; spin = false; }
  if (key === UP_ARROW) lr = Math.min(0.2, Math.round(lr * 2 * 1000) / 1000);
  if (key === DOWN_ARROW) lr = Math.max(0.005, Math.round((lr / 2) * 1000) / 1000);
  if (key === '1' || key === '2' || key === '3') { nViews = [2, 4, 8][Number(key) - 1]; restart(); }
  return false;
}

// やってみよう
// 1. 1 を押して学習の画像を 2 枚にしよう。新しい視点の画像はどこがおかしくなる？
// 2. 光線のグラフで、物に当たったところで T（緑）が急に下がるのを確かめよう。そこが「表面」
// 3. GN を 8 や 24 にすると、細かさと学習の速さはどう変わる？
// 4. trueField に 4 つめの物を足してみよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(720);
  let m = makeNet(4); for (let i = 0; i < m.dens.length; i++) m.dens[i] = rndIn(-1.5, 1.5); for (let i = 0; i < m.col.length; i++) m.col[i] = rndIn(-2, 2);
  let okW = true, okT = true, okSum = true;
  for (let k = 0; k < 60; k++) {
    let r = renderRay(camRay(rndIn(0, 6.3), rndIn(-1, 1.5), 8, rndInt(0, 7), rndInt(0, 7)), m, true);
    if (sumOf(r.w) > 1 + 1e-12) okW = false;
    for (let i = 1; i < r.T.length; i++) if (r.T[i] > r.T[i - 1] + 1e-15) okT = false;
    if (r.w.length && !near(sumOf(r.w) + r.T[r.T.length - 1], 1, 1e-12)) okSum = false;
  }
  check('重みの合計 Σ w_i ≤ 1（60 本の光線）', okW);
  check('届く割合 T_i は光線に沿って増えない', okT);
  check('Σ w_i + T_N = 1（光は「どこかで止まる」か「背景まで届く」）', okSum);
  // 勾配 = 有限差分
  let ry = camRay(0.7, 0.4, 8, 4, 3), tgt = [0.2, 0.7, 0.4], n = m.dens.length, gD = new Float64Array(n), gC = new Float64Array(3 * n);
  rayGrad(ry, m, tgt, gD, gC);
  let lossOf = () => { let c = renderRay(ry, m, false).c; return (c[0] - tgt[0]) ** 2 + (c[1] - tgt[1]) ** 2 + (c[2] - tgt[2]) ** 2; };
  let cells = [...new Set(renderRay(ry, m, true).cells)], worst = 0, cnt = 0;
  for (let cell of cells.slice(0, 4)) for (let which of ['d', 'c']) {
    let arr = which === 'd' ? m.dens : m.col, idx = which === 'd' ? cell : 3 * cell + 1, g = which === 'd' ? gD[cell] : gC[3 * cell + 1], h = 1e-6, keep = arr[idx];
    arr[idx] = keep + h; let lp = lossOf(); arr[idx] = keep - h; let lm = lossOf(); arr[idx] = keep;
    let fd = (lp - lm) / (2 * h); worst = Math.max(worst, Math.abs(fd - g) / Math.max(1e-6, Math.abs(fd) + Math.abs(g))); cnt++;
  }
  check('手で書いた勾配 = 有限差分（密度と色 ' + cnt + ' 個、相対誤差 < 1e-4）', cnt >= 4 && worst < 1e-4);
  let empty = makeNet(4); empty.dens.fill(-30);
  check('密度がほぼ 0 の格子：色 = 背景の色', maxDiff(renderRay(ry, empty, false).c, BGC) < 1e-9);
  let wall = makeNet(4); wall.dens.fill(8); wall.col.fill(0); for (let i = 0; i < 64; i++) wall.col[3 * i] = 8;
  let cw = renderRay(ry, wall, false).c;
  check('とても濃い格子：最初のセルで止まり、そのセルの色になる', near(cw[0], sigm(8), 1e-6) && near(cw[1], 0.5, 1e-6));
  // 小さな学習：誤差が下がる
  let mm = makeNet(6), vv = makeViews(2, 6), rs = []; for (let w of vv) rs.push(...w.px);
  let lossAll = () => { let s = 0; for (let q of rs) { let c = renderRay(q.ry, mm, false).c; s += (c[0] - q.c[0]) ** 2 + (c[1] - q.c[1]) ** 2 + (c[2] - q.c[2]) ** 2; } return s / rs.length; };
  let l0 = lossAll(); for (let k = 0; k < 40; k++) trainBatch(mm, rs, 0.05); let l1 = lossAll();
  check('6×6×6 の格子・画像 2 枚で 40 回学習：誤差が下がる（' + fmtN(l0, 4) + ' → ' + fmtN(l1, 4) + '）', l1 < l0 && noNaN(mm.dens));
  reportSelfTest();
}
function maxDiff(a, b) { let d = 0; for (let i = 0; i < a.length; i++) d = Math.max(d, Math.abs(a[i] - b[i])); return d; }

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
// ---- 3 次元のベクトルと回転（行列は 3×3 の配列 [[..],[..],[..]]）
function vAdd(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
function vSub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function vMul(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
function vDot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function vCross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function vLen(a) { return Math.hypot(a[0], a[1], a[2]); }
function vUnit(a) { let L = vLen(a) || 1; return [a[0] / L, a[1] / L, a[2] / L]; }
function mMul(A, B) { let C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) C[i][j] += A[i][k] * B[k][j]; return C; }
function mVec(A, v) { return [A[0][0] * v[0] + A[0][1] * v[1] + A[0][2] * v[2], A[1][0] * v[0] + A[1][1] * v[1] + A[1][2] * v[2], A[2][0] * v[0] + A[2][1] * v[1] + A[2][2] * v[2]]; }
function mTr(A) { return [[A[0][0], A[1][0], A[2][0]], [A[0][1], A[1][1], A[2][1]], [A[0][2], A[1][2], A[2][2]]]; }
function mDet(A) { return A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1]) - A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0]) + A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0]); }
function rotXm(a) { let c = Math.cos(a), s = Math.sin(a); return [[1, 0, 0], [0, c, -s], [0, s, c]]; }
function rotYm(a) { let c = Math.cos(a), s = Math.sin(a); return [[c, 0, s], [0, 1, 0], [-s, 0, c]]; }
function rotZm(a) { let c = Math.cos(a), s = Math.sin(a); return [[c, -s, 0], [s, c, 0], [0, 0, 1]]; }
function orthoErr(A) {                 // RᵀR と単位行列のずれ（回転なら 0）
  let P = mMul(mTr(A), A), e = 0; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) e = Math.max(e, Math.abs(P[i][j] - (i === j ? 1 : 0))); return e;
}
// ---- 見るための視点（自前の透視投影）。世界は y が上。yaw = 左右に回す、pitch = 見下ろす角度
function makeView(yaw, pitch, dist, f, cx, cy, target) {
  return { rot: mMul(rotXm(-pitch), rotYm(yaw)), dist, f, cx, cy, tg: target || [0, 0, 0] };
}
function viewCam(vw, p) { let q = mVec(vw.rot, vSub(p, vw.tg)); return [q[0], -q[1], q[2] + vw.dist]; }   // 視点のカメラ座標（z = 奥行き）
function viewPt(vw, p) {               // 画面の [x, y, 奥行き]。視点の後ろなら null
  let c = viewCam(vw, p); if (c[2] < 0.05) return null;
  return [vw.cx + (vw.f * c[0]) / c[2], vw.cy + (vw.f * c[1]) / c[2], c[2]];
}
function viewLine(vw, a, b) {          // 線分を描く（視点の手前で切る）
  let ca = viewCam(vw, a), cb = viewCam(vw, b), nz = 0.05;
  if (ca[2] < nz && cb[2] < nz) return;
  if (ca[2] < nz) { let u = (nz - ca[2]) / (cb[2] - ca[2]); ca = [ca[0] + (cb[0] - ca[0]) * u, ca[1] + (cb[1] - ca[1]) * u, nz]; }
  if (cb[2] < nz) { let u = (nz - cb[2]) / (ca[2] - cb[2]); cb = [cb[0] + (ca[0] - cb[0]) * u, cb[1] + (ca[1] - cb[1]) * u, nz]; }
  line(vw.cx + (vw.f * ca[0]) / ca[2], vw.cy + (vw.f * ca[1]) / ca[2], vw.cx + (vw.f * cb[0]) / cb[2], vw.cy + (vw.f * cb[1]) / cb[2]);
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
