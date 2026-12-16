// ============================================
// 11 細い三角形とのぞき窓 ─ 幅の計算は【古典】（コーシーの公式 1841）／構成の中心の計算として【主張】
// 【主張】OpenAI の原稿の構成では、「余分な桁」を細長い三角形 K（頂点 O、a = L·(2, −1)、b = L·(−3, 1)）で持つ。
//   方向 P = (s, r) への「届く距離」h_K(P) = max(0, a·P, b·P) は、方向の錐 Ω（2 ≤ r/s ≤ 3、s > 0）ではちょうど 0。
//   そこへ点 vD = (v, 0) にコピーを置くと、Ω の全部の方向で v·s(P) > 0 だけはみ出す。
//   → W(K ∪ {vD}) − W(K) ≥ v·Δ、　Δ = (1/2)·∫_{arctan 2}^{arctan 3} cos θ dθ = (1/2)·(3/√10 − 2/√5) ≈ 0.0271
//   1 桁あたりの利得は v·Δ·log q。Ω が「のぞき窓」：K の側からは見えない向きに、コピーだけが顔を出す。
// このスケッチは、幅の差とその下からの評価を自分で計算する（積分も数値で）。これが全体のテンソルでも生き残る、という部分は原稿の主張
// ← → L（三角形の長さ）　↑ ↓ v（コピーの位置）　S 画像を保存
// ============================================

const LLIST11 = [3, 10, 30, 100, 1000];  // ★ 三角形の長さ L
const VLIST11 = [0.01, 0.03, 0.1, 0.3, 1];   // ★ コピーの位置 v
const DELTA11 = 0.5 * (3 / Math.sqrt(10) - 2 / Math.sqrt(5));
let lIdx11 = 1, vIdx11 = 4;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function triK(len) { return [[0, 0], [2 * len, -len], [-3 * len, len]]; }
function hK(len, th) { return Math.max(0, len * (2 * Math.cos(th) - Math.sin(th)), len * (-3 * Math.cos(th) + Math.sin(th))); }   // 方向 θ への K の届く距離
function gainDensity(len, v, th) { return Math.max(0, v * Math.cos(th) - hK(len, th)); }   // コピーがはみ出すぶん (v·s − h_K)₊
function widthGain(len, v) {             // W(K ∪ {vD}) − W(K)。O は新しい凸包の内側に入るので、周の変化は |a − vD| + |b − vD| − |a| − |b|
  let na = len * Math.sqrt(5), nb = len * Math.sqrt(10), da = Math.hypot(2 * len - v, len), db = Math.hypot(3 * len + v, len);
  return 0.5 * ((v * v - 4 * len * v) / (da + na) + (v * v + 6 * len * v) / (db + nb));   // けた落ちしない形：|a − vD| − |a| = (|a − vD|² − |a|²)/(|a − vD| + |a|)
}
function simpson(f, lo, hi, n) { let h = (hi - lo) / n, s = f(lo) + f(hi); for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(lo + i * h); return (s * h) / 3; }

function draw() {
  boardBg();
  let len = LLIST11[lIdx11], v = VLIST11[vIdx11], gain = widthGain(len, v), t2 = Math.atan(2), t3 = Math.atan(3);
  hudTitle('細い三角形とのぞき窓：コピー vD は、錐 Ω の方向にだけはみ出す', '← → L（三角形の長さ）　↑ ↓ v（コピーの位置）　S 画像を保存', '幅は【古典】／構成の中心として【主張】');
  // 左：位置の平面（−2.2〜2.2 の範囲だけを見る。三角形は画面の外までのびている）
  let cx = 300, cy = 356, sc = 105, clipR = 2.2;
  panelBox(cx - clipR * sc - 10, cy - clipR * sc - 10, 2 * clipR * sc + 20, 2 * clipR * sc + 20);
  drawingContext.save(); drawingContext.beginPath(); drawingContext.rect(cx - clipR * sc, cy - clipR * sc, 2 * clipR * sc, 2 * clipR * sc); drawingContext.clip();
  noStroke(); fill(PINK[0], PINK[1], PINK[2], 36);   // Ω の方向（原点から見た向き）
  beginShape(); vertex(cx, cy); vertex(cx + 4 * sc * Math.cos(t2), cy - 4 * sc * Math.sin(t2)); vertex(cx + 4 * sc * Math.cos(t3), cy - 4 * sc * Math.sin(t3)); endShape(CLOSE);
  let ax = cx + 2 * len * sc, ay = cy + len * sc, bx = cx - 3 * len * sc, by = cy - len * sc;   // 三角形 K の遠い頂点 a, b（画面のずっと外）
  fill(SKY[0], SKY[1], SKY[2], 70); stroke(...SKY); strokeWeight(2);
  beginShape(); vertex(cx, cy); vertex(ax, ay); vertex(bx, by); endShape(CLOSE);
  stroke(...YEL); strokeWeight(1.5); line(ax, ay, cx + v * sc, cy); line(bx, by, cx + v * sc, cy);   // コピーを足したあとの凸包の新しい辺
  stroke(...LINEC); strokeWeight(1); line(cx - clipR * sc, cy, cx + clipR * sc, cy); line(cx, cy - clipR * sc, cx, cy + clipR * sc);
  noStroke(); fill(...CHALK); circle(cx, cy, 10); fill(...YEL); circle(cx + v * sc, cy, 12); fill(...DIMC); circle(cx + sc, cy, 7);
  drawingContext.restore();
  note('O', cx - 18, cy + 20, CHALK, 14); note('vD', cx + v * sc - 6, cy + 24, YEL, 14); note('D', cx + sc + 6, cy - 8, DIMC, 12);
  note('K（a の側へ）', cx + 1.2 * sc, cy + 0.9 * sc, SKY, 13); note('K（b の側へ）', cx - 2.2 * sc, cy - 0.95 * sc, SKY, 13); note('Ω の向き', cx + 0.75 * sc, cy - 1.95 * sc, PINK, 13);
  note('位置の平面（O のまわり。三角形 K は画面の外まで細長くのびる：a = (' + 2 * len + ', −' + len + ')、b = (−' + 3 * len + ', ' + len + ')）', cx - clipR * sc - 10, cy + clipR * sc + 30, DIMC, 12);
  // 右上：方向 θ ごとのはみ出し
  let g = { x: 640, y: 144, w: width - 700, h: 240, x0: 40, x1: 95, y0: 0, y1: 0.5 }, deg = (t) => (t * 180) / Math.PI;
  plotAxes(g, '方向 θ（度）', 'はみ出す長さ (v·cos θ − h_K(θ))₊ ÷ v（黄色い線は、コピーを足した凸包の辺）', [45, 60, 75, 90], [0, 0.25, 0.5]);
  noStroke(); fill(PINK[0], PINK[1], PINK[2], 46); rect(gX(g, deg(t2)), g.y, gX(g, deg(t3)) - gX(g, deg(t2)), g.h);
  let xs = [], ys = [], yc = []; for (let d = 40; d <= 95.001; d += 0.05) { let th = (d * Math.PI) / 180; xs.push(d); ys.push(gainDensity(len, v, th) / v); yc.push(Math.max(0, Math.cos(th))); }
  drawCurve(g, xs, yc, DIMC, 1); drawCurve(g, xs, ys, YEL, 2.5);
  note('Ω：' + fmtN(deg(t2), 2) + '°〜' + fmtN(deg(t3), 2) + '°', gX(g, deg(t2)) - 10, g.y + 16, PINK, 12);
  legend(g.x + 14, g.y + g.h - 34, [[YEL, 'はみ出し（Ω の中では cos θ そのもの、外ではすぐ 0）'], [DIMC, 'cos θ']]);
  // 右下：数字
  let py = g.y + g.h + 70; panelBox(640, py, width - 670, height - py - 40);
  let lq = Math.log(7), rows = [['L = ' + len + '　　v = ' + v, CHALK, 16], ['幅の増え方 W(K ∪ {vD}) − W(K) = ' + gain.toPrecision(9), YEL, 15], ['下からの評価 v·Δ = ' + (v * DELTA11).toPrecision(9) + '　（Δ = ' + fmtN(DELTA11, 7) + '）', PINK, 15],
    ['差 = ' + (gain - v * DELTA11).toExponential(3) + '（≥ 0 ✓。L を大きくすると 0 に近づく）', OKC, 14], ['', DIMC, 4],
    ['1 桁あたりの利得（q = 7 のとき）≥ v·Δ·log q = ' + fmtN(v * DELTA11 * lq, 6), CHALK, 14],
    ['【主張】原稿では v = 1/100。余分な桁 A 個で、利得の主な項は (Δ·log q/100)·A', YEL, 13], ['この利得が、タグや分け前を全部足したテンソルでも残る、というのが原稿の下からの評価（15）', YEL, 13]];
  let yy = py + 30; for (let [s, c, sz] of rows) { if (s) note(s, 656, yy, c, sz); yy += sz + 11; }
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) lIdx11 = Math.min(LLIST11.length - 1, lIdx11 + 1);
  else if (key === LEFT_ARROW) lIdx11 = Math.max(0, lIdx11 - 1);
  else if (key === UP_ARROW) vIdx11 = Math.min(VLIST11.length - 1, vIdx11 + 1);
  else if (key === DOWN_ARROW) vIdx11 = Math.max(0, vIdx11 - 1);
  else if (key === 's' || key === 'S') saveCanvas('aperture_gain', 'png');
  return false;
}

// やってみよう
// 1. L を 3 から 1000 へ上げよう。右のグラフの黄色い山は、Ω の外でどれくらい速く 0 になる？
// 2. v を変えても「幅の増え方 / v」はほぼ Δ ≈ 0.0271。なぜ v に比例する？
// 3. Ω の角度の幅は 8 度ほどしかない。それなのに利得が 0 でないのは、なぜ大事？（10 では 0 だった）
// 4. 三角形の頂点を a = L·(1, −1)、b = L·(−2, 1) に変えると、Ω と Δ はどうなる？（★ hK と widthGain を書きかえて確かめよう）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let t2 = Math.atan(2), t3 = Math.atan(3), quad = 0.5 * simpson(Math.cos, t2, t3, 200);
  check('Δ：数値積分 (1/2)·∫cos θ dθ = ' + quad.toFixed(10) + ' と閉じた式 (1/2)(3/√10 − 2/√5) が一致（1e-9）、≈ 0.0271', near(quad, DELTA11, 1e-9) && near(DELTA11, 0.0271, 5e-5));
  let okG = true, okH = true, minGap = Infinity;
  for (let len of [10, 100, 1000]) for (let v of [0.01, 0.1, 1]) {
    let gn = widthGain(len, v); minGap = Math.min(minGap, gn - v * DELTA11);
    if (!(gn >= v * DELTA11)) okG = false;
    if (Math.abs(halfPerim(triK(len).concat([[v, 0]])) - halfPerim(triK(len)) - gn) > 1e-9) okH = false;
  }
  check('W(K ∪ {vD}) − W(K) ≥ v·Δ：L = 10, 100, 1000、v = 0.01, 0.1, 1 の 9 組すべて（いちばん小さい差 ' + minGap.toExponential(2) + ' > 0）', okG && minGap > 0);
  check('けた落ちしない式の幅の差 = 凸包の周から計算した差（9 組、誤差 1e-9 未満）', okH);
  let okZ = true, okOut = true;
  for (let i = 0; i <= 50; i++) { let th = t2 + ((t3 - t2) * i) / 50; if (hK(100, th) > 1e-9) okZ = false; }
  for (let th of [t2 - 0.05, t3 + 0.05, 0, Math.PI, -1]) if (!(hK(100, th) > 0.5)) okOut = false;
  check('h_K は錐 Ω（arctan 2 ≤ θ ≤ arctan 3）の中で 0、外では正（L = 100）', okZ && okOut);
  let cauchy = 0.5 * (simpson((th) => gainDensity(10, 1, th), 0.9, t2, 4000) + simpson((th) => gainDensity(10, 1, th), t2, t3, 400) + simpson((th) => gainDensity(10, 1, th), t3, 1.5, 4000));
  check('コーシーの公式：(1/2)·∫(v·cos θ − h_K)₊ dθ = 幅の差（L = 10、v = 1、誤差 1e-6 未満）', near(cauchy, widthGain(10, 1), 1e-6));
  check('L → ∞ で 幅の差 / v → Δ：L = 10⁶ で差は 1e-6 未満', Math.abs(widthGain(1e6, 1) - DELTA11) < 1e-6 && widthGain(1e6, 1) >= DELTA11);
  reportSelfTest();
}

// ==================================================
// ここから下は「証明の骨組みの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（黒板：深い緑の地、チョークの白・黄・ピンク・水色）
const BOARD = [22, 42, 36];              // 背景（黒板）
const CHALK = [238, 238, 228];           // 文字（白いチョーク）
const YEL = [246, 214, 92], PINK = [244, 150, 176], SKY = [136, 204, 232], OKC = [140, 224, 150], BADC = [255, 128, 112];
const DIMC = [158, 180, 168], PANEL = [30, 56, 48], LINEC = [72, 104, 92];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function hudTitle(t, sub, tier) {       // 左上の見出し、操作の説明、右上に確かさの段（【古典】【主張】【読み】）
  textWrap(CHAR); noStroke(); fill(...CHALK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
  if (tier) { textSize(15); textAlign(RIGHT, BASELINE); fill(...YEL); text(tier, width - 30, 38); textAlign(LEFT, BASELINE); }
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function boardBg() { background(...BOARD); noStroke(); fill(96, 74, 52); rect(0, height - 6, width, 6); }   // 黒板と、下に木のふち
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let len = Math.hypot(x2 - x1, y2 - y1); if (!(len > 0.5)) return;
  let ux = (x2 - x1) / len, uy = (y2 - y1) / len; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
// ---- 平面の点の道具：凸包と W(S) = 凸包の周の長さ / 2（線分ならその長さ、1 点なら 0）
function hullOf(pts) {                 // 凸包（アンドリューの方法）。同じ直線上の点は端だけ残す
  let p = pts.map((q) => [q[0], q[1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  p = p.filter((q, i) => i === 0 || q[0] !== p[i - 1][0] || q[1] !== p[i - 1][1]);
  if (p.length < 3) return p;
  let turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
  for (let q of p) { while (lo.length >= 2 && turn(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { let q = p[i]; while (up.length >= 2 && turn(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  lo.pop(); up.pop();
  return lo.concat(up);
}
function halfPerim(pts) {              // W(S)
  let h = hullOf(pts), n = h.length, s = 0;
  if (n < 2) return 0;
  if (n === 2) return Math.hypot(h[1][0] - h[0][0], h[1][1] - h[0][1]);
  for (let i = 0; i < n; i++) { let a = h[i], b = h[(i + 1) % n]; s += Math.hypot(b[0] - a[0], b[1] - a[1]); }
  return s / 2;
}
function supportFn(pts, px, py) { let m = -Infinity; for (let q of pts) m = Math.max(m, q[0] * px + q[1] * py); return m; }   // h_K(P) = max x·P
function widthByAngles(pts, n) {       // コーシーの公式：W(S) = (1/2)·∫_0^{2π} h_S(cos θ, sin θ) dθ（台形公式）
  let s = 0; for (let i = 0; i < n; i++) { let th = (2 * Math.PI * i) / n; s += supportFn(pts, Math.cos(th), Math.sin(th)); }
  return (s * Math.PI) / n;
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt, xf, yf) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(xf ? xf(v) : +v.toPrecision(4), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(yf ? yf(v) : +v.toPrecision(4), g.x - 5, gY(g, v));
  stroke(...LINEC); for (let v of yt) line(g.x, gY(g, v), g.x + g.w, gY(g, v));
  noStroke(); textAlign(LEFT, BASELINE); fill(...CHALK); textSize(13);
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 34); text(yl, g.x, g.y - 8);
}
function drawCurve(g, xs, ys, col, sw) {
  let pts = []; for (let i = 0; i < xs.length; i++) if (isFinite(ys[i])) pts.push([gX(g, xs[i]), gY(g, ys[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...CHALK); text(s, x + 26, y); y += 20; }
  textAlign(LEFT, BASELINE);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
