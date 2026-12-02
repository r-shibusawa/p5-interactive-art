// ============================================
// 06 モータの限界 ─ 直流モータ + ギアで、腕の先のおもりを持ち上げる
// 電流 i = (V − k_e ω) / R、トルク τ = k_t i → 「トルク–速度の直線」：止まっているとき最大のトルク、トルク 0 のとき最大の速さ
// 電圧には上限（電池）、電流には上限（ドライバ）がある。命令をいくら大きくしても、出せないトルクは出ない。ギア比 N で速さと力が入れかわる
// ← → ギア比 / ↑↓ おもりの重さ / A 目標を自動で動かす / マウスの左右 目標の角度 / R やり直し
// ============================================

const KT = 0.02, KE = 0.02, RES = 1.0;    // ★ トルク定数（N·m/A）、逆起電力定数（V·s/rad）、巻線の抵抗（Ω）
const VMAX = 12, IMAX = 5;                // ★ 電池の電圧の上限（V）と、ドライバの電流の上限（A）
const JM = 1e-5, ARM_R = 0.2, ARM_M = 0.2, GRAV = 9.81;   // モータの慣性、腕の長さ（m）と腕の質量（kg）
const GEARS = [1, 3, 10, 30, 100];
const DT = 0.0005;                        // 物理の 1 歩（秒）。コイルのインダクタンスは小さいので省いた
let gearIx = 3, loadKg = 1.0, autoT = true, arm, target = 0, applied = { v: 0, vCmd: 0, i: 0, tau: 0 }, hist = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  restart();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart() { arm = { phi: -1.2, w: 0 }; hist = []; }
// ★ モータの式：電圧 V と回転の速さ ω（モータの軸）から電流とトルク。電流は ±IMAX で頭打ち
function motorOut(v, om) { let i = clampv((v - KE * om) / RES, -IMAX, IMAX); return { i, tau: KT * i }; }
function stallTorque(v) { return Math.min((KT * v) / RES, KT * IMAX); }   // 止まっている（ω = 0）ときのトルク
function noLoadSpeed(v) { return v / KE; }                                 // トルク 0 のときの速さ
function loadTorque(phi, kg) { return (kg * ARM_R + ARM_M * ARM_R * 0.5) * GRAV * Math.cos(phi); }   // 腕とおもりの重さによる（出力軸の）トルク
function armInertia(kg) { return kg * ARM_R * ARM_R + (ARM_M * ARM_R * ARM_R) / 3; }
// ★ 1 歩：命令の電圧（PD）→ 電池で頭打ち → モータ → ギア（トルク × N、速さ ÷ N）→ 腕
function armStep(a, tgt, n, kg) {
  let vCmd = 60 * (tgt - a.phi) - 4 * a.w * n * 0.05, v = clampv(vCmd, -VMAX, VMAX), om = a.w * n, m = motorOut(v, om);
  let J = armInertia(kg) + JM * n * n, acc = (n * m.tau - loadTorque(a.phi, kg) - 0.002 * a.w) / J;
  a.w += acc * DT; a.phi += a.w * DT;
  if (a.phi < -1.57) { a.phi = -1.57; a.w = Math.max(0, a.w); } if (a.phi > 1.57) { a.phi = 1.57; a.w = Math.min(0, a.w); }   // 腕のストッパ
  return { v, vCmd, i: m.i, tau: m.tau };
}

function draw() {
  background(...BG);
  let n = GEARS[gearIx];
  target = autoT ? 0.9 * Math.sin(frameCount * 0.012) : clampv(map(mouseX, 0, width, -1.4, 1.4), -1.4, 1.4);
  for (let k = 0; k < 33; k++) applied = armStep(arm, target, n, loadKg);
  hist.push([target, arm.phi]); if (hist.length > 360) hist.shift();
  hudTitle('モータの限界：命令しても、出せないトルクは出ない', '← → ギア比 N = ' + n + '　↑↓ おもり ' + fmtN(loadKg, 1) + ' kg　A 目標を自動で動かす ' + (autoT ? 'ON' : 'OFF（マウスの左右で目標）') + '　R やり直し');
  // ---- 腕とおもり
  let cx = width * 0.2, cy = height * 0.45, L = Math.min(200, height * 0.28);
  stroke(...LINEC); strokeWeight(2); noFill(); arc(cx, cy, 2 * L, 2 * L, -Math.PI / 2, Math.PI / 2);
  stroke(...TEAL, 150); strokeWeight(3); drawingContext.setLineDash([6, 6]); line(cx, cy, cx + Math.cos(target) * L, cy - Math.sin(target) * L); drawingContext.setLineDash([]);
  stroke(...INK); strokeWeight(10); line(cx, cy, cx + Math.cos(arm.phi) * L, cy - Math.sin(arm.phi) * L);
  noStroke(); fill(...ORANGE); let wsz = 16 + 10 * Math.sqrt(loadKg); rect(cx + Math.cos(arm.phi) * L - wsz / 2, cy - Math.sin(arm.phi) * L, wsz, wsz, 3);
  fill(...STEEL); circle(cx, cy, 44); fill(255); textAlign(CENTER, CENTER); textSize(13); text('×' + n, cx, cy);
  let sat = Math.abs(applied.vCmd) > VMAX, isat = Math.abs(applied.i) >= IMAX - 1e-9;
  let rows = [['命令した電圧', fmtN(applied.vCmd, 1) + ' V', INK], ['実際の電圧（±' + VMAX + ' V で頭打ち）', fmtN(applied.v, 1) + ' V' + (sat ? '　← 電圧の限界' : ''), sat ? CRIM : INK],
    ['電流（±' + IMAX + ' A で頭打ち）', fmtN(applied.i, 2) + ' A' + (isat ? '　← 電流の限界' : ''), isat ? CRIM : INK], ['出力軸のトルク N·τ', fmtN(n * applied.tau, 2) + ' N·m', INK],
    ['おもりを水平に支えるのに必要なトルク', fmtN(loadTorque(0, loadKg), 2) + ' N·m', loadTorque(0, loadKg) > n * stallTorque(VMAX) ? CRIM : INK]];
  rows.forEach(([a, b, c], i) => { note(a, 40, cy + L * 0.45 + 40 + i * 24, DIMC, 13); note(b, 300, cy + L * 0.45 + 40 + i * 24, c, 14); });
  note('点線 = 目標の角度、黒 = 実際の腕', 40, cy + L * 0.45 + 166, DIMC, 12);
  // ---- トルク–速度の図（出力軸）
  let px = width * 0.45, pw = width - px - 50, sMax = noLoadSpeed(VMAX) / n, tMax = (KT * VMAX * n) / RES;
  let g = { x: px, y: 110, w: pw, h: height * 0.38, x0: -sMax * 0.2, x1: sMax * 1.1, y0: -tMax * 0.15, y1: tMax * 1.1 };
  plotAxes(g, '出力軸の回転の速さ ω/N（rad/s）', '出力軸のトルク N·τ（N·m）', [0, sMax / 2, sMax].map((v) => +v.toFixed(2)), [0, tMax / 2, tMax].map((v) => +v.toFixed(2)));
  noStroke(); fill(...PANEL); beginShape(); vertex(gX(g, 0), gY(g, 0)); for (let k = 0; k <= 40; k++) { let w = (sMax * k) / 40; vertex(gX(g, w), gY(g, Math.min(tMax * (1 - w / sMax), n * KT * IMAX))); } endShape(CLOSE);
  stroke(...STEEL); strokeWeight(2); line(gX(g, 0), gY(g, tMax), gX(g, sMax), gY(g, 0));
  stroke(...CRIM); strokeWeight(2); drawingContext.setLineDash([5, 5]); line(gX(g, 0), gY(g, n * KT * IMAX), gX(g, sMax), gY(g, n * KT * IMAX)); drawingContext.setLineDash([]);
  stroke(...ORANGE); strokeWeight(1.5); let lt = loadTorque(0, loadKg); line(gX(g, g.x0), gY(g, lt), gX(g, g.x1), gY(g, lt));
  noStroke(); fill(...INK); circle(gX(g, arm.w), gY(g, n * applied.tau), 14);
  legend(px + pw - 290, g.y + 16, [[STEEL, '12 V で出せる限界（トルク–速度の直線）'], [CRIM, '電流の限界 ' + IMAX + ' A'], [ORANGE, 'おもりを水平に支えるトルク'], [INK, 'いまの動作点']]);
  note('止まっているときのトルク ' + fmtN(n * stallTorque(VMAX), 2) + ' N·m（電流の限界つき）　空回りの速さ ' + fmtN(sMax, 1) + ' rad/s', px, g.y + g.h + 52, INK, 13);
  note('灰色 = 出せる範囲。仕事率 τω がいちばん大きいのは、空回りの半分の速さのところ', px, g.y + g.h + 72, DIMC, 13);
  // ---- 目標と実際
  let g2 = { x: px, y: g.y + g.h + 110, w: pw, h: height - g.y - g.h - 180, x0: 0, x1: 360, y0: -1.6, y1: 1.6 };
  plotAxes(g2, '時間（最近 6 秒）', '腕の角度（rad）：点線 = 目標、黒 = 実際', [], [-1.5, 0, 1.5]);
  drawCurve(g2, hist.map((h) => h[0]), TEAL, 1.5); drawCurve(g2, hist.map((h) => h[1]), INK, 2.5);
  drawSelfTest();
}

function keyPressed() {
  if (key === RIGHT_ARROW) gearIx = Math.min(GEARS.length - 1, gearIx + 1);
  if (key === LEFT_ARROW) gearIx = Math.max(0, gearIx - 1);
  if (key === UP_ARROW) loadKg = Math.min(5, Math.round((loadKg + 0.5) * 10) / 10);
  if (key === DOWN_ARROW) loadKg = Math.max(0, Math.round((loadKg - 0.5) * 10) / 10);
  if (key === 'a' || key === 'A') autoT = !autoT;
  if (key === 'r' || key === 'R') restart();
  return false;
}

// やってみよう
// 1. ギア比 30 でおもりを 2 kg にすると、腕は水平まで上がる？ 必要なトルクと、出せるトルクをくらべよう
// 2. ギア比を 100 にすると持ち上がる。そのかわり何が遅くなった？ 1 では？
// 3. IMAX を 20 にすると止まっているときのトルクはどう変わる？（モータは熱くなる → 実物では電流を制限する）
// 4. 命令の電圧の係数（60）を 600 にしても、速さは変わらない。なぜ？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  check('止まっているときのトルク = k_t V / R（電流の限界にかからない 3 V で ' + fmtN(KT * 3 / RES, 3) + ' N·m）', near(motorOut(3, 0).tau, (KT * 3) / RES, 1e-15) && near(stallTorque(3), (KT * 3) / RES, 1e-15));
  check('12 V では電流が ' + IMAX + ' A で頭打ち → 止まっているときのトルクは k_t·IMAX = ' + fmtN(KT * IMAX, 2) + ' N·m', near(motorOut(12, 0).tau, KT * IMAX, 1e-15) && near(stallTorque(12), KT * IMAX, 1e-15));
  let om = 0; for (let k = 0; k < 40000; k++) om += (motorOut(6, om).tau / JM) * DT;
  check('負荷なしで 6 V をかけると、速さは V / k_e = ' + noLoadSpeed(6) + ' rad/s に落ち着く（相対誤差 < 1e-6）', Math.abs(om - noLoadSpeed(6)) / noLoadSpeed(6) < 1e-6);
  let best = 0, bestW = 0; for (let k = 0; k <= 1000; k++) { let w = (noLoadSpeed(3) * k) / 1000, p = motorOut(3, w).tau * w; if (p > best) { best = p; bestW = w; } }
  check('仕事率 τω がいちばん大きいのは、空回りの速さのちょうど半分', near(bestW, noLoadSpeed(3) / 2, 1e-9));
  let m = motorOut(4, 50), n = 30;
  check('ギア比 N：出力のトルクは N 倍、速さは 1/N（仕事率は同じ）', near(n * m.tau * (50 / n), m.tau * 50, 1e-12));
  let a1 = { phi: 0, w: 0 }, a2 = { phi: 0, w: 0 }, r1 = armStep(a1, 0.5, 30, 1), r2 = armStep(a2, 0.5 + 100, 30, 1);
  check('命令の電圧をどんなに大きくしても、実際の電圧は ' + VMAX + ' V で頭打ち', r2.v === VMAX && r2.vCmd > VMAX && r1.v <= VMAX);
  let b30 = { phi: 0, w: 0 }, b100 = { phi: 0, w: 0 }; for (let k = 0; k < 12000; k++) { armStep(b30, 0, 30, 2.5); armStep(b100, 0, 100, 2.5); }
  check('2.5 kg のおもり：ギア比 30 では水平を保てず下がり、100 なら保てる', 30 * KT * IMAX < loadTorque(0, 2.5) && b30.phi < -0.5 && Math.abs(b100.phi) < 0.1);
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
