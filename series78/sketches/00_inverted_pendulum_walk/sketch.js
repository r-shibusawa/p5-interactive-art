// ============================================
// 00 歩くことは倒れること ─ 重心を「線形倒立振子モデル（LIPM）」で表す：高さ z を一定に保つと、足 p のまわりで x'' = (g/z)(x − p)
// 重心は足から離れるほど速く倒れていく（式で解ける：x(t) = p + (x0 − p) cosh(t/Tc) + Tc v0 sinh(t/Tc)、Tc = √(z/g)）
// 倒れきる前に、次の足を前に出して受け止める。足を出す「タイミング」で、速くなる・遅くなる・止まって後ろに倒れるが決まる
// ← → 足を出すタイミング（重心が足より何 cm 前に来たら出すか）/ ↑↓ 歩幅 / クリック 前へ押す / R はじめから
// 道具なしで重力だけで歩く「受動歩行」はシリーズ 71 の 01、ふつうの振り子はシリーズ 24 の 06
// ============================================

let stride = 0.4, trigger = 0.2;          // ★ 歩幅（m）と、足を出すタイミング（重心が今の足より何 m 前に来たら出すか）
let TC = 0.29;                            // 時定数 Tc = √(z/g)（約 0.29 秒。selfTest の最初に道具の COM_Z から計算する）
let wk0, fallen = '', fallT = 0, speedHist = [], relHist = [], camX = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  restart();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function newWalk(v0) {                    // 歩く人の状態：今の足 p、足を着いた瞬間の重心 (x0, v0)、そこからの時間 t
  return { p: 0, x0: -stride / 2, v0: v0, t: 0, x: -stride / 2, v: v0, steps: 0, foots: [0] };
}
function restart() { wk0 = newWalk(stride / (2 * TC) + 0.35);   // 足の真上をこえられる速さ（> L/(2Tc)）で始める
  fallen = ''; fallT = 0; speedHist = [wk0.v]; relHist = []; camX = 0; }
// ★ 時間 dt だけ進める。重心が「今の足 + trigger」をこえた瞬間を二分法で探して、そこで足を出す（足は今の足 + 歩幅へ）
function advance(w, dt) {
  let left = dt, guard = 0;
  while (left > 1e-12 && guard++ < 10) {
    let s1 = lipmAt(w.x0 - w.p, w.v0, 0, w.t + left, TC);
    if (s1[0] < trigger) { w.t += left; w.x = w.p + s1[0]; w.v = s1[1]; return ''; }
    let lo = 0, hi = left;                // 足を出す瞬間（x − p = trigger）を二分法で
    for (let k = 0; k < 60; k++) { let m = (lo + hi) / 2; if (lipmAt(w.x0 - w.p, w.v0, 0, w.t + m, TC)[0] < trigger) lo = m; else hi = m; }
    let s = lipmAt(w.x0 - w.p, w.v0, 0, w.t + hi, TC);
    w.x = w.p + s[0]; w.v = s[1]; w.vStep = s[1]; w.p += stride; w.x0 = w.x; w.v0 = w.v; w.t = 0; w.steps++; w.foots.push(w.p); left -= hi;
    if (w.foots.length > 30) w.foots.shift();
    if (w.v > 4) return '速くなりすぎて、足が追いつかない（転ぶ）';
  }
  if (w.v < 0 && w.x < w.p) return '前に進めず、後ろへ倒れた（足を出すのが早すぎ）';
  return '';
}

function draw() {
  gymFloor();
  hudTitle('歩くことは倒れること：重心を倒立振子で表し、倒れる前に足を出して受け止める', '← → 足を出すタイミング　↑↓ 歩幅　クリック 前へ押す　R はじめから　（受動歩行はシリーズ 71 の 01、振り子はシリーズ 24 の 06）');
  if (!fallen) {
    let s0 = wk0.steps;
    fallen = advance(wk0, 1 / 60) || '';
    if (wk0.steps > s0) speedHist.push(wk0.vStep);
    if (speedHist.length > 40) speedHist.shift();
    relHist.push(wk0.x - wk0.p); if (relHist.length > 300) relHist.shift();
    if (fallen) fallT = frameCount;
  } else if (frameCount - fallT > 150) restart();
  camX += (wk0.x - camX) * 0.1;
  // ---- 横から見た図（1 m = 300 画素）
  let sc = 300, gy = 420, X = (x) => width * 0.4 + (x - camX) * sc, Y = (y) => gy - y * sc;
  stroke(...INK); strokeWeight(2); line(0, gy, width, gy);
  for (let f of wk0.foots) { noStroke(); fill(...LINEC); rect(X(f) - 14, gy - 2, 28, 6, 2); }
  let tilt = fallen ? Math.min(1, (frameCount - fallT) / 40) : 0, dir = wk0.v < 0 ? -1 : 1;
  let cx = X(wk0.x) + dir * tilt * 120, cy = Y(COM_Z) + tilt * 150;
  let nextP = wk0.p + stride, sw = clampv((wk0.x - wk0.p + stride - trigger) / stride, 0, 1);   // 振り出す足：前の足から次の足へ
  let swX = X(wk0.p - stride + sw * 2 * stride), swY = gy - 40 * Math.sin(Math.PI * sw);
  stroke(...CBLUE, 130); strokeWeight(5); line(cx, cy, swX, swY);
  stroke(...CBLUE); strokeWeight(7); line(X(wk0.p), gy, cx, cy);
  stroke(...LRED); strokeWeight(2); drawingContext.setLineDash([6, 6]); line(X(wk0.p + trigger), gy - 10, X(wk0.p + trigger), gy - 330); drawingContext.setLineDash([]);
  note('ここをこえたら足を出す', X(wk0.p + trigger) + 6, gy - 316, LRED, 13);
  noStroke(); fill(...INK); circle(cx, cy, 46); fill(...BG); textAlign(CENTER, CENTER); textSize(13); text('重心', cx, cy);
  stroke(...CORNG); strokeWeight(3); arrowLine(cx, cy - 34, cx + clampv(wk0.v, -3, 3) * 50, cy - 34, 9);
  noStroke(); fill(...INK); circle(X(wk0.p), gy, 12);
  if (fallen) { noStroke(); fill(...LRED); textSize(20); textAlign(CENTER, BASELINE); text(fallen, width / 2, 150); }
  // ---- 数字
  let E = orbitE(wk0.x, wk0.v, wk0.p, TC);
  panelBox(width - 360, 100, 330, 170);
  note('歩幅 L = ' + fmtN(stride, 2) + ' m', width - 344, 128, INK, 15);
  note('タイミング d = ' + fmtN(trigger * 100, 0) + ' cm（L/2 = ' + fmtN(stride * 50, 0) + ' cm）', width - 344, 152, LRED, 15);
  note('速さ v = ' + fmtN(wk0.v, 2) + ' m/s　歩数 ' + wk0.steps, width - 344, 176, CORNG, 15);
  note('軌道エネルギー v²/2 − (x−p)²/(2Tc²) = ' + fmtN(E, 3), width - 344, 200, INK, 13);
  note('（足を着いている間は一定。足を出すと変わる）', width - 344, 220, DIMC, 12);
  note(trigger > stride / 2 + 1e-9 ? 'd > L/2：毎歩エネルギーが増える → 速くなる' : trigger < stride / 2 - 1e-9 ? 'd < L/2：毎歩エネルギーが減る → 遅くなる' : 'd = L/2：毎歩同じ → 同じ速さで歩き続ける', width - 344, 250, CBLUE, 13);
  // ---- グラフ：足から見た重心の位置（式）と、歩ごとの速さ
  let g1 = { x: 60, y: 510, w: 560, h: 200, x0: 0, x1: 300, y0: -0.6, y1: 0.6 };
  plotAxes(g1, '時間（最近 5 秒）', '今の足から見た重心の位置 x − p（m）：式 cosh・sinh で計算', [], [-0.6, 0, 0.6]);
  drawCurve(g1, relHist, CBLUE, 2);
  stroke(...LRED); strokeWeight(1); line(g1.x, gY(g1, trigger), g1.x + g1.w, gY(g1, trigger));
  let g2 = { x: 700, y: 510, w: 520, h: 200, x0: 0, x1: 40, y0: 0, y1: 4 };
  plotAxes(g2, '歩数（最近 40 歩）', '足を出した瞬間の速さ（m/s）', [], [0, 1, 2, 3, 4]);
  for (let i = 0; i < speedHist.length; i++) { noStroke(); fill(...CORNG); circle(gX(g2, i), gY(g2, speedHist[i]), 7); }
  drawSelfTest();
}
function mousePressed() { if (!fallen) { wk0.x0 = wk0.x; wk0.v0 = clampv(wk0.v + 0.3, -4, 4); wk0.t = 0; wk0.v = wk0.v0; } }
function keyPressed() {
  if (key === RIGHT_ARROW) trigger = Math.min(stride, Math.round((trigger + 0.02) * 100) / 100);
  if (key === LEFT_ARROW) trigger = Math.max(0.04, Math.round((trigger - 0.02) * 100) / 100);
  if (key === UP_ARROW) { stride = Math.min(0.6, Math.round((stride + 0.04) * 100) / 100); trigger = stride / 2; restart(); }
  if (key === DOWN_ARROW) { stride = Math.max(0.2, Math.round((stride - 0.04) * 100) / 100); trigger = stride / 2; restart(); }
  if (key === 'r' || key === 'R') { trigger = stride / 2; restart(); }
  return false;
}

// やってみよう
// 1. → でタイミングを L/2 より遅くすると、1 歩ごとに速さはどう変わる？ 何歩で転ぶ？
// 2. ← で早くすると？ 後ろに倒れるのは、軌道エネルギーが負になったとき。グラフで確かめよう
// 3. クリックで押しても、d = L/2 だと速さは「戻らない」（押された速さのまま）。戻すにはどうタイミングを変えればいい？（02 のキャプチャポイントへ）
// 4. ★ COM_Z（重心の高さ）を変えると Tc が変わる。背の高いロボットは倒れるのが遅い？ 速い？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; TC = tcOf(COM_Z);
  let a = lipmAt(-0.15, 0.5, 0, 0.6, TC), b = lipmRK4(-0.15, 0.5, 0, 0.6, TC, 400);
  check('LIPM：ルンゲ–クッタの数値解 = cosh・sinh の式の答え（位置と速さ、誤差 < 1e-6）', near(a[0], b[0], 1e-6) && near(a[1], b[1], 1e-6));
  let es = [0, 0.1, 0.2, 0.3, 0.4].map((t) => { let s = lipmAt(-0.2, 0.7, 0, t, TC); return orbitE(s[0], s[1], 0, TC); });
  check('片足の間、軌道エネルギー v²/2 − x²/(2Tc²) は一定（誤差 < 1e-9）', es.every((e) => near(e, es[0], 1e-9)));
  let sv = stride, tv = trigger; stride = 0.4; trigger = 0.2;
  let w = newWalk(1.0), v1 = [];
  for (let k = 0; k < 120 && v1.length < 3; k++) { let n = w.steps; advance(w, 1 / 60); if (w.steps > n) v1.push(w.vStep); }
  check('d = L/2 なら、足を出すたびの速さが同じ（3 歩、誤差 < 1e-6）', v1.length === 3 && near(v1[1], v1[0], 1e-6) && near(v1[2], v1[0], 1e-6));
  trigger = 0.26; w = newWalk(1.0); let v2 = [];
  for (let k = 0; k < 120 && v2.length < 3; k++) { let n = w.steps; advance(w, 1 / 60); if (w.steps > n) v2.push(w.vStep); }
  let dE = (0.26 * 0.26 - 0.14 * 0.14) / (2 * TC * TC);
  check('d > L/2 なら、1 歩で軌道エネルギーが (d² − (L−d)²)/(2Tc²) だけ増える（式どおり、誤差 < 1e-6）', v2.length === 3 && near(0.5 * v2[1] * v2[1] - 0.5 * v2[0] * v2[0], dE, 1e-6) && near(0.5 * v2[2] * v2[2] - 0.5 * v2[1] * v2[1], dE, 1e-6));
  stride = sv; trigger = tv;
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
// ---- 4 次のルンゲ–クッタ法：s' = f(s) を dt だけ進める（s は数の配列）
function rk4(f, s, dt) {
  let n = s.length, add = (a, b, h) => { let o = new Array(n); for (let i = 0; i < n; i++) o[i] = a[i] + h * b[i]; return o; };
  let k1 = f(s), k2 = f(add(s, k1, dt / 2)), k3 = f(add(s, k2, dt / 2)), k4 = f(add(s, k3, dt));
  let o = new Array(n); for (let i = 0; i < n; i++) o[i] = s[i] + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
  return o;
}
// ---- 線形倒立振子モデル（LIPM）：重心の高さ z を一定に保つと、足 p のまわりで x'' = (g / z)(x − p)。解は cosh と sinh で書ける
const GRAV = 9.81;                      // 重力（m/s²）
const COM_Z = 0.8;                      // ★ 重心の高さ（m）
function tcOf(z) { return Math.sqrt(z / GRAV); }   // 時定数 Tc = √(z/g)（倒れる速さの目安）
function lipmAt(x0, v0, p, t, tc) {     // 式の答え：x(t) = p + (x0 − p) cosh(t/Tc) + Tc v0 sinh(t/Tc)
  let c = Math.cosh(t / tc), s = Math.sinh(t / tc);
  return [p + (x0 - p) * c + tc * v0 * s, ((x0 - p) / tc) * s + v0 * c];
}
function lipmRK4(x0, v0, p, t, tc, n) { // 同じものを数値で（ルンゲ–クッタで n 歩）
  let s = [x0, v0], f = (q) => [q[1], (q[0] - p) / (tc * tc)];
  for (let i = 0; i < n; i++) s = rk4(f, s, t / n);
  return s;
}
function captureOf(x, v, tc) { return x + v * tc; }   // キャプチャポイント ξ = x + Tc·v（ここに足を置けば止まれる）
function orbitE(x, v, p, tc) { return 0.5 * v * v - (0.5 * (x - p) * (x - p)) / (tc * tc); }   // 軌道エネルギー（片足の間は一定）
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
