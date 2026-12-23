// ============================================
// 05 長さと速さで変わる力 ─ 同じだけがんばっても、筋が出せる力は「いまの長さ」と「縮む速さ」で変わる。
// ①力–長さ：ちょうどよい長さ（最適長）で最大。短すぎても長すぎても弱い。引き伸ばすと受動の弾性が加わる。
// ②力–速度：速く縮むほど力が出ない。ヒルの双曲線 (F + a)(v + b) = (F0 + a)·b。伸ばされながらなら F0 より大きい力に耐える。
// パワー = 力 × 速さ は、v = (√(k² + k) − k)·vmax（k = a/F0）で最大。k = 0.25 なら約 0.31 vmax
// マウス 左のグラフで長さ、中のグラフで速さ　↑ ↓ 活動の強さ　← → 曲がり方 k　A 自動　S 画像を保存
// ============================================

const FO05 = 1000, LO05 = 10, VM05 = 80;  // ★ 等尺性の最大の力 F0 [N]、最適長 [cm]、最大の短縮速度 vmax [cm/s]
let len05 = 1, vel05 = 0, act05 = 1, k05 = 0.25, auto05 = true, surf05 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  makeSurf05();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function total05(l, v, a, k) { return a * fL(l) * fV(v, k) + fP(l); }   // 力 [F0 の何倍か] = 活動 × 長さの効果 × 速さの効果 + 受動
function makeSurf05() {                  // 力の地図（横 = 速さ −0.4〜1、縦 = 長さ 0.5〜1.5）
  let w = 140, h = 100; surf05 = createImage(w, h); surf05.loadPixels();
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    let f = act05 * fL(1.5 - j / (h - 1)) * fV(-0.4 + 1.4 * i / (w - 1), k05), q = clampv(f / 1.4, 0, 1), b = Math.floor(f * 10) % 2 === 0 ? 1 : 0.88, o = 4 * (j * w + i);
    surf05.pixels[o] = (27 + 228 * q) * b; surf05.pixels[o + 1] = (45 + 150 * Math.pow(q, 1.3)) * b; surf05.pixels[o + 2] = (52 + 60 * q * q) * b; surf05.pixels[o + 3] = 255;
  }
  surf05.updatePixels();
}

function draw() {
  boardBg();
  let g1 = { x: 80, y: 150, w: 340, h: 280, x0: 0.4, x1: 1.6, y0: 0, y1: 1.5 }, g2 = { x: 490, y: 150, w: 340, h: 280, x0: -0.4, x1: 1, y0: 0, y1: 1.5 }, g3 = { x: 900, y: 150, w: 330, h: 280, x0: -0.4, x1: 1, y0: 0.5, y1: 1.5 };
  if (auto05) { let t = frameCount / 60; vel05 = 0.3 + 0.62 * Math.sin(t * 0.7); len05 = 1 + 0.4 * Math.sin(t * 0.43); }
  hudTitle('長さと速さで変わる力：同じがんばりでも、出せる力はちがう', 'マウス 左のグラフ 長さ／中のグラフ 速さ　↑↓ 活動 = ' + fmtN(act05 * 100, 0) + ' %　← → 曲がり方 k = a/F0 = ' + fmtN(k05, 2) + '　A 自動 ' + (auto05 ? 'ON' : 'OFF') + '　S 画像を保存');
  let vb = vBest(k05), fa = act05 * fL(len05) * fV(vel05, k05), fp = fP(len05);
  // ---- ① 力–長さ
  plotAxes(g1, '筋の長さ（最適長 ' + LO05 + ' cm を 1）', '① 力–長さ（F0 = 1、速さ 0 のとき）', [0.4, 0.6, 0.8, 1, 1.2, 1.4, 1.6], [0, 0.5, 1, 1.5]);
  drawFn(g1, (l) => act05 * fL(l), ORGC, 2.5); drawFn(g1, (l) => fP(l), VIOC, 2); drawFn(g1, (l) => act05 * fL(l) + fP(l), INK, 1.2);
  legend(g1.x + 14, g1.y + 16, [[ORGC, '能動（活動で出す力）'], [VIOC, '受動（引き伸ばされた弾性）'], [INK, '合計']]);
  noStroke(); fill(...YELC); circle(gX(g1, len05), gY(g1, act05 * fL(len05)), 12);
  // ---- ② 力–速度とパワー
  plotAxes(g2, '縮む速さ（vmax = ' + VM05 + ' cm/s を 1。負 = 伸ばされる）', '② 力–速度（オレンジ）とパワー（緑、4 倍で表示）', [-0.4, 0, 0.2, 0.4, 0.6, 0.8, 1], [0, 0.5, 1, 1.5]);
  drawFn(g2, (v) => act05 * fL(len05) * fV(v, k05), ORGC, 2.5); drawFn(g2, (v) => v < 0 ? NaN : 4 * v * act05 * fL(len05) * fV(v, k05), GRNC, 2);
  stroke(...GRNC); strokeWeight(1); line(gX(g2, vb), g2.y, gX(g2, vb), g2.y + g2.h); stroke(...DIMC); line(gX(g2, 0), g2.y, gX(g2, 0), g2.y + g2.h);
  note('パワー最大 ' + fmtN(vb, 2) + ' vmax', gX(g2, vb) + 6, g2.y + 18, GRNC, 13);
  noStroke(); fill(...YELC); circle(gX(g2, vel05), gY(g2, fa), 12); fill(...GRNC); if (vel05 > 0) circle(gX(g2, vel05), gY(g2, 4 * vel05 * fa), 9);
  // ---- ③ 地図
  plotAxes(g3, '縮む速さ（vmax を 1）', '③ 能動の力の地図（明るいほど強い。縦 = 長さ）', [-0.4, 0, 0.5, 1], [0.5, 0.75, 1, 1.25, 1.5]);
  drawingContext.imageSmoothingEnabled = true; image(surf05, g3.x, g3.y, g3.w, g3.h);
  noFill(); stroke(...YELC); strokeWeight(3); circle(gX(g3, vel05), gY(g3, len05), 14);
  // ---- 下：筋の絵と数値
  let mx = 90, my = 590, ln = 330 * len05, th = 62 / Math.sqrt(len05), hot = clampv(fa, 0, 1.4) / 1.4;
  stroke(...DIMC); strokeWeight(5); line(mx, my, mx + 24, my); line(mx + 24 + ln, my, mx + 48 + ln, my);
  stroke(...ORGC); strokeWeight(1.5); fill(110 + 145 * hot, 66 + 80 * hot, 60 + 20 * hot); ellipse(mx + 24 + ln / 2, my, ln, th);
  stroke(...INK); strokeWeight(2); if (Math.abs(vel05) > 0.02) { let s = vel05 > 0 ? 1 : -1, q = 20 + 50 * Math.abs(vel05); arrowLine(mx + 24 + ln + (s > 0 ? 60 : 0), my - 50, mx + 24 + ln + (s > 0 ? 60 - q : q), my - 50, 9); }
  note(vel05 > 0.02 ? '縮みながら（短縮性）' : vel05 < -0.02 ? '伸ばされながら（伸張性）' : '長さが変わらない（等尺性）', mx, 520, YELC, 16);
  let x = 700, P = fa * FO05 * vel05 * VM05 / 100;
  note('長さ ' + fmtN(len05 * LO05, 1) + ' cm　速さ ' + fmtN(vel05 * VM05, 0) + ' cm/s', x, 530, INK, 16);
  note('能動の力 ' + fmtN(fa * FO05, 0) + ' N　受動の力 ' + fmtN(fp * FO05, 0) + ' N', x, 560, ORGC, 16);
  note('パワー ' + fmtN(P, 0) + ' W' + (vel05 < 0 ? '（負 = 外から仕事をされている）' : ''), x, 590, GRNC, 16);
  note('最大のパワー ' + fmtN(vb * fV(vb, k05) * act05 * fL(len05) * FO05 * VM05 / 100, 0) + ' W（この長さで、速さ ' + fmtN(vb * VM05, 0) + ' cm/s、力 ' + fmtN(fV(vb, k05) * 100, 0) + ' %）', x, 616, DIMC, 13);
  note('自転車のギアは、足の筋をこの速さの近くで使うための道具', x, 650, DIMC, 13);
  note('①の釣鐘形と、伸ばされる側（v < 0）の曲線は、形をまねた模型の式', x, 672, DIMC, 13);
  toyNote(); drawSelfTest();
}

function mouseMoved() {
  let inY = mouseY > 140 && mouseY < 440;
  if (inY && mouseX > 80 && mouseX < 420) { auto05 = false; len05 = 0.4 + 1.2 * (mouseX - 80) / 340; }
  if (inY && mouseX > 490 && mouseX < 830) { auto05 = false; vel05 = -0.4 + 1.4 * (mouseX - 490) / 340; }
}
function mouseDragged() { mouseMoved(); }
function keyPressed() {
  let old = act05 + ',' + k05;
  if (key === UP_ARROW) act05 = Math.min(1, +(act05 + 0.1).toFixed(1));
  if (key === DOWN_ARROW) act05 = Math.max(0.1, +(act05 - 0.1).toFixed(1));
  if (key === RIGHT_ARROW) k05 = Math.min(1, +(k05 + 0.05).toFixed(2));
  if (key === LEFT_ARROW) k05 = Math.max(0.1, +(k05 - 0.05).toFixed(2));
  if (key === 'a' || key === 'A') auto05 = !auto05;
  if (old !== act05 + ',' + k05) makeSurf05();
  if (key === 's' || key === 'S') saveCanvas('force_length_velocity', 'png');
  return false;
}

// やってみよう
// 1. 中のグラフで、パワーが最大になる速さをさがそう。そのとき力は等尺性の何 % ？
// 2. 伸ばされながら（v < 0）の力は、等尺性より大きい。階段を下りるとき、太ももの前の筋はどちらの向きで働いている？
// 3. ← で k を小さくすると、曲線はどう曲がる？ パワーが最大の速さはどちらへ動く？
// 4. 長さを 1.4 にすると、能動の力は減るのに合計が減りにくいのはなぜ？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let worst = 0, k = 0.25; for (let i = 0; i <= 50; i++) { let v = i / 50; worst = Math.max(worst, Math.abs((fV(v, k) + k) * (v + k) - (1 + k) * k)); }
  check('ヒルの双曲線 (F + a)(v + b) = (F0 + a)·b がどの速さでも成り立つ（1e-12 以内）', worst < 1e-12);
  check('F(0) = F0、F(vmax) = 0', near(fV(0, k), 1, 1e-12) && near(fV(1, k), 0, 1e-12));
  let bv = 0, bp = 0; for (let i = 0; i <= 10000; i++) { let v = i / 10000, p = v * fV(v, k); if (p > bp) { bp = p; bv = v; } }
  check('パワーが最大の速さ：さがした値 ' + fmtN(bv, 4) + ' = 式 √(k² + k) − k = ' + fmtN(vBest(k), 4) + ' ≒ 0.31 vmax', near(bv, vBest(k), 2e-4) && near(bv, 0.31, 0.02));
  let dec = true; for (let i = 1; i <= 140; i++) if (!(fV(-0.4 + i / 100, k) < fV(-0.4 + (i - 1) / 100, k))) dec = false;
  let h = 1e-6, s1 = (fV(h, k) - fV(0, k)) / h, s2 = (fV(0, k) - fV(-h, k)) / h;
  check('速く縮むほど力は減りつづける。v = 0 で左右の傾きが同じ（' + fmtN(s1, 2) + ' と ' + fmtN(s2, 2) + '）', dec && near(s1, s2, 0.01) && near(s1, -5, 0.01));
  check('伸ばされながらの力は F0 より大きく、' + ECC_MAX + '·F0 を超えない', fV(-0.2, k) > 1.1 && fV(-5, k) < ECC_MAX);
  let ml = 0, mf = 0; for (let i = 0; i <= 1200; i++) { let l = 0.4 + i / 1000; if (fL(l) > mf) { mf = fL(l); ml = l; } }
  check('力–長さ：最適長 1 で最大 1、受動の力は 1 以下の長さでは 0', near(ml, 1, 1e-3) && near(mf, 1, 1e-6) && fP(0.9) === 0 && fP(1) === 0 && near(fP(1.6), 1, 1e-9));
  let inv = 0; for (let i = 0; i <= 120; i++) { let v = -0.3 + i / 100; inv = Math.max(inv, Math.abs(fVinv(fV(v, k), k) - v)); }
  check('力 → 速さの逆の計算がもとにもどる（1e-9 以内）', inv < 1e-9);
  reportSelfTest();
}

// ==================================================
// ここから下は「筋肉と運動の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（体育館と黒板：深い緑がかった石板の地、チョークの白、あたたかいオレンジ = 筋・力、空色 = 電気・はかった値）
const BGC = [20, 34, 32];                // 背景（黒板）
const INK = [240, 240, 230];             // 文字（チョークの白）
const ORGC = [255, 164, 84], SKYC = [122, 204, 246], GRNC = [150, 226, 150], REDC = [255, 116, 104], YELC = [250, 222, 120], VIOC = [200, 176, 250];
const OKC = [150, 226, 150], BADC = [255, 116, 104];
const DIMC = [156, 176, 168], PANEL = [27, 45, 42], LINEC = [72, 98, 92], FAINT = [42, 64, 60];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return (/^-0\.?0*$/.test(s) ? s.slice(1) : s).replace('-', '−'); }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function noteR(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(RIGHT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function boardBg() { background(...BGC); }
function toyNote(extra) { note('学習用の模型です。診断や健康の判断には使えません' + (extra ? '　' + extra : ''), 30, height - 14, DIMC, 12); }   // 左下の 1 行
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let len = Math.hypot(x2 - x1, y2 - y1); if (!(len > 0.5)) return;
  let ux = (x2 - x1) / len, uy = (y2 - y1) / len; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), 0, 1) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), 0, 1) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {  // 枠、目盛り（xt, yt の値）、軸の名前（単位つき）
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  stroke(...FAINT);
  for (let v of xt || []) line(gX(g, v), g.y + 1, gX(g, v), g.y + g.h - 1);
  for (let v of yt || []) line(g.x + 1, gY(g, v), g.x + g.w - 1, gY(g, v));
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt || []) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt || []) text(+v.toPrecision(4), g.x - 5, gY(g, v));
  textAlign(RIGHT, BASELINE); fill(...DIMC); textSize(12);
  if (xl) text(xl, g.x + g.w, g.y + g.h + 32);
  textAlign(LEFT, BASELINE); if (yl) text(yl, g.x, g.y - 7);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。枠の外の x は描かない
  let pts = [];
  for (let i = 0; i < arr.length; i++) {
    let xv = xs ? xs[i] : i; if (!isFinite(arr[i]) || xv < g.x0 || xv > g.x1) continue;
    pts.push([gX(g, xv), gY(g, arr[i])]);
  }
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function drawFn(g, fn, col, sw, n) {    // 関数 fn(x) を n 点で描く
  let pts = []; n = n || Math.round(g.w);
  for (let i = 0; i <= n; i++) { let xv = g.x0 + (g.x1 - g.x0) * i / n, yv = fn(xv); if (isFinite(yv)) pts.push([gX(g, xv), gY(g, yv)]); }
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function drawStrip(g, arr, fs, tNow, col, sw) {   // 流れる波形：記録 arr（fs Hz、くり返し）の、時刻 tNow までの (g.x1 − g.x0) 秒を描く
  let span = g.x1 - g.x0, n = arr.length, pts = [], stepN = Math.max(1, Math.floor(span * fs / (g.w * 1.5)));
  let i1 = Math.floor(tNow * fs), i0 = i1 - Math.floor(span * fs);
  for (let i = i0; i <= i1; i += stepN) { let v = arr[((i % n) + n) % n]; pts.push([g.x + (i - i0) / (span * fs) * g.w, gY(g, v)]); }
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
  textAlign(LEFT, BASELINE);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
function valHash(a) {                  // 数の列を 1e-6 に丸めて作る整数のハッシュ（同じ種 → 同じ値、を確かめる）
  let h = 0x811c9dc5;
  for (let v of a) { let q = Math.round(v * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
// ---- 筋の力学の道具：長さ l は最適な長さを 1、速さ v は最大の短縮速度を 1（縮む向きが正）、力は等尺性の最大を 1 とした割合
const HILL_K = 0.25;                     // ★ ヒルの式の a/F0（曲線の曲がり方。小さいほど深く曲がる）
const ECC_MAX = 1.4;                     // ★ 伸ばされながら出せる力の上限（等尺性の何倍か）
function fL(l) { let z = (l - 1) / 0.45; return Math.exp(-z * z); }                            // 能動の力と長さ（l = 1 で最大）
function fP(l) { return l <= 1 ? 0 : (Math.exp(4 * (l - 1) / 0.6) - 1) / (Math.exp(4) - 1); }   // 受動の力（引き伸ばされた並列の弾性。l = 1.6 で 1）
function fV(v, k) {                      // 力と速さ。縮むとき：ヒルの双曲線 (F + a)(v + b) = (F0 + a)·b。伸びるとき：なめらかにつながる曲線（模型）
  k = k || HILL_K; if (v >= 0) return v >= 1 ? 0 : (1 - v) / (1 + v / k);
  let c = (ECC_MAX - 1) / (1 + 1 / k); return 1 + (ECC_MAX - 1) * (-v) / (-v + c);
}
function fVinv(f, k) {                   // 力の割合 → 速さ（fV の逆）
  k = k || HILL_K; if (f <= 0) return 1; if (f <= 1) return (1 - f) / (1 + f / k);
  let c = (ECC_MAX - 1) / (1 + 1 / k), g = Math.min(f, ECC_MAX - 0.02) - 1; return -c * g / (ECC_MAX - 1 - g);
}
function vBest(k) { return Math.sqrt(k * k + k) - k; }   // パワー F·v が最大になる速さ（ヒルの式から）
