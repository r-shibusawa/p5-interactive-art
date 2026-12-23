// ============================================
// 09 スピンエコー ─ 磁場には小さなむらがあり、場所ごとに回る速さが少しちがう。だから倒した直後にそろっていた矢印は、
// ばらばらの向きに広がって、信号が消える（まだ矢印は残っているのに）。そこで時刻 TE/2 に 180°パルスを打つと、
// 進んでいた矢印は「遅れ」に、遅れていた矢印は「進み」に変わり、同じ速さで回りつづけて、時刻 TE にまたそろう = エコー
// 走者の例え：速さのちがう走者が、合図で全員いっせいに回れ右をすると、同時にスタートの線へもどる
// 180°パルスでもどらない分（T2 の減り）だけ、エコーは低くなる
// スペース 止める／進める　← → TE　↑↓ 磁場のむら　P 180°パルス あり／なし　E エコーの数　R 最初から　S 保存
// ============================================

const T1S = 900, T2S = 160;              // ★ 緩和の時間 [ms]（学習用の値）
const NSP09 = 201;                       // 計算する矢印の数（絵には 13 本だけ描く）
let teSet = 80, spread09 = 20, pulse09 = true, nEcho = 1, run09 = true, t09 = 0, curve09 = [], off09 = [], tMax09 = 200;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  resetAll();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function offsets09(n, sdHz) {            // 回る速さのずれ [rad/ms]：正規分布の形に、等しい割合でならべる（乱数は使わない）
  let o = []; for (let k = 0; k < n; k++) { let p = (k + 0.5) / n, a = -6, b = 6; for (let q = 0; q < 50; q++) { let m = (a + b) / 2; if (0.5 * (1 + erf09(m / Math.SQRT2)) < p) a = m; else b = m; } o.push((((a + b) / 2) * sdHz * 2 * Math.PI) / 1000); }
  return o;
}
function erf09(x) { let t = 1 / (1 + 0.3275911 * Math.abs(x)), y = 1 - t * Math.exp(-x * x) * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))); return x < 0 ? -y : y; }
function spinAt(w, t, te, on, ne) {      // 90°パルス（t = 0）のあと、時刻 t の磁化。180°パルス（x 軸のまわり）は te/2、3te/2、… に ne 回
  let m = rotMy([0, 0, 1], Math.PI / 2), now = 0;
  if (on) for (let k = 0; k < ne && (k + 0.5) * te <= t; k++) { m = freeM(m, (k + 0.5) * te - now, T1S, T2S, w); m = rotMx(m, Math.PI); now = (k + 0.5) * te; }
  return freeM(m, t - now, T1S, T2S, w);
}
function groupAt(ws, t, te, on, ne) { let x = 0, y = 0; for (let w of ws) { let m = spinAt(w, t, te, on, ne); x += m[0]; y += m[1]; } return Math.hypot(x, y) / ws.length; }   // 全部を足した信号の大きさ
function runnerAt(v, t, te, on, ne) { let p = 0, d = 1, now = 0; if (on) for (let k = 0; k < ne && (k + 0.5) * te <= t; k++) { p += d * v * ((k + 0.5) * te - now); d = -d; now = (k + 0.5) * te; } return p + d * v * (t - now); }   // 走者の位置（合図のたびに回れ右）
function resetAll() { off09 = offsets09(NSP09, spread09); tMax09 = (nEcho + 0.6) * teSet; t09 = 0; curve09 = []; for (let k = 0; k <= 240; k++) curve09.push(groupAt(off09, (k * tMax09) / 240, teSet, pulse09, nEcho)); }

function draw() {
  roomBg();
  hudTitle('スピンエコー：ばらばらになった矢印を、180°パルスで巻きもどす', 'スペース 止める／進める　← → TE　↑↓ 磁場のむら　P 180°パルス　E エコーの数　R 最初から　S 保存');
  if (run09) { t09 += ((tMax09 / 9) * Math.min(deltaTime, 50)) / 1000; if (t09 > tMax09) t09 = 0; }
  let r = Math.min(170, (height - 420) / 2, width * 0.15), cx = 60 + r, cy = 140 + r, show = []; for (let k = 0; k < 13; k++) show.push(off09[Math.floor(((k + 0.5) / 13) * NSP09)]);
  // ---- 左上：いっしょに回る座標で、横の面を上から見た矢印
  noFill(); stroke(...LINEC); strokeWeight(1.5); ellipse(cx, cy, 2 * r, 2 * r); line(cx - r, cy, cx + r, cy); line(cx, cy - r, cx, cy + r);
  let e2 = Math.exp(-t09 / T2S); show.forEach((w, k) => { let m = spinAt(w, t09, teSet, pulse09, nEcho), u = k / 12; stroke(158 + 97 * u, 204 - 18 * u, 240 - 148 * u); strokeWeight(2); arrowLine(cx, cy, cx + (m[0] * r) , cy - m[1] * r, 9); });
  let sum = [0, 0]; for (let w of off09) { let m = spinAt(w, t09, teSet, pulse09, nEcho); sum[0] += m[0] / NSP09; sum[1] += m[1] / NSP09; } stroke(...INK); strokeWeight(5); arrowLine(cx, cy, cx + sum[0] * r, cy - sum[1] * r, 14);
  note('磁化の矢印（上から。平均の速さで回る座標）', 50, 122, INK, 14); note('白い太い矢印 = 全部の平均 = 信号', 50, cy + r + 24, INK, 13); note('色 = 回る速さ（青 おそい → 黄 速い）', 50, cy + r + 44, DIMC, 13);
  // ---- 右上：走者の例え
  let lx = cx + r + 90, lw = width - lx - 60, ly = 140, lh = 2 * r, zero = lx + lw * 0.5, vmax = 1.05 * Math.max(...show.map(Math.abs)) * teSet * 0.62, flipT = pulse09 && [...Array(nEcho).keys()].some((k) => Math.abs(t09 - (k + 0.5) * teSet) < tMax09 * 0.025);
  panelBox(lx, ly, lw, lh); note('走者の例え：速さのちがう 13 人（線の右 = 平均より進み、左 = 遅れ）', lx, 122, INK, 14); stroke(...INK); strokeWeight(2); line(zero, ly, zero, ly + lh);
  show.forEach((w, k) => { let y = ly + ((k + 0.5) / 13) * lh, x = clampv(zero + (runnerAt(w, t09, teSet, pulse09, nEcho) / (vmax || 1)) * lw * 0.48, lx + 8, lx + lw - 8), u = k / 12; stroke(...LINEC); strokeWeight(1); line(lx + 4, y, lx + lw - 4, y); noStroke(); fill(158 + 97 * u, 204 - 18 * u, 240 - 148 * u); ellipse(x, y, 13, 13); });
  if (flipT) { noStroke(); fill(255, 134, 134, 60); rect(lx, ly, lw, lh); tagNote('180°パルス：全員、回れ右！', zero + 16, ly + 24, ROSE, 16); }
  if (pulse09 && Math.abs(t09 - teSet) < tMax09 * 0.03) tagNote('エコー：同時にスタートの線へ', zero + 16, ly + 24, AMB, 16);
  // ---- 下：信号
  let gy = ly + lh + 84, gh = Math.max(130, height - gy - 90), g = { x: 80, y: gy, w: width - 440, h: gh, x0: 0, x1: tMax09, y0: 0, y1: 1.05 }, xs = curve09.map((v, k) => (k * tMax09) / 240), tk = [0]; for (let k = 1; k <= nEcho; k++) tk.push(teSet * k);
  plotAxes(g, '時間 [ms]', '信号の大きさ（全部の矢印の平均の長さ）', tk, [0, 0.5, 1]); drawCurve(g, xs.map((t) => Math.exp(-t / T2S)), DIMC, 1.5, xs); drawCurve(g, curve09, ICE, 3, xs);
  if (pulse09) for (let k = 0; k < nEcho; k++) { let x = gX(g, (k + 0.5) * teSet); stroke(...ROSE); strokeWeight(2); line(x, g.y, x, g.y + gh); note('180°', x + 5, g.y + 16, ROSE, 13); note('エコー', gX(g, (k + 1) * teSet) - 18, gY(g, Math.exp(-((k + 1) * teSet) / T2S)) - 10, AMB, 13); }
  stroke(...AMB); strokeWeight(1.5); line(gX(g, t09), g.y, gX(g, t09), g.y + gh); note('e^(−t/T2)', g.x + g.w - 70, gY(g, Math.exp(-tMax09 / T2S)) - 8, DIMC, 13);
  let tx = g.x + g.w + 40, ec = groupAt(off09, teSet, teSet, pulse09, nEcho), id = Math.exp(-teSet / T2S);
  note('TE = ' + teSet + ' ms　むら ±' + spread09 + ' Hz', tx, gy + 12, AMB, 16); note('180°パルス：' + (pulse09 ? 'あり' : 'なし') + '（P）　エコー ' + nEcho + ' 回（E）', tx, gy + 40, INK, 14);
  note('t = TE の信号　' + fmtN(ec, 3), tx, gy + 68, ICE, 15); note('e^(−TE/T2) = ' + fmtN(id, 3), tx, gy + 92, DIMC, 14); note(pulse09 ? 'むらによる広がりは、全部もどる' : 'むらで広がったまま、もどらない', tx, gy + 118, pulse09 ? OKC : ROSE, 14); note('T2 = ' + T2S + ' ms（もどせない減り）', tx, gy + 140, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === ' ') run09 = !run09;
  if (key === RIGHT_ARROW) { teSet = Math.min(200, teSet + 10); resetAll(); }
  if (key === LEFT_ARROW) { teSet = Math.max(30, teSet - 10); resetAll(); }
  if (key === UP_ARROW) { spread09 = Math.min(60, spread09 + 5); resetAll(); }
  if (key === DOWN_ARROW) { spread09 = Math.max(0, spread09 - 5); resetAll(); }
  if (key === 'p' || key === 'P') { pulse09 = !pulse09; resetAll(); }
  if (key === 'e' || key === 'E') { nEcho = (nEcho % 3) + 1; resetAll(); }
  if (key === 'r' || key === 'R') { teSet = 80; spread09 = 20; pulse09 = true; nEcho = 1; run09 = true; resetAll(); }
  if (key === 's' || key === 'S') saveCanvas('spin_echo', 'png');
  return false;
}

// やってみよう
// 1. P で 180°パルスをなしにしよう。信号はもどってくる？
// 2. ↑ でむらを大きくすると、信号は速く消える。エコーの高さは変わる？
// 3. E でエコーを 3 回にすると、山の頂上はどの曲線の上に並ぶ？
// 4. ★ T2S を 40 にすると？（180°パルスでも、もどせないものがある）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let ws = offsets09(101, 25), id = Math.exp(-80 / T2S), e = groupAt(ws, 80, 80, true, 1), n = groupAt(ws, 80, 80, false, 1);
  check('t = TE のエコーは e^(−TE/T2) の 99 % をこえる（比 ' + fmtN(e / id, 5) + '）', e / id > 0.99 && e / id < 1 + 1e-9);
  check('180°パルスがないと、t = TE の信号はほとんど残らない（' + fmtN(n / id, 3) + ' < 0.05）', n / id < 0.05);
  check('正規分布のむらでの消え方 = exp(−(σt)²/2)·e^(−t/T2)（t = 6 ms、±2 %）', Math.abs(groupAt(ws, 6, 80, false, 1) / (Math.exp(-((25 * 2 * Math.PI * 0.006) ** 2) / 2) * Math.exp(-6 / T2S)) - 1) < 0.02);
  let best = 0, bv = -1; for (let t = 50; t <= 110; t += 0.5) { let v = groupAt(ws, t, 80, true, 1); if (v > bv) { bv = v; best = t; } } check('180°パルスのあとの山の頂上は t = TE（' + best + ' ms、±1 ms）', Math.abs(best - 80) <= 1);
  check('3 回のエコーの頂上は、どれも e^(−t/T2) の上（99 % 以上）', [1, 2, 3].every((k) => groupAt(ws, 80 * k, 80, true, 3) / Math.exp((-80 * k) / T2S) > 0.99));
  check('走者の例え：速さがちがっても、全員が同時にスタートの線へもどる（1e-9）。途中では広がっている', ws.every((w) => near(runnerAt(w, 80, 80, true, 1), 0, 1e-9)) && Math.abs(runnerAt(ws[0], 40, 80, true, 1)) > 5);
  reportSelfTest();
}

// ==================================================
// ここから下は「画像をつくる道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（読影室：炭色の部屋、青白い画像の光、こはく色の印）
const ROOM = [22, 24, 28];               // 背景（炭色）
const INK = [238, 236, 228];             // 文字（オフホワイト）
const ICE = [158, 204, 240], AMB = [255, 186, 92], MINT = [140, 220, 176], ROSE = [255, 134, 134], OKC = [112, 214, 152], BADC = [255, 112, 112];
const DIMC = [160, 168, 182], PANEL = [33, 37, 44], LINEC = [78, 86, 100];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function tagNote(s, x, y, col, sz) {     // 絵の上に重ねる文字（うしろに暗い板）
  textSize(sz || 14); noStroke(); fill(ROOM[0], ROOM[1], ROOM[2], 215); rect(x - 6, y - (sz || 14) - 3, textWidth(s) + 12, (sz || 14) + 11, 4); note(s, x, y, col, sz || 14);
}
function roomBg() { background(...ROOM); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ雑音をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndRange(a, b) { return a + (b - a) * rnd(); }
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー法）
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
function poissonOf(lam) {               // 平均 lam のポアソン分布の乱数。小さい平均は「かけ算で数える」方法、50 以上は正規分布で近似（四捨五入、0 以上）
  if (!(lam > 0)) return 0;
  if (lam >= 50) return Math.max(0, Math.round(lam + Math.sqrt(lam) * randn()));
  let lim = Math.exp(-lam), k = 0, p = rnd(); while (p > lim) { k++; p *= rnd(); } return k;
}
// ---- 磁化の道具（ブロッホ方程式を、磁場といっしょに回る座標で）。M = [Mx, My, Mz]、つり合いは [0, 0, 1]
// 積分器は使わない：パルスは一瞬の回転、パルスのあいだは「厳密な解」（回転 + 指数関数の緩和）で進める
const GAMMA = 42.577;                    // 水素の原子核の γ/2π [MHz/T]
function rotMx(m, a) { let c = Math.cos(a), s = Math.sin(a); return [m[0], c * m[1] - s * m[2], s * m[1] + c * m[2]]; }    // x 軸のまわりに a [rad]
function rotMy(m, a) { let c = Math.cos(a), s = Math.sin(a); return [c * m[0] + s * m[2], m[1], -s * m[0] + c * m[2]]; }   // y 軸のまわりに a [rad]
function freeM(m, t, t1, t2, w) {        // 時間 t [ms] の自由な動き：横は角速度 w [rad/ms] で回りながら T2 で消え、縦は T1 で 1 にもどる
  let e1 = Math.exp(-t / t1), e2 = Math.exp(-t / t2), c = Math.cos(w * t), s = Math.sin(w * t);
  return [e2 * (c * m[0] - s * m[1]), e2 * (s * m[0] + c * m[1]), 1 + (m[2] - 1) * e1];
}
function lenM(m) { return Math.hypot(m[0], m[1], m[2]); }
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
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 32); text(yl, g.x, g.y - 8);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く（空の beginShape を作らない）
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 700 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 700)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
