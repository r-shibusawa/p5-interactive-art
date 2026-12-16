// ============================================
// 02 窓の中の素数を重みつきで足す ─ 和が log q に近いことは【古典】（メルテンス 1874、素数定理）／使い方は【主張】
// 素数 p に重み d_p·log p（d_p = (p − 1)/p² = 1/p − 1/p²）をつけ、s·p/X が窓 (1, q] に入る p だけを足す：
//   S = Σ_{X/s < p ≤ q·X/s} d_p·log p　→　X が大きいとほぼ log q（= q 進法の 1 桁ぶんの大きさ）
// 【主張】OpenAI の原稿（拡張リーマン予想、2026 年 12 月 11 日付）の筋書きでは、線の外にゼロ点があると、
//   窓をうまく選んだときこの和が log q を「わずかに超える」ことを出発点にする。このスケッチは和そのものを数えるだけ
// ← → X を 10 倍 / 10 分の 1　↑ ↓ q　1〜4 ずらし s　S 画像を保存
// ============================================

const QLIST02 = [2, 3, 5, 7];            // ★ 窓の比 q の候補
const SLIST02 = [1, 1.5, 2, 3];          // ★ ずらし s の候補
const XTOP02 = 1000000;                  // X の上限（素数は q·X まで要る）
let pl02 = [], cumD02 = null, cumL02 = null, xExp02 = 4, qIdx02 = 3, sIdx02 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pl02 = sievePrimes(7 * XTOP02 + 10);
  cumD02 = new Float64Array(pl02.length + 1); cumL02 = new Float64Array(pl02.length + 1);
  for (let i = 0; i < pl02.length; i++) {  // cumD[i] = はじめの i 個の素数の d_p·log p の和、cumL は (log p)/p の和
    let p = pl02[i], lp = Math.log(p);
    cumD02[i + 1] = cumD02[i] + ((p - 1) / (p * p)) * lp; cumL02[i + 1] = cumL02[i] + lp / p;
  }
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function countUpTo(x) {                  // x 以下の素数の個数（2 分探索）
  let lo = 0, hi = pl02.length;
  while (lo < hi) { let mid = (lo + hi) >> 1; if (pl02[mid] <= x) lo = mid + 1; else hi = mid; }
  return lo;
}
function windowSum(xx, s, q) { return cumD02[countUpTo((q * xx) / s)] - cumD02[countUpTo(xx / s)]; }   // S(X, s; (1, q])

function draw() {
  boardBg();
  hudTitle('窓の中の素数を重みつきで足す：S = Σ d_p·log p はほぼ log q', '← → X を 10 倍 / 10 分の 1　↑ ↓ q　1〜4 ずらし s　S 画像を保存', '和 ≈ log q は【古典】／使い方は【主張】');
  let xx = Math.pow(10, xExp02), q = QLIST02[qIdx02], s = SLIST02[sIdx02], lo = xx / s, hi = (q * xx) / s;
  let sVal = windowSum(xx, s, q), nIn = countUpTo(hi) - countUpTo(lo), lq = Math.log(q);
  // 上：窓（対数の目もりの数直線）
  let ax = 70, aw = width - 140, ay = 168, e0 = xExp02 - 1, e1 = xExp02 + 1.2, ex = (v) => ax + ((Math.log10(v) - e0) / (e1 - e0)) * aw;
  noStroke(); fill(YEL[0], YEL[1], YEL[2], 46); rect(ex(lo), ay - 30, ex(hi) - ex(lo), 60);
  stroke(...LINEC); strokeWeight(1); line(ax, ay, ax + aw, ay);
  if (xExp02 <= 3) {                     // 小さい X では素数を 1 本ずつ描く（高さ = 重み d_p·log p）
    let i0 = countUpTo(Math.pow(10, e0)), i1 = countUpTo(Math.pow(10, e1));
    for (let i = i0; i < i1; i++) { let p = pl02[i], inW = p > lo && p <= hi, hgt = ((p - 1) / (p * p)) * Math.log(p) * (xx * 6); stroke(...(inW ? YEL : DIMC)); line(ex(p), ay, ex(p), ay - Math.min(28, hgt)); }
  } else note('（素数が多いので 1 本ずつは描かない。X = 100, 1000 で見える）', ax, ay + 48, DIMC, 12);
  note('X/s = ' + fmtN(lo, 0), ex(lo) - 20, ay + 48, YEL, 13); note('q·X/s = ' + fmtN(hi, 0), ex(hi) - 30, ay + 48, YEL, 13);
  note('窓：s·p/X が (1, ' + q + '] に入る素数 p（' + nIn + ' 個）。窓の長さは対数の目もりでいつも log q', ax, ay - 44, CHALK, 14);
  // 中：棒でくらべる
  let bx = 70, by = 262, sc = 300;
  note('S = ' + fmtN(sVal, 6), bx, by + 18, YEL, 18); noStroke(); fill(...YEL); rect(bx + 190, by, sVal * sc, 22);
  note('log q = ' + fmtN(lq, 6), bx, by + 52, SKY, 18); noStroke(); fill(...SKY); rect(bx + 190, by + 34, lq * sc, 22);
  note('S − log q = ' + fmtN(sVal - lq, 6) + '　（' + fmtN((100 * (sVal - lq)) / lq, 3) + ' %）　X = 10^' + xExp02 + '、q = ' + q + '、s = ' + s, bx, by + 88, CHALK, 15);
  note('d_p = 1/p − 1/p²。1/p² のぶん（' + fmtN(sVal - (cumL02[countUpTo(hi)] - cumL02[countUpTo(lo)]), 7) + '）はとても小さい', bx, by + 112, DIMC, 13);
  // 下：X を動かしたときの S − log q
  let g = { x: 90, y: by + 170, w: width - 480, h: height - (by + 170) - 60, x0: 2, x1: 6, y0: -0.12, y1: 0.12 }, xs = [], ys = [];
  plotAxes(g, 'X（対数の目もり）', 'S − log q（q = ' + q + '、s = ' + s + '）', [2, 3, 4, 5, 6], [-0.1, -0.05, 0, 0.05, 0.1], (v) => '10^' + v);
  for (let e = 2; e <= 6.0001; e += 0.02) { xs.push(e); ys.push(windowSum(Math.pow(10, e), s, q) - lq); }
  drawCurve(g, xs, ys, YEL, 2);
  noStroke(); fill(...PINK); circle(gX(g, xExp02), gY(g, sVal - lq), 9);
  let px = width - 360; panelBox(px, g.y - 20, 330, g.h + 50);
  note('読み方', px + 16, g.y + 6, CHALK, 14);
  ['【古典】素数定理から S → log q。', '窓の長さ log q は「q 進法の 1 桁の', '大きさ」と同じ。', '', '【主張】原稿の筋書きでは、線の外に', 'ゼロ点があれば、窓（区間の集まり）を', 'うまく選ぶと S ≥ log q + m^(−1+ξ)', 'がずらし s の集合で続く、とする。', 'ここで見えているゆれは、それとは別の', 'ふつうのゆれ（素数の並びのでこぼこ）'].forEach((t, i) => note(t, px + 16, g.y + 30 + i * 19, i >= 4 ? YEL : DIMC, 13));
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) xExp02 = Math.min(6, xExp02 + 1);
  else if (key === LEFT_ARROW) xExp02 = Math.max(2, xExp02 - 1);
  else if (key === UP_ARROW) qIdx02 = Math.min(QLIST02.length - 1, qIdx02 + 1);
  else if (key === DOWN_ARROW) qIdx02 = Math.max(0, qIdx02 - 1);
  else if (key >= '1' && key <= '4') sIdx02 = Number(key) - 1;
  else if (key === 's' || key === 'S') saveCanvas('weighted_window', 'png');
  return false;
}

// やってみよう
// 1. X = 100 で、窓の中の素数の棒を数えよう。X を 10 倍にすると、棒は増えるが 1 本は低くなる。和は？
// 2. q を変えると S は log 2, log 3, log 5, log 7 に近づく。「窓の長さ = 1 桁の大きさ」を言葉で説明しよう
// 3. 下のグラフのゆれは X を大きくすると小さくなる。どれくらいの速さで？（00・01 の √x と関係がある）
// 4. ずらし s を変えても S はほぼ同じ。窓をずらしても和が変わらないことは、何を意味する？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let ok = true, vals = [];
  for (let e = 2; e <= 5; e++) { let x = Math.pow(10, e), v = cumL02[countUpTo(x)] - Math.log(x); vals.push(fmtN(v, 3)); if (!(v >= -1.5 && v <= 0)) ok = false; }
  check('メルテンス：Σ_{p ≤ x} (log p)/p − log x は x = 10²〜10⁵ で −1.5〜0 のあいだ（' + vals.join('、') + '）', ok);
  let s7 = windowSum(1e6, 1, 7);
  check('X = 10⁶、q = 7：S = ' + fmtN(s7, 5) + ' は log 7 = ' + fmtN(Math.log(7), 5) + ' の ±5% 以内', Math.abs(s7 - Math.log(7)) < 0.05 * Math.log(7));
  let brute = 0; for (let p of pl02) { if (p > 5000) break; if (p > 1000) brute += ((p - 1) / (p * p)) * Math.log(p); }
  check('累積和で出した S（X = 1000、q = 5）= 1 つずつ足した和（誤差 1e-9 未満）', near(windowSum(1000, 1, 5), brute, 1e-9) && brute > 1);
  check('窓をつなぐ：(1, q] の和 + (q, q²] の和 = (1, q²] の和（X = 10⁴、q = 3）', near(windowSum(1e4, 1, 3) + windowSum(3e4, 1, 3), cumD02[countUpTo(9e4)] - cumD02[countUpTo(1e4)], 1e-12));
  check('素数の個数：π(10⁶) = 78498、π(100) = 25（ふるいの確認）', countUpTo(1e6) === 78498 && countUpTo(100) === 25);
  let okD = true; for (let p of [2n, 3n, 5n, 7n, 101n]) if ((p - 1n) * p !== p * p - p) okD = false;
  check('d_p = (p − 1)/p² = 1/p − 1/p²（分母をはらって整数でくらべる）', okD);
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
// ---- 素数の表（エラトステネスのふるい）と、チェビシェフの関数 ψ(x) = Σ_{p^k ≤ x} log p
function sievePrimes(n) {              // n 以下の素数を小さい順に
  let comp = new Uint8Array(n + 1), out = [];
  for (let i = 2; i <= n; i++) {
    if (comp[i]) continue;
    out.push(i);
    for (let j = i * i; j <= n; j += i) comp[j] = 1;
  }
  return out;
}
function psiTable(n, pl) {             // psi[k] = ψ(k)（k = 0〜n）。Λ(p^k) = log p を足していく
  let lam = new Float64Array(n + 1), psi = new Float64Array(n + 1);
  for (let p of pl) { if (p > n) break; let lp = Math.log(p); for (let q = p; q <= n; q *= p) lam[q] = lp; }
  for (let k = 1; k <= n; k++) psi[k] = psi[k - 1] + lam[k];
  return psi;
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
