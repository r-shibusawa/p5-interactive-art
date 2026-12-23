// ============================================
// 13 回転を感じる（半規管） ─ 内耳の半規管は、液の入った輪。頭が回り始めると、液は慣性で取り残され、
// 仕切りの膜（クプラ）を押して曲げる。同じ速さで回りつづけると、膜はゆっくり元にもどり、信号は消える。
// 止まると、液だけが動きつづけ、反対向きに回っているような信号が出る。
// モデル：強く減衰したばね  y'' + (1/T1 + 1/T2)·y' + y/(T1·T2) = α / T2（α = 頭の角加速度、T1 = 5 秒、T2 = 5 ms）
// y は「感じている回転の速さ」[°/秒]。RK4、dt = 1 ms。目の反射（前庭動眼反射）は、y と逆向きに目を動かして景色のぶれを打ち消す。
// スペース 回す／止める　H 首をふる（1 Hz）　← → 回す速さ　↑↓ T1　F 早送り　R 最初から　S 画像を保存
// ============================================

const T2V = 0.005;                       // 速い時定数 T2 [秒]（液の慣性と粘りで決まる。ミリ秒の桁）
const DTV = 0.001;                       // RK4 の刻み [秒]
const REST13 = 90;                       // ★ じっとしているときの神経の発火の速さ [回/秒]
const SENS13 = 0.5;                      // ★ 1 °/秒あたりの発火の変化 [回/秒]
let t1v = 5, spin13 = false, shake13 = false, spd13 = 60, fast13 = false, can13 = [0, 0], tm13 = 0, hd13 = 0, eye13 = 0, hist13 = [], shakeT = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  restart13();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart13() { can13 = [0, 0]; tm13 = 0; hd13 = 0; eye13 = 0; hist13 = []; spin13 = true; shake13 = false; shakeT = 0; }
// 角加速度 α を直接使わずに、頭の速さ om [°/秒] だけで計算できる形：y' = z + om/T2 − a·y、z' = −b·y（a = 1/T1 + 1/T2、b = 1/(T1·T2)）
function canalStep(s, om, T1) { let a = 1 / T1 + 1 / T2V, b = 1 / (T1 * T2V); return rk4Step((q, u) => [q[1] + u / T2V - a * q[0], -b * q[0]], s, om, DTV); }
function canalExact(t, om, T1) { return ((om * T1) / (T1 - T2V)) * (Math.exp(-t / T1) - Math.exp(-t / T2V)); }   // 速さが 0 → om に急に変わったときの厳密な答え
function nerveRate(y, sg) { return Math.max(0, REST13 + sg * SENS13 * y); }                   // sg = +1：右の半規管、−1：左の半規管
function headSpeed() { return shake13 ? 100 * Math.sin(2 * Math.PI * shakeT) : spin13 ? spd13 : 0; }
function eyeStep(e, y) { e -= y * DTV; return Math.abs(e) > 14 ? -Math.sign(e) * 6 : e; }     // ゆっくり逆へ動き、はしまで来たらすばやくもどる

function draw() {
  tankBg();
  hudTitle('回転を感じる：回り始めと、止まった直後だけ', 'スペース 回す／止める　H 首をふる（1 Hz）　← → 回す速さ　↑↓ T1　F 早送り（' + (fast13 ? '4 倍' : '1 倍') + '）　R 最初から　S 画像を保存');
  let n = Math.round(Math.min(deltaTime, 50) * (fast13 ? 4 : 1));
  for (let k = 0; k < n; k++) {
    if (shake13) shakeT += DTV / 2;      // 刻みのまん中の時刻の速さを使う
    let om = headSpeed(); if (shake13) shakeT += DTV / 2;
    can13 = canalStep(can13, om, t1v); hd13 = (hd13 + om * DTV) % 360; eye13 = eyeStep(eye13, can13[0]); tm13 += DTV;
    if (Math.round(tm13 * 1000) % 50 === 0) hist13.push([tm13, om, can13[0], eye13]);
  }
  while (hist13.length && hist13[0][0] < tm13 - 40) hist13.shift();
  let om = headSpeed(), y = can13[0];
  // ---- 左：上から見た頭と半規管
  let cx = 220, cy = 270, R = 112;
  push(); translate(cx, cy); rotate((hd13 * Math.PI) / 180);
  noFill(); stroke(...DIMC); strokeWeight(3); ellipse(0, 0, 2 * R, 2.2 * R); line(-12, -1.09 * R, 0, -1.24 * R); line(12, -1.09 * R, 0, -1.24 * R);
  for (let s of [-1, 1]) {               // 目（眼球の中で瞳が動く）と、左右の半規管
    stroke(...DIMC); strokeWeight(1.5); fill(...PANEL); ellipse(s * 36, -R * 0.78, 34, 26); noStroke(); fill(...GOLD); ellipse(s * 36 + eye13 * 0.7, -R * 0.78, 13, 13);
    noFill(); stroke(...TEAL); strokeWeight(13); ellipse(s * 56, 14, 62, 62); stroke(...TANK); strokeWeight(8); ellipse(s * 56, 14, 62, 62);
    stroke(...CORAL); strokeWeight(4); let b = clampv(y / 100, -1, 1) * -13; noFill(); beginShape(); for (let q = -6; q <= 6; q += 2) vertex(s * 56 + b * (1 - (q * q) / 36), 14 - 31 + q); endShape();
  }
  pop();
  note('上から見た頭（回転 ' + fmtN(om, 0) + ' °/秒、+ = 右回り）', 70, 124, INK, 14);
  note('青緑の輪 = 半規管　サンゴ色 = 液に押されて曲がる膜', 60, 424, DIMC, 13); note('金色 = 瞳（頭と逆向きにゆっくり動く）', 60, 443, DIMC, 13);
  note('感じている回転 y = ' + fmtN(y, 0) + ' °/秒', 60, 480, CORAL, 17);
  let rr = nerveRate(y, 1), rl = nerveRate(y, -1);
  note('右の半規管の神経 ' + fmtN(rr, 0) + ' 回/秒', 60, 514, INK, 14); noStroke(); fill(...CORAL); rect(60, 521, rr * 1.2, 9);
  note('左の半規管の神経 ' + fmtN(rl, 0) + ' 回/秒', 60, 554, INK, 14); fill(...TEAL); rect(60, 561, rl * 1.2, 9);
  stroke(...INK); strokeWeight(1); for (let q of [517, 557]) line(60 + REST13 * 1.2, q, 60 + REST13 * 1.2, q + 17); note('線 = じっとしているとき（' + REST13 + ' 回/秒）', 60, 592, DIMC, 12);
  note('時定数 T1 = ' + fmtN(t1v, 1) + ' 秒（膜が元にもどる速さ）', 60, 624, INK, 14);
  note(shake13 ? '速い動きでは、信号は頭の動きをほぼそのまま伝える' : Math.abs(om) > 0 ? (Math.abs(y) < 0.1 * Math.abs(om) ? '回っているのに、もう信号はほとんどない' : '回り始め：信号が出ている') : Math.abs(y) > 3 ? '止まっているのに、反対向きに回っている信号' : '静止', 60, 656, GOLD, 15);
  // ---- 右：時間のグラフ（40 秒）
  let x0 = 520, w = width - x0 - 50, ta = Math.max(0, tm13 - 40), hh = 140, mk = (yy, lo, hi, name, tks) => { let g = { x: x0, y: yy, w, h: hh, x0: ta, x1: ta + 40, y0: lo, y1: hi }; plotAxes(g, '', name, [], tks); stroke(...LINEC); line(x0, gY(g, 0), x0 + w, gY(g, 0)); return g; };
  let ts = hist13.map((h) => h[0]);
  let g1 = mk(116, -150, 150, '頭の本当の速さ（金）と、半規管が伝える速さ y（サンゴ）[°/秒]', [-100, 0, 100]);
  drawCurve(g1, hist13.map((h) => h[1]), GOLD, 2, ts); drawCurve(g1, hist13.map((h) => h[2]), CORAL, 2.5, ts);
  let g2 = mk(306, 0, 180, '神経の発火の速さ [回/秒]（右 = サンゴ、左 = 青緑）', [0, 90, 180]);
  drawCurve(g2, hist13.map((h) => nerveRate(h[2], 1)), CORAL, 2, ts); drawCurve(g2, hist13.map((h) => nerveRate(h[2], -1)), TEAL, 2, ts);
  let g3 = mk(496, -16, 16, '暗い所での目の向き [°]（ゆっくり逆へ → すばやくもどる、のくり返し）', [-15, 0, 15]);
  drawCurve(g3, hist13.map((h) => h[3]), GOLD, 1.8, ts);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP); for (let q = 0; q <= 40; q += 10) text(fmtN(ta + q, 0) + ' 秒', x0 + (w * q) / 40, 642);
  note('本物では、脳のはたらきで目の反射は T1 より長くつづく。また明るい所では、視覚も反射を助ける。', x0, 690, DIMC, 13);
  note('学習用の模型です。めまいなどの判断には使えません', x0, 710, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === ' ') { if (shake13) { shake13 = false; spin13 = false; } else spin13 = !spin13; }
  if (key === 'h' || key === 'H') { shake13 = !shake13; spin13 = false; shakeT = 0; }
  if (key === RIGHT_ARROW) spd13 = Math.min(140, spd13 + 20);
  if (key === LEFT_ARROW) spd13 = Math.max(-140, spd13 - 20);
  if (key === UP_ARROW) t1v = Math.min(12, t1v + 1);
  if (key === DOWN_ARROW) t1v = Math.max(1, t1v - 1);
  if (key === 'f' || key === 'F') fast13 = !fast13;
  if (key === 'r' || key === 'R') restart13();
  if (key === 's' || key === 'S') saveCanvas('vestibular', 'png');
  return false;
}

// やってみよう
// 1. 回しはじめて 20 秒待とう。y はどうなる？ そこでスペースで止めると、y の向きは？
// 2. H で首をふると、y と本当の速さはほとんど重なる。半規管は、どんな動きをはかるのが得意？
// 3. いすで回って止まったあと、景色が流れて見えるのはなぜ？（目の反射のグラフを見よう）
// 4. ↑ で T1 を 12 秒にすると、止まったあとの信号はどのくらいつづく？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let s = [0, 0], ys = [], worst = 0; for (let i = 0; i < 30000; i++) { s = canalStep(s, 60, 5); ys.push(s[0]); if (i > 20) worst = Math.max(worst, Math.abs(s[0] - canalExact((i + 1) * DTV, 60, 5))); }
  check('RK4 の答えが、速さの急な変化に対する厳密な式と 0.01 °/秒 以内で一致', worst < 0.01);
  let pk = Math.max(...ys);
  check('回り始めの山は本当の速さ 60 °/秒 の 95 % 以上（' + fmtN(pk, 1) + ' °/秒）、30 秒後は 1 % 未満', pk > 57 && pk <= 60.1 && Math.abs(ys[29999]) < 0.6);
  let tau = 4 / Math.log(ys[999] / ys[4999]);
  check('へり方の時定数は T1 = 5 秒（1〜5 秒から求めて ' + fmtN(tau, 3) + ' 秒、±2 %）', near(tau, 5, 0.1));
  let mn = 0, e2 = 0; for (let i = 0; i < 20000; i++) { s = canalStep(s, 0, 5); mn = Math.min(mn, s[0]); if (i === 4999) e2 = s[0]; }
  check('止まると、反対向きの信号が出て（' + fmtN(mn, 1) + ' °/秒）、また同じ時定数で消える', mn < -57 && near(e2 / -60, Math.exp(-1), 0.02) && Math.abs(s[0]) < 2);
  let q = [0, 0], mx = 0, er = 0; for (let i = 0; i < 6000; i++) { let v = 100 * Math.sin(2 * Math.PI * (i + 0.5) * DTV); q = canalStep(q, v, 5); if (i > 4000) { mx = Math.max(mx, Math.abs(q[0])); er = Math.max(er, Math.abs(q[0] - v)); } }
  check('1 Hz で首をふると、信号は頭の速さをほぼそのまま伝える（大きさの比 ' + fmtN(mx / 100, 3) + '）', near(mx / 100, 1, 0.03) && er < 8);
  check('左右の神経は逆に動く：右に回ると右がふえて左がへり、足すと一定。負にはならない', nerveRate(60, 1) === 120 && nerveRate(60, -1) === 60 && nerveRate(40, 1) + nerveRate(40, -1) === 180 && nerveRate(300, -1) === 0);
  let e = 0, back = 0, rev = 0; for (let i = 0; i < 5000; i++) { let p = e; e = eyeStep(e, 50); if (e > p) back++; else rev++; }
  check('目は回転と逆へゆっくり動き、ときどきすばやくもどる（5 秒で ' + back + ' 回もどる）', back >= 10 && back <= 14 && rev > 4900 && Math.abs(e) <= 14);
  reportSelfTest();
}

// ==================================================
// ここから下は「感覚の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（標本と光：深い青緑の暗がり、サンゴ色の信号、淡い金色の刺激）
const TANK = [8, 26, 31];                // 背景（深い青緑の暗がり）
const INK = [240, 234, 220];             // 文字（オフホワイト）
const CORAL = [255, 127, 107], GOLD = [240, 206, 130], TEAL = [96, 200, 194], VIOL = [178, 158, 240], OKC = [122, 214, 150], BADC = [255, 92, 92];
const DIMC = [146, 174, 176], PANEL = [14, 40, 47], LINEC = [48, 86, 92];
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
function tankBg() { background(...TANK); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ結果をくり返せる）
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
// ---- 微分方程式を解く：4 次のルンゲ–クッタ法（RK4、刻み dt は固定）
// 入力（刺激）は 1 刻みのあいだ一定とみなし、刻みのまん中の時刻の値を使う。f(y, 入力) は dy/dt の配列を返す
function rk4Step(f, y, u, dt) {
  let n = y.length, add = (k, h) => { let o = new Array(n); for (let i = 0; i < n; i++) o[i] = y[i] + h * k[i]; return o; };
  let k1 = f(y, u), k2 = f(add(k1, dt / 2), u), k3 = f(add(k2, dt / 2), u), k4 = f(add(k3, dt), u), o = new Array(n);
  for (let i = 0; i < n; i++) o[i] = y[i] + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
  return o;
}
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
