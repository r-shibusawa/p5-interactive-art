// ============================================
// 02 どこに足を置けば止まれるか ─ キャプチャポイント ξ = x + Tc·v（重心の位置 + 時定数 × 速さ）
// 線形倒立振子では、足を ξ にぴったり置くと、重心はちょうど足の真上で止まる。ξ より手前だと前へ倒れ続け、先だと戻ってくる
// 足を出すには時間（振り出しの時間）がかかり、その間に ξ は足から指数的に離れていく：ξ − p ∝ e^(t/Tc)。歩幅の上限より遠ければ 1 歩では止まれない
// マウスの左右 押す強さ / クリック 押す / ← → 歩幅の上限 / ↑↓ 振り出しの時間 / R 立った状態に戻す
// ============================================

let maxStep = 0.45, swingT = 0.3;        // ★ 歩幅の上限（m）と、足を振り出すのにかかる時間（秒）
let TC = 0.29, pushPlan = null, simT = 0, pushV = 1.2, table02 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  restart();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart() { pushPlan = null; simT = 0; makeTable(); }
// ★ 押されて速さ dv になったロボットが止まるまで：振り出しの時間ごとに、足をキャプチャポイントへ（届かなければ上限まで）置く
function planSteps(dv) {
  let ev = [{ t: 0, p: 0, x: 0, v: dv, xi: TC * dv }], captured = false;
  for (let k = 1; k <= 8 && !captured; k++) {
    let e = ev[ev.length - 1], s = lipmAt(e.x, e.v, e.p, swingT, TC), xi = captureOf(s[0], s[1], TC);
    let pn = e.p + clampv(xi - e.p, -maxStep, maxStep);
    captured = Math.abs(xi - pn) < 1e-12;
    ev.push({ t: k * swingT, p: pn, x: s[0], v: s[1], xi });
  }
  return { ev, captured, steps: ev.length - 1, dv };
}
function stateAt(pl, t) {                // 時刻 t の重心（その時に着いている足のまわりの式の答え）
  let e = pl.ev[0]; for (let q of pl.ev) if (q.t <= t) e = q;
  let s = lipmAt(e.x, e.v, e.p, t - e.t, TC); return { x: s[0], v: s[1], p: e.p };
}
function oneStepLimit() { return (maxStep * Math.exp(-swingT / TC)) / TC; }   // 1 歩で止まれる押しの強さの上限（式）
function makeTable() { table02 = []; for (let dv = 0.05; dv <= 1.5001; dv += 0.05) { let pl = planSteps(dv); table02.push([dv, pl.captured ? pl.steps : 9]); } }

function draw() {
  gymFloor();
  hudTitle('どこに足を置けば止まれるか：キャプチャポイント ξ = x + Tc·v', 'マウスの左右 押す強さ　クリック 押す　← → 歩幅の上限　↑↓ 振り出しの時間　R 立った状態に戻す');
  let g3 = { x: 760, y: 470, w: 470, h: 210, x0: 0, x1: 1.55, y0: 0, y1: 9 };
  if (!pushPlan) pushV = clampv(((mouseX - g3.x) / g3.w) * 1.55, 0.05, 1.5);
  else simT = Math.min(simT + 1 / 60, pushPlan.ev[pushPlan.ev.length - 1].t + 2.5);
  let pl = pushPlan || planSteps(pushV), st = pushPlan ? stateAt(pushPlan, simT) : { x: 0, v: 0, p: 0 };
  // ---- 横から見た図（1 m = 260 画素）
  let sc = 260, gy = 380, x0s = 200, X = (x) => x0s + x * sc, Y = (y) => gy - y * sc;
  stroke(...INK); strokeWeight(2); line(40, gy, 1240, gy);
  for (let i = 0; i < pl.ev.length; i++) {               // 予定の足の位置（番号つき）
    let e = pl.ev[i], done = pushPlan && e.t <= simT;
    noStroke(); fill(...(done ? INK : LINEC)); rect(X(e.p) - 14, gy - 2, 28, 7, 2);
    if (i > 0) { fill(...(done ? INK : DIMC)); textSize(12); textAlign(CENTER, TOP); text(i + ' 歩目', X(e.p), gy + 10); }
  }
  let xi = captureOf(st.x, st.v, TC);
  stroke(...LRED); strokeWeight(2); noFill(); circle(X(xi), gy, 20); line(X(xi), gy - 16, X(xi), gy - 60);
  note('ξ（キャプチャポイント）', X(xi) + 8, gy - 66, LRED, 13);
  noStroke(); fill(...CBLUE, 50); rect(X(st.p - maxStep), gy - 6, 2 * maxStep * sc, 6);
  note('1 歩で届く範囲', X(st.p) - 40, gy + 46, CBLUE, 12);
  stroke(...CBLUE); strokeWeight(7); line(X(st.p), gy, X(st.x), Y(COM_Z));
  noStroke(); fill(...INK); circle(X(st.x), Y(COM_Z), 44); fill(...BG); textSize(13); textAlign(CENTER, CENTER); text('重心', X(st.x), Y(COM_Z));
  stroke(...CORNG); strokeWeight(3); if (Math.abs(st.v) > 0.01) arrowLine(X(st.x), Y(COM_Z) - 32, X(st.x) + st.v * 50, Y(COM_Z) - 32, 9);
  if (!pushPlan) { stroke(...LRED); strokeWeight(4); arrowLine(X(-0.55), Y(COM_Z), X(-0.55) + 20 + pushV * 25, Y(COM_Z), 12); note('押す強さ（クリックで押す）', X(-0.55) - 20, Y(COM_Z) - 28, LRED, 13); }
  // ---- 数字
  panelBox(40, 470, 660, 220);
  note('押された直後の速さ Δv = ' + fmtN(pl.dv, 2) + ' m/s　→　' + (pl.captured ? pl.steps + ' 歩で止まれる' : '8 歩でも止まれない'), 56, 500, pl.captured ? (pl.steps === 1 ? CGREEN : CORNG) : LRED, 17);
  note('時定数 Tc = √(z/g) = ' + fmtN(TC, 3) + ' 秒　歩幅の上限 ' + fmtN(maxStep * 100, 0) + ' cm　振り出し ' + fmtN(swingT, 2) + ' 秒', 56, 530, INK, 14);
  note('振り出す間に ξ は足から e^(T/Tc) = ' + fmtN(Math.exp(swingT / TC), 2) + ' 倍に離れる', 56, 556, INK, 14);
  note('1 歩で止まれる上限：Δv ≤ L·e^(−T/Tc)/Tc = ' + fmtN(oneStepLimit(), 2) + ' m/s（式）', 56, 582, CBLUE, 14);
  if (pushPlan) note('時刻 ' + fmtN(simT, 2) + ' 秒　速さ ' + fmtN(st.v, 3) + ' m/s　ξ − 足 = ' + fmtN((xi - st.p) * 100, 1) + ' cm', 56, 616, CORNG, 14);
  for (let i = 1; i < pl.ev.length && i <= 5; i++) note(i + ' 歩目：ξ = ' + fmtN(pl.ev[i].xi * 100, 1) + ' cm に足を置きたい → ' + fmtN(pl.ev[i].p * 100, 1) + ' cm に置く', 56, 616 + (pushPlan ? 22 : 0) + (i - 1) * 18, DIMC, 12);
  // ---- 押す強さと必要な歩数
  plotAxes(g3, '押す強さ Δv（m/s）', '止まるのに必要な歩数（9 = 8 歩でも無理）', [0, 0.5, 1, 1.5], [0, 1, 2, 3, 5, 9]);
  for (let [dv, n] of table02) { noStroke(); fill(...(n === 1 ? CGREEN : n < 9 ? CORNG : LRED)); rect(gX(g3, dv) - 5, gY(g3, n), 10, gY(g3, 0) - gY(g3, n)); }
  stroke(...CBLUE); strokeWeight(2); line(gX(g3, oneStepLimit()), g3.y, gX(g3, oneStepLimit()), g3.y + g3.h);
  stroke(...LRED); line(gX(g3, pl.dv), g3.y, gX(g3, pl.dv), g3.y + g3.h);
  note('青の線 = 1 歩の上限（式）　赤 = 今の強さ', 760, 726, DIMC, 13);
  drawSelfTest();
}
function mousePressed() { if (!pushPlan) { pushPlan = planSteps(pushV); simT = 0; } else { pushPlan = null; simT = 0; } }
function keyPressed() {
  if (key === RIGHT_ARROW) maxStep = Math.min(0.8, Math.round((maxStep + 0.05) * 100) / 100);
  if (key === LEFT_ARROW) maxStep = Math.max(0.2, Math.round((maxStep - 0.05) * 100) / 100);
  if (key === UP_ARROW) swingT = Math.min(0.6, Math.round((swingT + 0.05) * 100) / 100);
  if (key === DOWN_ARROW) swingT = Math.max(0.1, Math.round((swingT - 0.05) * 100) / 100);
  if (key === 'r' || key === 'R') { pushPlan = null; simT = 0; }
  makeTable(); if (pushPlan) pushPlan = planSteps(pushPlan.dv);
  return false;
}

// やってみよう
// 1. マウスを動かして、1 歩で止まれる（緑）→ 2 歩（橙）に変わる強さを探す。式の上限と同じ？
// 2. ↓ で振り出しを速くすると、1 歩で止まれる範囲はどれくらい広がる？ 歩幅を広げるのとどちらが効く？
// 3. 足を ξ より少し手前に置くとどうなる？ planSteps の pn に 0.9 を掛けてためそう
// 4. 00 の歩き方（足を出すタイミング）を、毎歩「ξ の少し手前」に置く決まりに変えたら？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; TC = tcOf(COM_Z);
  let x0 = 0.05, v0 = 0.8, xi = captureOf(x0, v0, TC), s = lipmAt(x0, v0, xi, 3, TC);
  check('足をキャプチャポイントに置くと、3 秒後の速さはほぼ 0（|v| < 1e-3 × 最初の速さ）、重心は足の真上へ', Math.abs(s[1]) < 1e-3 * v0 && Math.abs(s[0] - xi) < 1e-3);
  let t = 0.37, p = 0.1, a = lipmAt(0.02, 0.6, p, t, TC), xi0 = captureOf(0.02, 0.6, TC);
  check('ξ(t) = p + (ξ0 − p)·e^(t/Tc)：式の重心から求めた ξ と一致（誤差 < 1e-9）', near(captureOf(a[0], a[1], TC), p + (xi0 - p) * Math.exp(t / TC), 1e-9));
  let sv = [maxStep, swingT]; maxStep = 0.45; swingT = 0.3;
  let lim = oneStepLimit(), lo = planSteps(lim * 0.97), hi = planSteps(lim * 1.03);
  check('式の上限の少し下は 1 歩、少し上は 2 歩以上（シミュレーションと式が一致）', lo.captured && lo.steps === 1 && hi.steps >= 2);
  let mono = true, prev = 0; for (let dv = 0.1; dv <= 3; dv += 0.1) { let pl = planSteps(dv), n = pl.captured ? pl.steps : 9; if (n < prev) mono = false; prev = n; }
  check('強く押すほど、必要な歩数は減らない（0.1〜3 m/s）', mono);
  maxStep = sv[0]; swingT = sv[1];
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
