// ============================================
// 12 成功率をどう測るか ─ 「10 回中 8 回成功」は本当に 80%？
// ロボットの試行を n 回くり返す実験を何度も行い、成功の割合 p_hat がどれだけばらつくかを見る。
// ウィルソンの信頼区間（95%）：p_hat のまわりに、本当の成功率がたぶん入る範囲をつける。2 つの方法をくらべるには何回試すべきか
// ← → 本当の成功率 p / ↑↓ 1 回の実験の試行数 n / W ふつうの区間（ワルド）も表示 / スペース 止める / R やり直し
// ============================================

const Z95 = 1.959963984540054;            // 95% の z（標準正規分布）
const NS = [5, 10, 20, 50, 100, 200];
const CMP_A = 0.7, CMP_B = 0.8, CMP_NS = [10, 20, 50, 100, 200, 400];   // ★ くらべる 2 つの方法の本当の成功率
let pTrue = 0.8, nIx = 1, showWald = false, running = true, exps = [], tally = { n: 0, wil: 0, wald: 0 }, cmpRes = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  seedRng(712); restart();
  cmpRes = CMP_NS.map((n) => sepProb(n, CMP_A, CMP_B));
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart() { exps = []; tally = { n: 0, wil: 0, wald: 0 }; }
// ★ ウィルソンの区間：中心 (p_hat + z²/2n) / (1 + z²/n)、半幅 z √(p_hat(1 − p_hat)/n + z²/4n²) / (1 + z²/n)
function wilson(k, n) {
  let ph = k / n, z2 = Z95 * Z95, den = 1 + z2 / n, c = (ph + z2 / (2 * n)) / den, h = (Z95 * Math.sqrt((ph * (1 - ph)) / n + z2 / (4 * n * n))) / den;
  return [Math.max(0, c - h), Math.min(1, c + h)];
}
function wald(k, n) { let ph = k / n, h = Z95 * Math.sqrt((ph * (1 - ph)) / n); return [Math.max(0, ph - h), Math.min(1, ph + h)]; }   // ふつうの区間（p_hat ± z√(p_hat(1−p_hat)/n)）
function binomPmf(n, p) {                  // 二項分布 P(k 回成功)、k = 0..n（対数で計算して桁あふれを防ぐ）
  let out = [], lc = 0;
  for (let k = 0; k <= n; k++) { if (k > 0) lc += Math.log(n - k + 1) - Math.log(k); out.push(Math.exp(lc + (k > 0 ? k * Math.log(p) : 0) + (k < n ? (n - k) * Math.log(1 - p) : 0))); }
  return out;
}
function coverage(n, p, fn) { let pm = binomPmf(n, p), c = 0; for (let k = 0; k <= n; k++) { let [lo, hi] = fn(k, n); if (lo <= p && p <= hi) c += pm[k]; } return c; }   // 区間が本当の p を含む確率（ちょうど計算）
// ★ A（0.7）と B（0.8）を n 回ずつ試したとき、「B の区間の下 > A の区間の上」と言える確率（ちょうど計算）
function sepProb(n, pa, pb) { let ma = binomPmf(n, pa), mb = binomPmf(n, pb), ua = [], lb = [], s = 0; for (let k = 0; k <= n; k++) { ua.push(wilson(k, n)[1]); lb.push(wilson(k, n)[0]); } for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) if (lb[j] > ua[i]) s += ma[i] * mb[j]; return s; }
function runExperiment() {
  let n = NS[nIx], k = 0; for (let t = 0; t < n; t++) if (rnd() < pTrue) k++;
  let wi = wilson(k, n), wa = wald(k, n); exps.push({ k, n, wi, wa }); if (exps.length > 400) exps.shift();
  tally.n++; if (wi[0] <= pTrue && pTrue <= wi[1]) tally.wil++; if (wa[0] <= pTrue && pTrue <= wa[1]) tally.wald++;
}

function draw() {
  background(...BG);
  if (running && frameCount % 6 === 0) runExperiment();
  let n = NS[nIx];
  hudTitle('成功率と信頼区間：n 回ためして k 回成功したら、本当の成功率はどのくらい？', '← → 本当の成功率 p = ' + fmtN(pTrue, 2) + '　↑↓ 1 回の実験の試行数 n = ' + n + '　W ワルドの区間も ' + (showWald ? 'ON' : 'OFF') + '　スペース ' + (running ? '止める' : '再開') + '　R やり直し');
  // ---- 区間の束（最近 30 回の実験）
  let gx = 40, gw = width * 0.46, gy = 110, rows = 30, rh = Math.min(16, (height - 330) / rows), X = (v) => gx + v * gw;
  note('最近の実験（1 行 = n 回ためした結果）。線 = ウィルソンの 95% 区間、点 = p_hat = k/n', gx, gy, INK, 14);
  stroke(...LINEC); for (let v = 0; v <= 1.0001; v += 0.1) line(X(v), gy + 10, X(v), gy + 14 + rows * rh);
  noStroke(); fill(...DIMC); textSize(11); textAlign(CENTER, TOP); for (let v = 0; v <= 1.0001; v += 0.2) text(fmtN(v, 1), X(v), gy + 18 + rows * rh);
  stroke(...INK); strokeWeight(2); line(X(pTrue), gy + 6, X(pTrue), gy + 16 + rows * rh);
  exps.slice(-rows).forEach((e, i) => {
    let y = gy + 18 + i * rh, ok = e.wi[0] <= pTrue && pTrue <= e.wi[1];
    if (showWald) { stroke(...PLUM, 140); strokeWeight(2); line(X(e.wa[0]), y + 4, X(e.wa[1]), y + 4); }
    stroke(...(ok ? TEAL : CRIM)); strokeWeight(3); line(X(e.wi[0]), y, X(e.wi[1]), y); noStroke(); fill(...INK); circle(X(e.k / e.n), y, 6);
  });
  let last = exps[exps.length - 1], ty = gy + 50 + rows * rh;
  if (last) note('いまの実験：' + last.n + ' 回中 ' + last.k + ' 回成功 → p_hat = ' + fmtN(last.k / last.n, 2) + '、ウィルソンの区間 [' + fmtN(last.wi[0], 3) + ', ' + fmtN(last.wi[1], 3) + ']', gx, ty, INK, 15);
  note('区間が本当の p をふくんだ割合：ウィルソン ' + (tally.n ? fmtN((100 * tally.wil) / tally.n, 1) : '—') + ' %' + (showWald ? '　ワルド ' + (tally.n ? fmtN((100 * tally.wald) / tally.n, 1) : '—') + ' %' : '') + '（' + tally.n + ' 回の実験。ねらいは 95 %）', gx, ty + 24, TEAL, 14);
  note('ちょうど計算すると：ウィルソン ' + fmtN(100 * coverage(n, pTrue, wilson), 1) + ' %、ワルド ' + fmtN(100 * coverage(n, pTrue, wald), 1) + ' %（n が小さいとワルドは 95 % に届かない）', gx, ty + 48, DIMC, 13);
  // ---- p_hat のヒストグラムと二項分布
  let hx = width * 0.55, hw = width - hx - 40, g = { x: hx + 20, y: 120, w: hw - 20, h: height * 0.3, x0: -0.5, x1: n + 0.5, y0: 0, y1: 1 };
  let pm = binomPmf(n, pTrue), counts = new Array(n + 1).fill(0); for (let e of exps) if (e.n === n) counts[e.k]++;
  let tot = sumOf(counts) || 1, top = Math.max(...pm, ...counts.map((c) => c / tot)) * 1.1; g.y1 = top;
  plotAxes(g, '成功の回数 k', 'k の割合：棒 = 実験、点 = 二項分布（ちょうど）', [0, Math.round(n / 2), n], [0, +top.toFixed(2)]);
  for (let k = 0; k <= n; k++) { let bw = Math.max(1, g.w / (n + 1) - 1), h = (counts[k] / tot / top) * g.h; noStroke(); fill(...STEEL, 160); rect(gX(g, k) - bw / 2, g.y + g.h - h, bw, h); fill(...ORANGE); circle(gX(g, k), gY(g, pm[k]), Math.min(8, 3 + 200 / n)); }
  // ---- 2 つの方法をくらべる
  let cy = g.y + g.h + 80;
  note('方法 A（本当は ' + CMP_A + '）と方法 B（本当は ' + CMP_B + '）を n 回ずつ試して、', hx, cy, INK, 14);
  note('「B の区間が A の区間より完全に上」と言える確率（ちょうど計算）', hx, cy + 20, INK, 14);
  CMP_NS.forEach((m, i) => { let v = cmpRes[i] || 0, y = cy + 36 + i * 28; noStroke(); fill(...PANEL); rect(hx + 90, y, hw - 160, 20, 4); fill(...ORANGE); rect(hx + 90, y, (hw - 160) * v, 20, 4); note('n = ' + m, hx, y + 15, INK, 14); note(fmtN(100 * v, 0) + ' %', hx + hw - 60, y + 15, INK, 14); });
  note('10 回ずつでは、差のある 2 つの方法もほとんど見分けられない', hx, cy + 36 + CMP_NS.length * 28 + 14, DIMC, 13);
  drawSelfTest();
}

function keyPressed() {
  if (key === RIGHT_ARROW) { pTrue = Math.min(0.99, Math.round((pTrue + 0.05) * 100) / 100); restart(); }
  if (key === LEFT_ARROW) { pTrue = Math.max(0.01, Math.round((pTrue - 0.05) * 100) / 100); restart(); }
  if (key === UP_ARROW) { nIx = Math.min(NS.length - 1, nIx + 1); restart(); }
  if (key === DOWN_ARROW) { nIx = Math.max(0, nIx - 1); restart(); }
  if (key === 'w' || key === 'W') showWald = !showWald;
  if (key === ' ') running = !running;
  if (key === 'r' || key === 'R') restart();
  return false;
}

// やってみよう
// 1. n = 10、p = 0.8 で実験を続けよう。p_hat が 0.6 や 1.0 になることは何回ある？
// 2. W でワルドの区間も出し、p = 0.95、n = 10 にしてみよう。10 回とも成功したときのワルドの区間は？
// 3. ↑ で n を 100 にすると、区間の幅はどのくらい細くなる？（だいたい 1/√n）
// 4. 自分のロボットの改良が「本当に良くなった」と言うには何回ためす？ 右下の表から考えよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let okC = true, okB = true;
  for (let n = 1; n <= 50; n++) for (let k = 0; k <= n; k++) { let [lo, hi] = wilson(k, n); if (!(lo <= k / n + 1e-12 && k / n <= hi + 1e-12)) okC = false; if (!(lo >= 0 && hi <= 1 && lo < hi)) okB = false; }
  check('ウィルソンの区間は p_hat をふくむ（n ≤ 50 の全部の k）', okC);
  check('区間はいつも [0, 1] の中で、幅は正（0 回成功・全部成功でも）', okB);
  let w1 = wilson(8, 10), w2 = wilson(16, 20), w3 = wilson(80, 100), w4 = wilson(800, 1000), wd = (w) => w[1] - w[0];
  check('同じ p_hat = 0.8 なら、n が増えるほど区間は細い（' + [w1, w2, w3, w4].map((w) => fmtN(wd(w), 3)).join(' > ') + '）', wd(w1) > wd(w2) && wd(w2) > wd(w3) && wd(w3) > wd(w4));
  let ph = 0.8, n = 10, z2 = Z95 * Z95, A = 1 + z2 / n, B = -(2 * ph + z2 / n), C = ph * ph, disc = Math.sqrt(B * B - 4 * A * C);
  check('8/10 の区間 [' + fmtN(w1[0], 4) + ', ' + fmtN(w1[1], 4) + '] = 2 次方程式 (p_hat − p)² = z² p(1 − p)/n の 2 つの解', near(w1[0], (-B - disc) / (2 * A), 1e-12) && near(w1[1], (-B + disc) / (2 * A), 1e-12));
  check('二項分布の確率の合計 = 1（n = 10, 200）', near(sumOf(binomPmf(10, 0.8)), 1, 1e-12) && near(sumOf(binomPmf(200, 0.3)), 1, 1e-10));
  let wa = wald(10, 10);
  check('10 回とも成功：ワルドの区間は幅 0（[1, 1]）になってしまうが、ウィルソンは [' + fmtN(wilson(10, 10)[0], 3) + ', 1]', wa[0] === 1 && wa[1] === 1 && wilson(10, 10)[0] < 0.75);
  let cw = coverage(20, 0.5, wilson), cwa = coverage(10, 0.9, wald);
  check('ちょうど計算した「ふくむ確率」：ウィルソン（n = 20, p = 0.5）' + fmtN(100 * cw, 1) + ' % ≥ 90 %、ワルド（n = 10, p = 0.9）は ' + fmtN(100 * cwa, 1) + ' % < 90 %', cw >= 0.9 && cwa < 0.9);
  check('2 つの方法の見分けやすさは n とともに増える', sepProb(10, CMP_A, CMP_B) < sepProb(100, CMP_A, CMP_B) && sepProb(100, CMP_A, CMP_B) < sepProb(400, CMP_A, CMP_B));
  reportSelfTest();
}

// ==================================================
// ここから下は「フィジカル AI の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（工房の朝：明るい灰色の作業台、信号のオレンジ = 行動・命令、鋼の青 = 知覚・センサ）
const BG = [236, 233, 227];             // 背景（あたたかい明るい灰色）
const INK = [34, 36, 42];               // 文字（濃い墨色）
const ORANGE = [226, 100, 28], STEEL = [44, 98, 150], TEAL = [20, 130, 112], PLUM = [132, 72, 156], GOLD = [184, 134, 10], CRIM = [200, 50, 60];
const DIMC = [112, 108, 102], PANEL = [224, 220, 212], LINEC = [184, 178, 168], OKC = [34, 136, 70];
function clampv(v, a, b) { return v < a ? a : v > b ? b : v !== v ? a : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function wrapPi(a) { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; }   // 角度を −π〜π に
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { noStroke(); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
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
function sampleFrom(p) { let u = rnd() * sumOf(p), c = 0; for (let i = 0; i < p.length; i++) { c += p[i]; if (u < c) return i; } return p.length - 1; }   // 確率 p[i] で i を返す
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
function drawCurve(g, arr, col, sw, xOf) {   // arr[i] を x = xOf(i)（なければ i）に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xOf ? xOf(i) : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { noStroke(); fill(...c); rect(x, y - 5, 16, 10, 2); fill(...INK); text(s, x + 22, y); y += 20; }
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印
  let L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 7;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  push(); noStroke(); fill(drawingContext.strokeStyle); triangle(x2, y2, x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5, x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5); pop();
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function noNaN(v) { return Array.isArray(v) || ArrayBuffer.isView(v) ? Array.from(v).every(noNaN) : !(typeof v === 'number' && v !== v); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : CRIM)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
