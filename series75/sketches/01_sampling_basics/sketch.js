// ============================================
// 01 分布から引くとは ─ 0〜1 の一様乱数 u しか持っていないとき、好きな形の分布（山が 2 つ）から x を引く 2 つの方法。
// 逆関数法：累積分布 F(x) を作り、u = F(x) となる x を返す（u を縦軸から横へ、曲線に当たったら下へ）。
// 棄却法：x を一様に引き、高さ p(x) の下に入ったときだけ採用する。どちらもヒストグラムが目標の形に近づく。
// 生成モデルは、この「ただの乱数 → ほしい分布」の変換を、何十次元・何百次元でデータから学ぶもの。
// ← → 山の間かく / ↑↓ 1 コマに引く数 / スペース 2000 回まとめて / R やり直す
// ============================================

const XL = -3, XR = 3, NGRID = 601, NBINS = 40;          // ★ x の範囲、累積分布を作る細かさ、ヒストグラムの区切り
let sep = 1.15, perFrame = 20, pdfG = [], cdfG = [], pmax = 0, mEnv = 1;
let invX = [], rejX = [], rejTried = 0, lastU = [], lastRej = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  rebuild();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function npdf(x, m, s) { return Math.exp(-0.5 * ((x - m) / s) ** 2) / (s * Math.sqrt(2 * Math.PI)); }
function targetPdf(x, sp) { return 0.35 * npdf(x, -sp, 0.45) + 0.65 * npdf(x, sp * 0.95, 0.6); }   // ★ 目標の分布（山 2 つ）
function makeTables(sp) {                // 格子の上で密度と累積分布（台形の和、最後がちょうど 1 になるように割る）
  let p = [], c = [0], h = (XR - XL) / (NGRID - 1);
  for (let i = 0; i < NGRID; i++) p.push(targetPdf(XL + i * h, sp));
  for (let i = 1; i < NGRID; i++) c.push(c[i - 1] + 0.5 * h * (p[i - 1] + p[i]));
  let tot = c[NGRID - 1]; return { p: p.map((v) => v / tot), c: c.map((v) => v / tot) };
}
function rebuild() {
  let tb = makeTables(sep); pdfG = tb.p; cdfG = tb.c; pmax = Math.max(...pdfG); mEnv = (pmax * 1.05) / (1 / (XR - XL));
  seedRng(7501); invX = []; rejX = []; rejTried = 0; lastU = []; lastRej = [];
}
function invCdf(u, c) {                  // ★ 逆関数法：c[i] ≤ u < c[i+1] の i を二分探索 → 間は直線でつなぐ
  let lo = 0, hi = c.length - 1;
  while (hi - lo > 1) { let mid = (lo + hi) >> 1; if (c[mid] <= u) lo = mid; else hi = mid; }
  let f = c[hi] > c[lo] ? (u - c[lo]) / (c[hi] - c[lo]) : 0;
  return XL + ((lo + clampv(f, 0, 1)) * (XR - XL)) / (c.length - 1);
}
function pdfAt(x) { let fi = ((x - XL) / (XR - XL)) * (NGRID - 1), i = clampv(Math.floor(fi), 0, NGRID - 2), f = fi - i; return pdfG[i] * (1 - f) + pdfG[i + 1] * f; }
function rejectOnce() {                  // ★ 棄却法：x を一様に、高さ v を 0〜M·q(x) で一様に。v < p(x) なら採用
  let x = XL + (XR - XL) * rnd(), v = rnd() * mEnv * (1 / (XR - XL)); rejTried++;
  return { x, v, ok: v < pdfAt(x) };
}
function drawSome(n) {
  for (let k = 0; k < n; k++) {
    let u = rnd(), x = invCdf(u, cdfG); invX.push(x); lastU.push([u, x]);
    let r = rejectOnce(); if (r.ok) rejX.push(r.x); lastRej.push(r);
  }
  if (lastU.length > 12) lastU.splice(0, lastU.length - 12);
  if (lastRej.length > 300) lastRej.splice(0, lastRej.length - 300);
}
function histOf(xs) { let h = new Array(NBINS).fill(0); for (let x of xs) h[clampv(Math.floor(((x - XL) / (XR - XL)) * NBINS), 0, NBINS - 1)]++; return h; }
function binProbs() { let b = []; for (let j = 0; j < NBINS; j++) b.push(cdfG[Math.round(((j + 1) * (NGRID - 1)) / NBINS)] - cdfG[Math.round((j * (NGRID - 1)) / NBINS)]); return b; }
function tvDist(h, n, pb) { let s = 0; for (let j = 0; j < NBINS; j++) s += Math.abs(h[j] / Math.max(1, n) - pb[j]); return 0.5 * s; }
function drawHist(g, xs, col) {          // ヒストグラム（密度にそろえる）と目標の曲線
  let h = histOf(xs), bw = (XR - XL) / NBINS;
  noStroke(); fill(col[0], col[1], col[2], 150);
  for (let j = 0; j < NBINS; j++) { let d = h[j] / Math.max(1, xs.length) / bw; rect(gX(g, XL + j * bw) + 1, gY(g, d), g.w / NBINS - 2, g.y + g.h - gY(g, d)); }
  drawCurve(g, pdfG, VERM, 2.5, 0, pdfG.map((_, i) => XL + (i * (XR - XL)) / (NGRID - 1)));
}

function draw() {
  paper();
  if (invX.length < 20000) drawSome(perFrame);
  hudTitle('分布から引くとは：一様乱数 u を、ほしい形の分布の x に変える', '← → 山の間かく　↑↓ 1 コマに引く数（' + perFrame + '）　スペース 2000 回まとめて　R やり直す');
  let colW = (width - 120) / 2, top = 120, gh = Math.min(250, (height - 260) / 2);
  // ---- 左上：累積分布と逆関数法の矢印
  let gc = { x: 60, y: top, w: colW - 20, h: gh, x0: XL, x1: XR, y0: 0, y1: 1 };
  plotAxes(gc, 'x', '累積分布 F(x)：縦の u から横へ → 曲線に当たったら下へ = x', [-3, -2, -1, 0, 1, 2, 3], [0, 0.5, 1]);
  drawCurve(gc, cdfG, INK, 2.5, 0, cdfG.map((_, i) => XL + (i * (XR - XL)) / (NGRID - 1)));
  for (let k = 0; k < lastU.length; k++) {
    let [u, x] = lastU[k], a = 60 + (195 * (k + 1)) / lastU.length;
    stroke(INDIGO[0], INDIGO[1], INDIGO[2], a); strokeWeight(1.5); line(gc.x, gY(gc, u), gX(gc, x), gY(gc, u)); arrowLine(gX(gc, x), gY(gc, u), gX(gc, x), gc.y + gc.h, 6);
  }
  // ---- 右上：棄却法の的（点が曲線の下なら採用）
  let gr = { x: 80 + colW, y: top, w: colW - 20, h: gh, x0: XL, x1: XR, y0: 0, y1: mEnv / (XR - XL) };
  plotAxes(gr, 'x', '棄却法：箱の中に一様に点を打ち、曲線 p(x) の下だけ採用（M = ' + fmtN(mEnv, 2) + '）', [-3, -2, -1, 0, 1, 2, 3], []);
  noStroke(); for (let r of lastRej) { fill(...(r.ok ? INDIGO : LINEC), r.ok ? 170 : 200); circle(gX(gr, r.x), gY(gr, r.v), 4); }
  drawCurve(gr, pdfG, VERM, 2.5, 0, pdfG.map((_, i) => XL + (i * (XR - XL)) / (NGRID - 1)));
  // ---- 下：2 つのヒストグラム
  let y2 = top + gh + 90, pb = binProbs();
  let g1 = { x: 60, y: y2, w: colW - 20, h: gh, x0: XL, x1: XR, y0: 0, y1: pmax * 1.3 }, g2 = Object.assign({}, g1, { x: 80 + colW });
  plotAxes(g1, 'x', '逆関数法で引いた x（' + invX.length + ' 個、朱 = 目標）', [-3, 0, 3], []); drawHist(g1, invX, INDIGO);
  plotAxes(g2, 'x', '棄却法で採用した x（' + rejX.length + ' 個 / ' + rejTried + ' 回）', [-3, 0, 3], []); drawHist(g2, rejX, TEAL);
  let ty = y2 + gh + 52;
  note('目標とのずれ（全変動距離）' + fmtN(tvDist(histOf(invX), invX.length, pb), 3) + '　乱数 1 個で 1 個', g1.x, ty, INDIGO, 14);
  note('ずれ ' + fmtN(tvDist(histOf(rejX), rejX.length, pb), 3) + '　採用率 ' + fmtN((rejX.length / Math.max(1, rejTried)) * 100, 1) + ' %（理論 1/M = ' + fmtN(100 / mEnv, 1) + ' %）', g2.x, ty, TEAL, 14);
  note('1 次元なら F を作れば逆関数法ですむ。画像や軌跡のような何百次元では F も箱も作れない → 変換そのものをデータから学ぶ（04 から）', g1.x, ty + 26, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === LEFT_ARROW || key === RIGHT_ARROW) { sep = clampv(sep + (key === LEFT_ARROW ? -0.15 : 0.15), 0.3, 2.2); rebuild(); }
  if (key === UP_ARROW) perFrame = Math.min(400, perFrame * 2);
  if (key === DOWN_ARROW) perFrame = Math.max(1, Math.floor(perFrame / 2));
  if (key === ' ') drawSome(2000);
  if (key === 'r' || key === 'R') rebuild();
  return false;
}

// やってみよう
// 1. ↓ で 1 コマ 1 個にして、u の矢印が曲線のどこで止まりやすいか見よう。坂が急な所 = 山
// 2. ← → で山をはなすと、棄却法の採用率はどうなる？ 理論の 1/M と比べよう
// 3. targetPdf() を山 3 つに書きかえてみよう。逆関数法は何も変えずに動く？
// 4. 2 次元の分布で逆関数法を作るには何が必要？ 100 次元なら？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let tb = makeTables(1.15), keepP = pdfG, keepC = cdfG, keepM = mEnv, keepT = rejTried;
  pdfG = tb.p; cdfG = tb.c; mEnv = (Math.max(...pdfG) * 1.05) / (1 / (XR - XL));
  let mono = true; for (let i = 1; i < NGRID; i++) if (cdfG[i] < cdfG[i - 1]) mono = false;
  check('累積分布は増えるだけで、0 から始まり 1 で終わる', mono && cdfG[0] === 0 && near(cdfG[NGRID - 1], 1, 1e-12));
  let rt = true; for (let x of [-2.2, -1.1, 0.3, 1.4, 2.5]) { let i = Math.round(((x - XL) / (XR - XL)) * (NGRID - 1)), xg = XL + (i * (XR - XL)) / (NGRID - 1); if (!near(invCdf(cdfG[i], cdfG), xg, 1e-6)) rt = false; }
  check('逆関数法の往復：x → F(x) → x がもとにもどる（格子点 5 か所）', rt);
  seedRng(7511); let xs = []; for (let k = 0; k < 20000; k++) xs.push(invCdf(rnd(), cdfG));
  let pb = binProbs();
  check('逆関数法で 20000 回：40 区間のヒストグラムと目標の全変動距離 < 0.03', tvDist(histOf(xs), xs.length, pb) < 0.03);
  rejTried = 0; let acc = []; for (let k = 0; k < 20000; k++) { let r = rejectOnce(); if (r.ok) acc.push(r.x); }
  check('棄却法の採用率 = 1/M（誤差 0.015 以内）', near(acc.length / rejTried, 1 / mEnv, 0.015));
  check('棄却法で採用した x のヒストグラムと目標の全変動距離 < 0.04', tvDist(histOf(acc), acc.length, pb) < 0.04);
  pdfG = keepP; cdfG = keepC; mEnv = keepM; rejTried = keepT;
  reportSelfTest();
}

// ==================================================
// ここから下は「生成モデルの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（インクのにじみ：生成りの紙、墨の文字、藍 = 生成したもの、朱 = お手本・データ）
const BG = [245, 241, 232];             // 背景（生成りの紙）
const INK = [30, 32, 44];               // 文字（墨）
const INDIGO = [46, 64, 152], VERM = [218, 72, 40], MOSS = [60, 126, 84], OCHRE = [186, 132, 24], PLUM = [126, 66, 140], TEAL = [22, 122, 136];
const DIMC = [114, 108, 100], PANEL = [234, 228, 216], LINEC = [192, 184, 170], OKC = [36, 128, 68], BADC = [200, 40, 50];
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
let paperBuf = null;
function paper() {                      // 紙の地（にじみの点を一度だけ描いて使い回す。乱数の列は使わない）
  if (!paperBuf || paperBuf.width !== width || paperBuf.height !== height) {
    paperBuf = createGraphics(width, height); paperBuf.background(...BG); paperBuf.noStroke();
    for (let k = 0; k < 260; k++) {
      let hx = Math.abs(Math.sin(k * 12.9898) * 43758.5453) % 1, hy = Math.abs(Math.sin(k * 78.233) * 12345.678) % 1, hr = Math.abs(Math.sin(k * 3.7)) % 1;
      paperBuf.fill(INDIGO[0], INDIGO[1], INDIGO[2], 5); paperBuf.circle(hx * width, hy * height, 20 + 90 * hr);
    }
  }
  image(paperBuf, 0, 0);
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
function rndInt(a, b) { return a + Math.floor(rnd() * (b - a + 1)); }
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
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（線の色で先も塗る）
  let L = Math.hypot(x2 - x1, y2 - y1); if (L < 1e-6) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = Math.min(hs || 7, L * 0.6);
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; push(); noStroke(); fill(c); triangle(x2, y2, x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5, x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5); pop();
}
function dots(pts, col, a, d, vw, r) {  // 点の集まり [x0, y0, …] を画面に（vw = { ox, oy, s }、y は上向き。r があれば −r〜r の外は描かない）
  noStroke(); fill(col[0], col[1], col[2], a);
  for (let i = 0; i < pts.length / 2; i++) { let x = pts[2 * i], y = pts[2 * i + 1]; if (r && (Math.abs(x) > r || Math.abs(y) > r)) continue; circle(vw.ox + x * vw.s, vw.oy - y * vw.s, d); }
}
function frameBox(vw, r, lab) {         // 正方形の窓（−r〜r）の枠と見出し
  noFill(); stroke(...LINEC); strokeWeight(1); rect(vw.ox - r * vw.s, vw.oy - r * vw.s, 2 * r * vw.s, 2 * r * vw.s, 6);
  if (lab) note(lab, vw.ox - r * vw.s, vw.oy - r * vw.s - 8, INK, 14);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function noNaN(v) { return Array.isArray(v) || ArrayBuffer.isView(v) ? Array.from(v).every(noNaN) : !(typeof v === 'number' && v !== v); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
