// ============================================
// 14 1/2 はどこから来るか ─ 【読み】（Eto の解説による読み方）。不等式の形は【主張】の原稿のもの
// 【読み】この議論の筋書きでは、重複度 m について 3 つの量をつり合わせる：
//   ・利得：実部 β のゼロ点は、素数の和に X^(β − 1) の割合のずれを作る（01）。m 個のタグで m 倍 → m·X^(β − 1)。これが m^ξ より大きくなければならない
//   ・費用：m 個の因子がそれぞれ 1/m の運動量を持つので、1 つあたり約 m、合わせて約 m²（「角度の予算」）。これが X より小さくなければならない：m^(2 + 60ξ) = o(X)
//   ・予算：X に比例
// m = X^a と書くと、2 つの条件は指数の不等式になる：　(1 − ξ)·a > 1 − β　と　(2 + 60ξ)·a < 1　（ξ = δ/1000）
// 両方をみたす a があるのは、β が 1/2 より（ほんの少し）大きいときだけ。原稿の選び方は a = 1/2 − δ、10δ < β − 1/2。
// 曲線の場合（05）の「重複度 r、極の位数 r·r ≈ Q」と同じ形。リーマン予想が証明されたと言っているのではない：しくみの説明
// ← → 仮定するゼロ点の実部 β　↑ ↓ 余裕 δ　S 画像を保存
// ============================================

let beta14 = 0.7, delta14 = 0.01;        // ★ 仮定するゼロ点の実部 β、余裕 δ

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function xiOf(d) { return d / 1000; }
function gainOk(a, b, d) { return (1 - xiOf(d)) * a > 1 - b; }          // m·X^(β − 1) ≫ m^ξ　⇔　a + β − 1 > ξ·a
function costOk(a, d) { return (2 + 60 * xiOf(d)) * a < 1; }            // m^(2 + 60ξ) = o(X)　⇔　(2 + 60ξ)·a < 1
function aLow(b, d) { return (1 - b) / (1 - xiOf(d)); }                 // 利得の条件の下の端
function aHigh(d) { return 1 / (2 + 60 * xiOf(d)); }                    // 費用の条件の上の端

function draw() {
  boardBg();
  hudTitle('1/2 はどこから来るか：利得は m に比例、費用は m² に比例、予算は X に比例', '← → 仮定するゼロ点の実部 β　↑ ↓ 余裕 δ　S 画像を保存　（不等式の形は【主張】の原稿のもの）', '【読み】Eto の解説による');
  let g = { x: 90, y: 130, w: Math.min(620, width - 620), h: height - 250, x0: 0.4, x1: 1, y0: 0, y1: 1 }, d = delta14, hi = aHigh(d);
  plotAxes(g, '仮定するゼロ点の実部 β', '重複度の指数 a（m = X^a）', [0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1], [0, 0.25, 0.5, 0.75, 1]);
  // 領域：費用 OK（a < hi）＝水色、利得 OK（a > (1 − β)/(1 − ξ)）＝ピンク、両方＝黄色
  noStroke(); fill(SKY[0], SKY[1], SKY[2], 40); rect(g.x, gY(g, hi), g.w, gY(g, 0) - gY(g, hi));
  fill(PINK[0], PINK[1], PINK[2], 40); beginShape(); vertex(gX(g, 0.4), gY(g, 1)); vertex(gX(g, 1), gY(g, 1)); vertex(gX(g, 1), gY(g, 0)); vertex(gX(g, 0.4), gY(g, aLow(0.4, d))); endShape(CLOSE);
  let bCross = 1 - hi * (1 - xiOf(d));                                   // 2 本の線が交わる β
  fill(YEL[0], YEL[1], YEL[2], 150); beginShape(); vertex(gX(g, bCross), gY(g, hi)); vertex(gX(g, 1), gY(g, hi)); vertex(gX(g, 1), gY(g, 0)); endShape(CLOSE);
  stroke(...SKY); strokeWeight(2); line(g.x, gY(g, hi), g.x + g.w, gY(g, hi));
  stroke(...PINK); line(gX(g, 0.4), gY(g, aLow(0.4, d)), gX(g, 1), gY(g, 0));
  stroke(...CHALK); strokeWeight(1); drawingContext.setLineDash([4, 5]); line(gX(g, 0.5), g.y, gX(g, 0.5), g.y + g.h); drawingContext.setLineDash([]);
  note('β = 1/2（臨界線）', gX(g, 0.5) + 6, g.y + 16, CHALK, 12);
  note('費用 OK：a < 1/(2 + 60ξ)', g.x + 10, gY(g, hi) + 18, SKY, 13); note('利得 OK：a > (1 − β)/(1 − ξ)', gX(g, 0.72), gY(g, 0.62), PINK, 13); note('両方 OK', gX(g, 0.86), gY(g, 0.36), BOARD, 14);
  let aPick = 0.5 - d, okG = gainOk(aPick, beta14, d), okC = costOk(aPick, d), okD = 10 * d < beta14 - 0.5;
  noStroke(); fill(...(okG && okC ? OKC : BADC)); circle(gX(g, beta14), gY(g, aPick), 14);
  stroke(...CHALK); strokeWeight(1); noFill(); circle(gX(g, beta14), gY(g, aPick), 20);
  note('原稿の選び方 a = 1/2 − δ', gX(g, beta14) + 14, gY(g, aPick) + 5, CHALK, 13);
  // 右：数字
  let px = g.x + g.w + 50, py = 120; panelBox(px, py, width - px - 30, height - py - 50);
  let lo = aLow(beta14, d), rows = [['仮定：実部 β = ' + fmtN(beta14, 3) + ' のゼロ点がある', CHALK, 15], ['余裕 δ = ' + fmtN(d, 4) + '　　ξ = δ/1000 = ' + xiOf(d).toExponential(1), CHALK, 14], ['', DIMC, 6],
    ['利得の条件：a > ' + fmtN(lo, 6), PINK, 14], ['費用の条件：a < ' + fmtN(hi, 6), SKY, 14], [lo < hi ? '→ 両方をみたす a の幅 = ' + fmtN(hi - lo, 6) : '→ 両方をみたす a はない（幅 ' + fmtN(hi - lo, 6) + '）', lo < hi ? OKC : BADC, 15], ['', DIMC, 6],
    ['原稿の選び方 a = 1/2 − δ = ' + fmtN(aPick, 4) + '：', CHALK, 14], ['　利得 ' + (okG ? '✓' : '✗') + '　費用 ' + (okC ? '✓' : '✗') + '　　10δ < β − 1/2 ' + (okD ? '✓' : '✗'), okG && okC && okD ? OKC : BADC, 15], ['', DIMC, 6],
    ['境目：2 本の線が交わるのは β = ' + fmtN(bCross, 6), YEL, 14], ['δ → 0 で 1/2 に近づく。だから「1/2」', YEL, 13], ['', DIMC, 6],
    ['曲線（05）とくらべる【読み】', CHALK, 14], ['　曲線：重複度 r、極の位数 r·r ≈ Q → √Q', DIMC, 13], ['　素数：重複度 m、費用 m·m ≪ X → m < √X', DIMC, 13], ['　似ているのは形だけ。曲線では r² = Q が等式で、', DIMC, 13], ['　こちらは片側の不等式で余裕 δ が要る', DIMC, 13], ['', DIMC, 6],
    ['これは「この議論のしくみでは 1/2 が境目になる」', PINK, 13], ['という説明。リーマン予想が証明された、という', PINK, 13], ['意味ではない（原稿は査読を経ていない）', PINK, 13]];
  let yy = py + 30; for (let [s, c, sz] of rows) { if (s) note(s, px + 16, yy, c, sz); yy += sz + 9; }
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) beta14 = Math.min(0.99, Math.round((beta14 + 0.01) * 100) / 100);
  else if (key === LEFT_ARROW) beta14 = Math.max(0.4, Math.round((beta14 - 0.01) * 100) / 100);
  else if (key === UP_ARROW) delta14 = Math.min(0.2, Math.round(delta14 * 2 * 1e5) / 1e5);
  else if (key === DOWN_ARROW) delta14 = Math.max(0.00125, Math.round((delta14 / 2) * 1e5) / 1e5);
  else if (key === 's' || key === 'S') saveCanvas('where_one_half_comes_from', 'png');
  return false;
}

// やってみよう
// 1. β を 0.7 から 0.5 へ下げていこう。緑の丸が赤に変わるのは β がいくつのとき？ δ を小さくすると、その境目は？
// 2. 黄色い三角形（両方 OK）の左の先は、どこを指している？ δ を変えると動く？
// 3. もし費用が m² ではなく m³ に比例していたら、境目は 1/2 ではなくいくつになる？（★ costOk の 2 を 3 に変えてみよう。自己テストは ✗ になる）
// 4. 曲線の場合の「r·r ≈ Q」と、素数の場合の「m·m ≪ X」。同じところとちがうところを 1 つずつ挙げよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let b = 0.7, d = 0.01;
  check('β = 0.7、δ = 0.01、m = X^(1/2 − δ)：利得の条件も費用の条件も成り立つ（指数でくらべる）', gainOk(0.5 - d, b, d) && costOk(0.5 - d, d));
  check('同じ β、δ で m = X^0.6 にすると、費用の条件 m^(2 + 60ξ) = o(X) がこわれる', gainOk(0.6, b, d) && !costOk(0.6, d));
  check('m = X^0.2 のように小さすぎると、利得の条件 m·X^(β − 1) ≫ m^ξ がこわれる', !gainOk(0.2, b, d) && costOk(0.2, d));
  let okHalf = true; for (let dd of [0.1, 0.01, 0.001, 0.0001]) if (aLow(0.5, dd) < aHigh(dd)) okHalf = false;
  check('β = 1/2 ちょうどでは、どの δ でも両方をみたす a がない（下の端 > 上の端）', okHalf);
  let okAll = true, n = 0;
  for (let bb = 0.55; bb < 0.995; bb += 0.05) for (let dd of [0.04, 0.01, 0.001]) { if (10 * dd >= bb - 0.5) continue; n++; if (!(gainOk(0.5 - dd, bb, dd) && costOk(0.5 - dd, dd))) okAll = false; }
  check('10δ < β − 1/2 なら、a = 1/2 − δ はいつも両方の条件をみたす（' + n + ' 組）', okAll && n >= 15);
  let cr = (dd) => 1 - aHigh(dd) * (1 - xiOf(dd));
  check('2 本の線が交わる β は 1/2 より大きく、δ → 0 で 1/2 に近づく（δ = 0.1：' + fmtN(cr(0.1), 5) + '、δ = 0.0001：' + fmtN(cr(0.0001), 7) + '）', cr(0.1) > cr(0.001) && cr(0.001) > cr(0.0001) && cr(0.0001) > 0.5 && cr(0.0001) - 0.5 < 1e-5);
  let xBig = 1e12, m = Math.pow(xBig, 0.49);
  check('数で確かめる（X = 10¹²、m = X^0.49、β = 0.7）：m·X^(β − 1) = ' + fmtN(m * Math.pow(xBig, b - 1), 1) + ' > m^ξ = ' + fmtN(Math.pow(m, xiOf(d)), 4) + '、m^(2 + 60ξ)/X = ' + fmtN(Math.pow(m, 2 + 60 * xiOf(d)) / xBig, 3) + ' < 1', m * Math.pow(xBig, b - 1) > Math.pow(m, xiOf(d)) && Math.pow(m, 2 + 60 * xiOf(d)) < xBig);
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
