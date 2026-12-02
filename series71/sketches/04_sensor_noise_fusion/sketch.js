// ============================================
// 04 センサは正直でない ─ 傾きを 2 つのくせのあるセンサから推定する（相補フィルタ）
// 角速度計（ジャイロ）：短い時間は正確だが、ゆっくりずれる（バイアス）→ 積分すると、どんどん離れていく
// 加速度計：重力の向きから傾きがわかるが、ノイズが大きく、ゆれると重力以外の加速度もまざる
// 相補フィルタ：θ_hat ← α (θ_hat + ω Δt) + (1 − α) θ_加速度　（速い変化はジャイロ、ゆっくりした変化は加速度計を信じる）
// ↑↓ α / ← → ジャイロのずれの大きさ / N 加速度計のノイズ 大/小 / M マウスで傾ける / R やり直し
// ============================================

const FS = 120, DT = 1 / FS;            // ★ センサを読む回数（1 秒に 120 回）
const ALPHAS = [0, 0.5, 0.8, 0.9, 0.95, 0.98, 0.99, 0.995, 0.999, 1];
let alphaIx = 5;                         // ★ α = 0.98 から
let biasWalk = 0.004;                    // ★ ジャイロのバイアスがふらつく速さ（rad/s/√s）
let accNoise = 0.6;                      // ★ 加速度計のノイズ（m/s²）
const GYRO_SD = 0.01, GYRO_Q = 0.001, ACC_Q = 0.02, GRAV = 9.81;   // ジャイロのノイズ・量子化（1 目盛り）、加速度計の 1 目盛り
let simT = 0, truth = 0, truthPrev = 0, truthVel = 0, bias = 0, estG = 0, estC = 0, estA = 0, hist = [], mouseMode = false;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  seedRng(74); restart();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart() { simT = 0; truth = 0; truthPrev = 0; truthVel = 0; bias = 0.03; estG = 0; estC = 0; estA = 0; hist = []; }
function quantize(v, q) { return Math.round(v / q) * q; }      // ★ 量子化：1 目盛り q の倍数に丸める
function autoTilt(t) { return 0.6 * Math.sin(0.7 * t) + 0.3 * Math.sin(1.9 * t + 1) + 0.15 * Math.sin(5.3 * t); }   // ★ 本当の傾き（rad）
// ★ センサのモデル：真の値 + バイアス + ノイズ → 量子化
function readGyro(trueRate, b, sd) { return quantize(trueRate + b + sd * randn(), GYRO_Q); }
function readAccelTilt(th, linAcc, sd) {   // 加速度計 2 軸 → 傾き = atan2(ax, az)
  let ax = quantize(GRAV * Math.sin(th) + linAcc + sd * randn(), ACC_Q), az = quantize(GRAV * Math.cos(th) + sd * randn(), ACC_Q);
  return Math.atan2(ax, az);
}
function compStep(est, gyro, accTilt, a, dt) { return a * (est + gyro * dt) + (1 - a) * accTilt; }   // ★ 相補フィルタの 1 歩
function sensorTick() {
  simT += DT; truthPrev = truth;
  truth = mouseMode ? clampv(truth + 0.08 * ((map(mouseY, 0, height, 1, -1)) - truth), -1.2, 1.2) : autoTilt(simT);
  let rate = (truth - truthPrev) / DT, acc = (rate - truthVel) / DT; truthVel = rate;
  bias += biasWalk * Math.sqrt(DT) * randn();
  let g = readGyro(rate, bias, GYRO_SD), at = readAccelTilt(truth, clampv(0.25 * acc, -20, 20), accNoise), a = ALPHAS[alphaIx];
  estA = at; estG += g * DT; estC = compStep(estC, g, at, a, DT);
  hist.push([truth, estA, estG, estC]); if (hist.length > FS * 10) hist.shift();
}
function rmsOf(k) { if (!hist.length) return 0; let s = 0; for (let h of hist) s += (h[k] - h[0]) ** 2; return Math.sqrt(s / hist.length); }

function draw() {
  background(...BG);
  sensorTick(); sensorTick();
  let a = ALPHAS[alphaIx];
  hudTitle('センサの融合：ずれるジャイロと、うるさい加速度計から、傾きを推定する', '↑↓ α = ' + a + '　← → ジャイロのずれ ' + fmtN(biasWalk, 3) + '　N 加速度計のノイズ ' + fmtN(accNoise, 1) + ' m/s²　M マウスで傾ける ' + (mouseMode ? 'ON' : 'OFF') + '　R やり直し');
  // ---- 傾く板と 3 つの推定
  let cx = width * 0.18, cy = height * 0.42, L = Math.min(170, width * 0.14);
  let bar = (th, col, sw, len) => { stroke(...col); strokeWeight(sw); line(cx - Math.cos(th) * len, cy + Math.sin(th) * len, cx + Math.cos(th) * len, cy - Math.sin(th) * len); };
  noStroke(); fill(...PANEL); circle(cx, cy, 2 * L + 40);
  bar(truth, INK, 12, L); bar(estA, STEEL, 2, L * 0.95); bar(estG, PLUM, 3, L * 0.9); bar(estC, ORANGE, 5, L * 0.85);
  noStroke(); fill(...INK); circle(cx, cy, 14);
  legend(cx - L, cy + L + 50, [[INK, '本当の傾き ' + fmtN((truth * 180) / Math.PI, 1) + '°'], [STEEL, '加速度計だけ'], [PLUM, 'ジャイロを積分しただけ'], [ORANGE, '相補フィルタ（α = ' + a + '）']]);
  note('ジャイロのバイアス（いまのずれ）：' + fmtN(bias, 3) + ' rad/s', cx - L, cy + L + 150, DIMC, 13);
  // ---- 時間のグラフ
  let px = width * 0.38, pw = width - px - 40, g = { x: px, y: 110, w: pw, h: height * 0.45, x0: 0, x1: FS * 10, y0: -1.4, y1: 1.4 };
  plotAxes(g, '時間（最近 10 秒）', '傾き（rad）', [], [-1, -0.5, 0, 0.5, 1]);
  drawCurve(g, hist.map((h) => h[1]), STEEL, 1); drawCurve(g, hist.map((h) => h[2]), PLUM, 2);
  drawCurve(g, hist.map((h) => h[0]), INK, 4); drawCurve(g, hist.map((h) => h[3]), ORANGE, 2);
  // ---- 誤差の大きさ（RMS）
  let by = g.y + g.h + 60, names = [['加速度計だけ', STEEL, 1], ['ジャイロを積分しただけ', PLUM, 2], ['相補フィルタ', ORANGE, 3]], top = 0.4;
  note('最近 10 秒の誤差の大きさ（RMS、rad）：小さいほど良い', px, by, INK, 15);
  names.forEach(([nm, col, k], i) => { let v = rmsOf(k), y = by + 22 + i * 34; noStroke(); fill(...PANEL); rect(px + 200, y, pw - 260, 22, 4); fill(...col); rect(px + 200, y, (pw - 260) * clampv(v / top, 0, 1), 22, 4); note(nm, px, y + 16, INK, 14); note(fmtN(v, 3), px + pw - 50, y + 16, INK, 14); });
  note('α を 1 に近づけるほどジャイロを信じる（ノイズに強いが、ずれが残る）。0 に近いほど加速度計を信じる（ずれないが、うるさい）', px, by + 140, DIMC, 13);
  drawSelfTest();
}

function keyPressed() {
  if (key === UP_ARROW) alphaIx = Math.min(ALPHAS.length - 1, alphaIx + 1);
  if (key === DOWN_ARROW) alphaIx = Math.max(0, alphaIx - 1);
  if (key === RIGHT_ARROW) biasWalk = Math.min(0.05, biasWalk * 2);
  if (key === LEFT_ARROW) biasWalk = Math.max(0.0005, biasWalk / 2);
  if (key === 'n' || key === 'N') accNoise = accNoise > 0.3 ? 0.1 : 0.6;
  if (key === 'm' || key === 'M') mouseMode = !mouseMode;
  if (key === 'r' || key === 'R') restart();
  return false;
}

// やってみよう
// 1. ↑↓ で α を 0 → 0.98 → 1 と変えて、オレンジの線のふるまいと RMS を見よう。いちばん良い α はどこ？
// 2. → でジャイロのずれを大きくすると、良い α はどちらへ動く？ N でノイズを小さくすると？
// 3. M でマウスを上下に速く動かすと、加速度計だけの線が大きくゆれる（重力以外の加速度がまざる）
// 4. compStep を「2 つの平均」(est + gyro·dt + accTilt) / 2 にかえると何がこまる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(740);
  check('量子化：1 目盛り q に丸めた誤差は q/2 以下', [0.12345, -0.98765, 3.14159].every((v) => Math.abs(quantize(v, 0.02) - v) <= 0.01 + 1e-15));
  let e = 0; for (let k = 0; k < 2000; k++) e = compStep(e, 0, 0.4, 0.98, DT);
  check('ノイズのない一定の傾き 0.4 rad：相補フィルタは 0 から出発しても真の値に近づく（誤差 < 1e-9）', Math.abs(e - 0.4) < 1e-9);
  let b = 0.02, ec = 0, eg = 0, a = 0.98; for (let k = 0; k < FS * 10; k++) { eg += b * DT; ec = compStep(ec, b, 0, a, DT); }
  check('一定のバイアス 0.02 rad/s：積分だけだと 10 秒で 0.2 rad ずれる', near(eg, 0.2, 1e-9));
  check('相補フィルタのずれは αbΔt/(1 − α) = ' + fmtN((a * b * DT) / (1 - a), 5) + ' rad で止まる', near(ec, (a * b * DT) / (1 - a), 1e-9));
  let x1 = 0.3, x0 = 0.3, xg = 0.3, okE = true;
  for (let k = 0; k < 50; k++) { let gg = 0.1 * randn(), aa = 0.3 + 0.1 * randn(); x1 = compStep(x1, gg, aa, 1, DT); xg += gg * DT; x0 = compStep(x0, gg, aa, 0, DT); if (!near(x1, xg, 1e-12) || x0 !== aa) okE = false; }
  check('α = 1 はジャイロの積分そのもの、α = 0 は加速度計そのもの', okE);
  // 20 秒の実験（種つき）で、3 つの推定の誤差をくらべる
  let tr = 0, trP = 0, vel = 0, bs = 0.03, eA = 0, eG = 0, eC = 0, sA = 0, sG = 0, sC = 0, n = FS * 20;
  for (let k = 1; k <= n; k++) {
    trP = tr; tr = autoTilt(k * DT); let rate = (tr - trP) / DT, acc = (rate - vel) / DT; vel = rate; bs += 0.004 * Math.sqrt(DT) * randn();
    let gy = readGyro(rate, bs, GYRO_SD), at = readAccelTilt(tr, clampv(0.25 * acc, -20, 20), 0.6);
    eA = at; eG += gy * DT; eC = compStep(eC, gy, at, 0.98, DT); sA += (eA - tr) ** 2; sG += (eG - tr) ** 2; sC += (eC - tr) ** 2;
  }
  [sA, sG, sC] = [sA, sG, sC].map((v) => Math.sqrt(v / n));
  check('20 秒の実験：相補フィルタの誤差 ' + fmtN(sC, 3) + ' < 加速度計だけ ' + fmtN(sA, 3) + '、< 積分だけ ' + fmtN(sG, 3), sC < 0.7 * sA && sC < 0.7 * sG);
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
