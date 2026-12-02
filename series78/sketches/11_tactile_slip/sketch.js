// ============================================
// 11 触覚で滑りを知る ─ 指先の 8 × 8 の触覚センサ（1 マス 4 mm）。丸い物を押しつけると、圧力は接触円の中で p(r) = (3N / 2πa²)·√(1 − r²/a²)（ヘルツの接触）
// 横向きの力 T（物の重さ）をかけると、接触円の「縁」から先にすべり始める：くっついている円の半径 c = a·(1 − T/μN)^(1/3)（カッタネオとミンドリンの式）
// 縁のすべりは、全体がすべり落ちる前の「前兆」。前兆が広がったら握る力 N を上げ、小さければ少しゆるめる（やさしく持つ）
// マウス 接触の位置 / ↑↓ 物の重さ / ← → 摩擦係数 μ / スペース ゆらす ⇔ 止める / C 握る力の制御 ⇔ 一定 / R はじめから
// ============================================

const TAX = 8, PITCH = 4, SUBS = 6;       // ★ 触覚センサのマス目の数、1 マスの幅（mm）、1 マスの中で圧力を足す点の数（1 辺）
const A0 = 5, N0 = 5;                     // ★ 押す力 N0 = 5 N のときの接触円の半径 5 mm（半径は N の 1/3 乗に比例）
const SLIP_HI = 0.35, SLIP_LO = 0.15;     // ★ すべった面積の割合がこれをこえたら握る力を上げる / これより小さければゆるめる
let load11 = 3, mu11 = 0.6, gripN = 6, ctrlOn = true, shake = false, cxy = [0, 0], t11 = 0, hist11 = [], dropped = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  restart();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart() { load11 = 3; mu11 = 0.6; gripN = 6; ctrlOn = true; shake = false; cxy = [0, 0]; t11 = 0; hist11 = []; dropped = 0; }
function radiusOf(N) { return A0 * Math.cbrt(Math.max(N, 1e-6) / N0); }
function pressureAt(N, a, r) { return r >= a ? 0 : ((3 * N) / (2 * Math.PI * a * a)) * Math.sqrt(1 - (r * r) / (a * a)); }   // N/mm²
function taxels(N, c) {                   // ★ 各マスの力（N）= マスの中の圧力を SUBS × SUBS 点で足して面積を掛ける
  let a = radiusOf(N), out = [], h = PITCH / SUBS;
  for (let j = 0; j < TAX; j++) for (let i = 0; i < TAX; i++) {
    let x0 = (i - TAX / 2) * PITCH, y0 = (j - TAX / 2) * PITCH, s = 0;
    for (let u = 0; u < SUBS; u++) for (let v = 0; v < SUBS; v++) s += pressureAt(N, a, Math.hypot(x0 + (u + 0.5) * h - c[0], y0 + (v + 0.5) * h - c[1]));
    out.push(s * h * h);
  }
  return out;
}
function stickRadius(N, T, mu) { let q = T / (mu * N); return q >= 1 ? 0 : radiusOf(N) * Math.cbrt(1 - q); }   // くっついている円の半径
function slipFrac(N, T, mu) { let a = radiusOf(N), c = stickRadius(N, T, mu); return 1 - (c * c) / (a * a); }       // すべっている面積の割合
function gripStep(N, T, mu, dt, on) {     // ★ 握る力の制御：前兆（すべった面積）が大きければ上げ、小さければ下げる
  if (!on) return N;
  let s = slipFrac(N, T, mu);
  if (s > SLIP_HI) N += 40 * (s - SLIP_HI) * dt * 10; else if (s < SLIP_LO) N -= 2 * dt;
  return clampv(N, 1, 40);
}

function draw() {
  gymFloor();
  hudTitle('触覚で滑りを知る：8 × 8 の触覚センサの圧力と、縁から始まるすべり', 'マウス 接触の位置　↑↓ 物の重さ　← → 摩擦係数 μ　スペース ゆらす ⇔ 止める　C 握る力の制御 ⇔ 一定　R はじめから');
  let px = 60, py = 140, cell = 46;
  if (mouseX > px && mouseX < px + TAX * cell && mouseY > py && mouseY < py + TAX * cell) cxy = [clampv((mouseX - px) / cell * PITCH - (TAX * PITCH) / 2, -10, 10), clampv((mouseY - py) / cell * PITCH - (TAX * PITCH) / 2, -10, 10)];
  t11 += 1 / 60;
  let T = load11 * (1 + (shake ? 0.6 * Math.sin(t11 * 9) : 0));            // 横向きの力（重さ + ゆれ）
  if (dropped > 0) { dropped--; if (!dropped) { gripN = 6; } }
  else { gripN = gripStep(gripN, T, mu11, 1 / 60, ctrlOn); if (T >= mu11 * gripN) dropped = 90; }
  let tx = taxels(gripN, cxy), a = radiusOf(gripN), c = stickRadius(gripN, T, mu11), sf = slipFrac(gripN, T, mu11), mx = Math.max(...tx);
  hist11.push([gripN, T, mu11 * gripN, sf]); if (hist11.length > 360) hist11.shift();
  // ---- 圧力のマス目（左）
  note('圧力（1 マスの力、N）', px, py - 12, INK, 15);
  for (let k = 0; k < TAX * TAX; k++) {
    let i = k % TAX, j = Math.floor(k / TAX), v = tx[k] / (mx || 1);
    stroke(...LINEC); fill(250 - 220 * v, 240 - 156 * v, 220 - 50 * v); rect(px + i * cell, py + j * cell, cell, cell);
    if (tx[k] > 0.005) { noStroke(); fill(...(v > 0.5 ? BG : INK)); textSize(10); textAlign(CENTER, CENTER); text(tx[k].toFixed(2), px + (i + 0.5) * cell, py + (j + 0.5) * cell); }
  }
  let cX = px + (cxy[0] / PITCH + TAX / 2) * cell, cY = py + (cxy[1] / PITCH + TAX / 2) * cell;
  noFill(); stroke(...INK); strokeWeight(1); circle(cX, cY, (2 * a * cell) / PITCH);
  // ---- すべりのマス目（右）：くっつき（青）とすべり（赤）
  let qx = 480;
  note('すべり（青 = くっついている、赤 = すべっている）', qx, py - 12, INK, 15);
  for (let k = 0; k < TAX * TAX; k++) {
    let i = k % TAX, j = Math.floor(k / TAX), r = Math.hypot((i - TAX / 2 + 0.5) * PITCH - cxy[0], (j - TAX / 2 + 0.5) * PITCH - cxy[1]);
    stroke(...LINEC); fill(...(r >= a ? PANEL : dropped ? LRED : r > c ? [236, 120, 100] : [120, 160, 220])); rect(qx + i * cell, py + j * cell, cell, cell);
  }
  let dX = qx + (cxy[0] / PITCH + TAX / 2) * cell;
  noFill(); stroke(...INK); circle(dX, cY, (2 * a * cell) / PITCH); stroke(...CBLUE); strokeWeight(2); circle(dX, cY, (2 * c * cell) / PITCH);
  stroke(...LRED); strokeWeight(3); arrowLine(dX, cY, dX, cY + 30 + T * 6, 10);
  // ---- 数字
  panelBox(880, 120, 370, 250);
  note('握る力 N = ' + fmtN(gripN, 2) + ' N（' + (ctrlOn ? '制御あり' : '一定') + '）', 896, 150, CBLUE, 16);
  note('横向きの力 T = ' + fmtN(T, 2) + ' N（重さ ' + fmtN(load11, 1) + (shake ? ' N・ゆれあり）' : ' N）'), 896, 176, LRED, 15);
  note('摩擦係数 μ = ' + fmtN(mu11, 2) + '　すべり出す限界 μN = ' + fmtN(mu11 * gripN, 2) + ' N', 896, 202, INK, 14);
  note('接触円の半径 a = ' + fmtN(a, 2) + ' mm、くっつき c = ' + fmtN(c, 2) + ' mm', 896, 228, INK, 14);
  note('すべった面積の割合（前兆）= ' + fmtN(sf * 100, 1) + ' %', 896, 254, sf > SLIP_HI ? LRED : CGREEN, 15);
  note('マスの力の合計 = ' + fmtN(sumOf(tx), 3) + ' N（= N）', 896, 280, DIMC, 14);
  if (dropped) note('全体がすべった → 落とした！', 896, 320, LRED, 18);
  else note(ctrlOn ? '前兆 > ' + SLIP_HI * 100 + '% → 握る力を上げる' : 'C で制御をオンにしよう', 896, 320, DIMC, 14);
  // ---- グラフ
  let g = { x: 70, y: 560, w: 760, h: 170, x0: 0, x1: 360, y0: 0, y1: Math.max(10, ...hist11.map((h) => h[2])) * 1.05 };
  plotAxes(g, '時間（最近 6 秒）', '力（N）：青 = 握る力 N、赤 = 横向きの力 T、灰 = すべり出す限界 μN', [], [0, +(g.y1 / 2).toFixed(0), +g.y1.toFixed(0)]);
  drawCurve(g, hist11.map((h) => h[2]), DIMC, 2); drawCurve(g, hist11.map((h) => h[0]), CBLUE, 2); drawCurve(g, hist11.map((h) => h[1]), LRED, 2);
  let g2 = { x: 900, y: 560, w: 330, h: 170, x0: 0, x1: 360, y0: 0, y1: 1 };
  plotAxes(g2, '時間', 'すべった面積の割合（前兆）', [], [0, 0.5, 1]);
  stroke(...CORNG); strokeWeight(1); line(g2.x, gY(g2, SLIP_HI), g2.x + g2.w, gY(g2, SLIP_HI)); drawCurve(g2, hist11.map((h) => h[3]), LRED, 2);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) load11 = Math.min(12, load11 + 0.5);
  if (key === DOWN_ARROW) load11 = Math.max(0, load11 - 0.5);
  if (key === RIGHT_ARROW) mu11 = Math.min(1.2, Math.round((mu11 + 0.05) * 100) / 100);
  if (key === LEFT_ARROW) mu11 = Math.max(0.2, Math.round((mu11 - 0.05) * 100) / 100);
  if (key === ' ') shake = !shake;
  if (key === 'c' || key === 'C') ctrlOn = !ctrlOn;
  if (key === 'r' || key === 'R') restart();
  return false;
}

// やってみよう
// 1. C で制御を切り、↑ で重さを増やす。赤い輪（すべり）は縁から内へ広がり、全部赤になると落ちる
// 2. 制御を入れて同じことを。握る力は重さに合わせてどれくらい上がる？ ゆらす（スペース）と？
// 3. ★ SLIP_HI を小さくすると、すぐ強く握る（落としにくいが、物をつぶしやすい）。ちょうどよい値は？
// 4. マウスで接触の位置をセンサの端に寄せると、マスの力の合計はどうなる？（センサの外の力は測れない）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let tx = taxels(6, [1.3, -0.7]);
  check('マスの力の合計 = 押す力 N（6 N、圧力をマスごとに足した値、誤差 < 2%）', Math.abs(sumOf(tx) - 6) < 0.12);
  let cx = 0, cy = 0, s = sumOf(tx); for (let k = 0; k < TAX * TAX; k++) { cx += tx[k] * ((k % TAX) - TAX / 2 + 0.5) * PITCH; cy += tx[k] * (Math.floor(k / TAX) - TAX / 2 + 0.5) * PITCH; }
  check('マスの力の重心 = 接触の中心（誤差 < 0.2 mm）', Math.abs(cx / s - 1.3) < 0.2 && Math.abs(cy / s + 0.7) < 0.2);
  check('T = 0 ならすべりなし（c = a）、T = μN なら全部すべる（c = 0）', near(stickRadius(6, 0, 0.5), radiusOf(6), 1e-12) && stickRadius(6, 3, 0.5) === 0);
  let mono = true, prev = -1; for (let T = 0; T <= 3; T += 0.1) { let f = slipFrac(6, T, 0.5); if (f < prev - 1e-12) mono = false; prev = f; }
  check('横向きの力を増やすと、すべった面積は増える一方（0〜μN）', mono);
  let N = 6, okAll = true; for (let k = 0; k < 240; k++) { let T = (8 * k) / 240; N = gripStep(N, T, 0.6, 1 / 60, true); if (T >= 0.6 * N) okAll = false; }
  check('握る力の制御あり：重さを 4 秒で 0 → 8 N に増やしても、全体はすべらない', okAll);
  reportSelfTest();
}

// ==================================================
// ここから下は「歩く・つかむの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（体育館：明るい木の床、こげ茶の文字、コートの青い線と赤い線）
const BG = [238, 218, 182];              // 背景（体育館の床）
const INK = [62, 40, 24];                // 文字（こげ茶）
const CBLUE = [28, 84, 170], LRED = [198, 42, 38], CGREEN = [36, 128, 68], CORNG = [214, 116, 16], CPURP = [118, 64, 160];
const DIMC = [118, 92, 66], PANEL = [250, 240, 220], LINEC = [196, 166, 124], PLANK = [228, 204, 162];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function wrapPi(a) { a = a % (2 * Math.PI); if (a > Math.PI) a -= 2 * Math.PI; if (a < -Math.PI) a += 2 * Math.PI; return a; }   // −π〜π に
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
let floorBuf = null;
function gymFloor() {                   // 体育館の床板（一度だけ描いて使い回す）
  if (!floorBuf || floorBuf.width !== width || floorBuf.height !== height) {
    floorBuf = createGraphics(width, height); floorBuf.background(...BG); floorBuf.noStroke();
    for (let r = 0; r * 36 < height; r++) {
      let off = (r * 157) % 420;
      for (let x = -off; x < width; x += 420) {
        let k = Math.sin(r * 12.9 + x * 0.037) * 0.5 + 0.5;    // 板ごとに少しだけ色をかえる（乱数は使わない）
        floorBuf.fill(BG[0] - 4 * k, BG[1] - 4 * k, BG[2] - 5 * k); floorBuf.rect(x, r * 36, 420, 36);
        floorBuf.fill(...PLANK); floorBuf.rect(x, r * 36, 2, 36);
      }
      floorBuf.fill(...PLANK); floorBuf.rect(0, r * 36, width, 1);
    }
  }
  image(floorBuf, 0, 0);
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
function rndRange(a, b) { return a + (b - a) * rnd(); }
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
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
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { noStroke(); fill(...c); rect(x, y - 5, 16, 10, 2); fill(...INK); text(s, x + 22, y); y += 20; }
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 7;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? CGREEN : LRED)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
