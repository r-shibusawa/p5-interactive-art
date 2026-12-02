// ============================================
// 09 1 秒に何回命令するか ─ 同じ 8 の字の軌道を、5 Hz・20 Hz・100 Hz の命令で追いかける
// 物理は 1 秒に 1000 回。命令は次の命令まで同じ値を保つ（ゼロ次ホールド）。1000 Hz 用に強く合わせたゲインのまま回数を減らすと、
// 20 Hz ではがたつき、5 Hz では暴れる。I：方策は少ない回数で「目標の位置」を出し、その間を直線で補間して速い下位の制御（1000 Hz）が追う
// ↑↓ 軌道の速さ / I 補間 ON/OFF / ← → ゲインの倍率 / R やり直し
// ============================================

const PDT = 0.001;                        // 物理の 1 歩（1 ms）
const RATES = [5, 20, 100];               // ★ 命令の回数（Hz）
const KP = 400, KD = 40, FMAX = 3000;     // ★ 1000 Hz 用に合わせた PD ゲインと、力の上限
const DAMP = 0.5;                         // 空気や床の抵抗
let speed = 1.2, interp = false, gainMul = 1, bots = [], simT = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  restart();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function refAt(t, sp) { return [120 * Math.sin(sp * t), 80 * Math.sin(2 * sp * t)]; }   // ★ 追いかける 8 の字（px）
function botNew(f) { let p = refAt(0, speed); return { f, every: Math.round(1000 / f), k: 0, p, v: [0, 0], u: [0, 0], a: [0, 0], tPrev: p.slice(), tNext: p.slice(), last: 0, ticks: 0, err2: [], jerk: [], trail: [] }; }
function restart() { simT = 0; bots = RATES.map(botNew); }
// ★ 1 ms 進める。命令の時刻（every ms ごと）だけ方策が動く
function botStep(b, sp, useInterp, gm) {
  let t = b.k * PDT;
  if (b.k % b.every === 0) {
    b.ticks++;
    if (!useInterp) { let r = refAt(t, sp); b.u = [gm * KP * (r[0] - b.p[0]) - gm * KD * b.v[0], gm * KP * (r[1] - b.p[1]) - gm * KD * b.v[1]]; }   // 力を出して保つ
    else { b.tPrev = b.tNext; b.tNext = refAt(t + b.every * PDT, sp); b.last = b.k; }                                                             // 次の目標の位置を出す
  }
  if (useInterp) {   // 下位の制御（1000 Hz）：前の目標と次の目標を直線で補間した点を追う
    let s = (b.k - b.last) / b.every, tg = lerpPt(b.tPrev, b.tNext, s);
    b.u = [KP * (tg[0] - b.p[0]) - KD * b.v[0], KP * (tg[1] - b.p[1]) - KD * b.v[1]];
  }
  let u = b.u.map((x) => clampv(x, -FMAX, FMAX)), a = [u[0] - DAMP * b.v[0], u[1] - DAMP * b.v[1]];
  b.jerk.push(Math.hypot(a[0] - b.a[0], a[1] - b.a[1])); b.a = a;
  b.v = [b.v[0] + a[0] * PDT, b.v[1] + a[1] * PDT]; b.p = [b.p[0] + b.v[0] * PDT, b.p[1] + b.v[1] * PDT]; b.k++;
  let r = refAt(b.k * PDT, sp); b.err2.push((b.p[0] - r[0]) ** 2 + (b.p[1] - r[1]) ** 2);
  if (b.err2.length > 3000) { b.err2.shift(); b.jerk.shift(); }
  if (b.p.some((v) => !isFinite(v) || Math.abs(v) > 1e4)) { b.p = r.slice(); b.v = [0, 0]; }   // 発散したら戻す
}
function lerpPt(p, q, s) { return [p[0] + s * (q[0] - p[0]), p[1] + s * (q[1] - p[1])]; }
function rmsOf(b) { return b.err2.length ? Math.sqrt(sumOf(b.err2) / b.err2.length) : 0; }
function jerkOf(b) { return b.jerk.length ? sumOf(b.jerk) / b.jerk.length : 0; }

function draw() {
  background(...BG);
  for (let k = 0; k < 16; k++) for (let b of bots) botStep(b, speed, interp, gainMul);
  for (let b of bots) { b.trail.push(b.p.slice()); if (b.trail.length > 240) b.trail.shift(); }
  hudTitle('制御の周波数：1 秒に何回命令すれば足りる？', '↑↓ 軌道の速さ ' + fmtN(speed, 1) + '　I 補間 ' + (interp ? 'ON（目標の位置を出して直線で補間）' : 'OFF（力をそのまま保つ）') + '　← → ゲイン ×' + fmtN(gainMul, 2) + '　R やり直し');
  let cols = [CRIM, GOLD, TEAL], cw = (width - 80) / 3, sc = Math.min(1.3, (cw - 40) / 300, (height * 0.5) / 220);
  bots.forEach((b, i) => {
    let cx = 40 + i * cw + cw / 2, cy = 100 + (height * 0.5) / 2 + 20;
    panelBox(40 + i * cw + 6, 100, cw - 12, height * 0.5 + 40);
    drawingContext.save(); drawingContext.beginPath(); drawingContext.rect(40 + i * cw + 6, 100, cw - 12, height * 0.5 + 40); drawingContext.clip();   // 枠の外は描かない
    note(b.f + ' Hz　（' + b.every + ' ms ごとに命令）', 40 + i * cw + 20, 126, cols[i], 17);
    let pts = []; for (let k = 0; k <= 120; k++) { let r = refAt((k / 120) * (2 * Math.PI) / speed, speed); pts.push([cx + r[0] * sc, cy + r[1] * sc]); }
    stroke(...LINEC); strokeWeight(6); polyline(pts);
    stroke(...cols[i]); strokeWeight(2); polyline(b.trail.map((p) => [cx + clampv(p[0], -200, 200) * sc, cy + clampv(p[1], -150, 150) * sc]));
    let r = refAt(b.k * PDT, speed); noStroke(); fill(...INK); circle(cx + r[0] * sc, cy + r[1] * sc, 8);
    fill(...cols[i]); circle(cx + clampv(b.p[0], -200, 200) * sc, cy + clampv(b.p[1], -150, 150) * sc, 14);
    drawingContext.restore();
  });
  // ---- くらべる棒グラフ
  let by = 100 + height * 0.5 + 80, bw = (width - 120) / 2;
  [['追いかける誤差（RMS、px）：小さいほど良い', rmsOf, 60], ['がたつき（加速度の変化の平均）：小さいほどなめらか', jerkOf, 40]].forEach(([title, fn, top], j) => {
    let x = 40 + j * (bw + 40); note(title, x, by, INK, 14);
    bots.forEach((b, i) => { let v = fn(b), y = by + 16 + i * 30; noStroke(); fill(...PANEL); rect(x + 70, y, bw - 140, 20, 4); fill(...cols[i]); rect(x + 70, y, (bw - 140) * clampv(v / top, 0, 1), 20, 4); note(b.f + ' Hz', x, y + 15, INK, 14); note(fmtN(v, 1), x + bw - 60, y + 15, INK, 14); });
  });
  note('黒い点 = 目標、灰色 = 軌道。1 秒の命令の回数：5・20・100 回（計算はその分だけ重くなる）。I で補間すると、少ない回数でもなめらか', 40, by + 120, DIMC, 13);
  drawSelfTest();
}

function keyPressed() {
  if (key === UP_ARROW) { speed = Math.min(3, speed + 0.3); restart(); }
  if (key === DOWN_ARROW) { speed = Math.max(0.3, speed - 0.3); restart(); }
  if (key === 'i' || key === 'I') { interp = !interp; restart(); }
  if (key === RIGHT_ARROW) { gainMul = Math.min(2, gainMul * 1.25); restart(); }
  if (key === LEFT_ARROW) { gainMul = Math.max(0.05, gainMul / 1.25); restart(); }
  if (key === 'r' || key === 'R') restart();
  return false;
}

// やってみよう
// 1. 5 Hz と 20 Hz のロボットの動きをよく見よう。20 Hz は誤差は小さいのに、何がちがう？
// 2. ← でゲインを小さくすると 5 Hz でも暴れなくなる。そのかわり何が悪くなる？
// 3. I で補間を ON にすると、5 Hz でもなめらかになる。理由を「誰が 1000 Hz で動いているか」で説明しよう
// 4. RATES を [2, 10, 50] にしたり、↑ で軌道を速くしたりすると？（ロボットの方策は 10〜50 Hz くらいのことが多い）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let okT = RATES.every((f) => { let b = botNew(f); for (let k = 0; k < 1000; k++) botStep(b, 1.2, false, 1); return b.ticks === f; });
  check('1 秒（物理 1000 歩）で命令はちょうど 5・20・100 回', okT);
  let a = botNew(1000), c = botNew(1000); c.every = 1;
  for (let k = 0; k < 500; k++) { botStep(a, 1.2, false, 1); botStep(c, 1.2, false, 1); }
  check('1000 Hz の命令 = 毎歩の命令（同じ道）', a.p[0] === c.p[0] && a.p[1] === c.p[1]);
  let p = [1, 2], q = [5, -4];
  check('直線の補間：はじめ = 前の目標、終わり = 次の目標、まん中 = 平均', lerpPt(p, q, 0)[0] === 1 && lerpPt(p, q, 1)[1] === -4 && near(lerpPt(p, q, 0.5)[0], 3, 1e-15) && near(lerpPt(p, q, 0.5)[1], -1, 1e-15));
  let fr = botNew(5); fr.v = [10, 0]; fr.u = [0, 0]; fr.every = 1e9; fr.k = 1;
  for (let k = 0; k < 100; k++) botStep(fr, 1.2, false, 1);
  check('命令が 0 なら、速さは毎歩 (1 − cΔt) 倍に減る（100 歩で 10 × (1 − 0.0005)^100）', near(fr.v[0], 10 * Math.pow(1 - DAMP * PDT, 100), 1e-12));
  let rs = RATES.map((f) => { let b = botNew(f); for (let k = 0; k < 4000; k++) botStep(b, 1.2, false, 1); return [rmsOf(b), jerkOf(b)]; });
  check('同じゲインで：5 Hz の誤差 ' + fmtN(rs[0][0], 1) + ' は 100 Hz の ' + fmtN(rs[2][0], 1) + ' の 3 倍より大きい', rs[0][0] > 3 * rs[2][0]);
  check('20 Hz は 100 Hz よりがたつく（加速度の変化 ' + fmtN(rs[1][1], 1) + ' > 10 × ' + fmtN(rs[2][1], 1) + '）', rs[1][1] > 10 * rs[2][1]);
  let bi = botNew(5); for (let k = 0; k < 4000; k++) botStep(bi, 1.2, true, 1);
  check('5 Hz でも補間すると、誤差 ' + fmtN(rmsOf(bi), 1) + ' とがたつき ' + fmtN(jerkOf(bi), 1) + ' が補間なしより小さい', rmsOf(bi) < rs[0][0] / 3 && jerkOf(bi) < rs[0][1] / 3);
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
