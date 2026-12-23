// ============================================
// 01 順応 ─ 同じ刺激がつづくと、受容器の応答は弱まっていく。弱まり方は受容器の型でちがう。
// ゆっくり順応する型：弱まるが 0 にはならない → 「どのくらい強いか」を伝えつづける。
// 速く順応する型：すぐ 0 にもどる → 「変わった」ことだけを伝える（押したときと、離したときの両方で応える）。
// モデル：慣れの量 a が刺激 s を時定数 τ で追いかける（da/dt = (s − a) / τ、RK4、dt = 1 ms）。
//   ゆっくり型の応答 = G · max(0, s − K·a)、速い型の応答 = G · |s − a|（1 次の高域通過フィルタの絶対値）
// 1〜4 刺激の形　↑↓ 刺激の強さ　← → 速い型の τ　スペース 最初から描き直す　S 画像を保存
// ============================================

const DT1 = 0.001;                       // 刻み [秒]
const TAU_SLOW = 0.6;                    // ★ ゆっくり順応する型の時定数 [秒]
const KEEP1 = 0.6;                       // ★ 慣れの効き方 K（1 にすると、ゆっくり型も 0 までもどる）
const GAIN1 = 100;                       // 刺激 1 あたりの応答 [回/秒]
const DUR1 = 4;                          // 1 回の長さ [秒]
const SHAPES1 = ['ステップ（押しつづける）', 'ランプ（ゆっくり押す）', '振動（4 Hz）', '階段（だんだん強く）'];
let shape1 = 0, amp1 = 1, tauFast = 0.05, run1 = null, t1 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  rebuild1();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function stimAt(shape, t, amp) {         // 刺激の強さ s(t)（0.5〜3 秒のあいだ与える）
  if (shape === 0) return t > 0.5 && t < 3 ? amp : 0;
  if (shape === 1) return t < 0.5 ? 0 : t < 2 ? (amp * (t - 0.5)) / 1.5 : t < 3 ? amp : 0;
  if (shape === 2) return t > 0.5 && t < 3 ? amp * (0.5 - 0.5 * Math.cos(2 * Math.PI * 4 * (t - 0.5))) : 0;
  return t < 0.5 || t >= 3.5 ? 0 : (amp * Math.floor(1 + (t - 0.5) / 0.75)) / 4;
}
function simulate1(sf, tau, n) {         // 慣れの量 a を RK4 で進める → 刺激 s と慣れ a の列
  let a = [0], s = new Float64Array(n), ad = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let u = sf((i + 0.5) * DT1);         // 1 刻みのあいだ、まん中の時刻の値で一定とみなす
    s[i] = u; a = rk4Step((y, inp) => [(inp - y[0]) / tau], a, u, DT1); ad[i] = a[0];
  }
  return { s, a: ad };
}
function slowRate(r) { return Array.from(r.s, (v, i) => GAIN1 * Math.max(0, v - KEEP1 * r.a[i])); }
function fastRate(r) { return Array.from(r.s, (v, i) => GAIN1 * Math.abs(v - r.a[i])); }
function rebuild1() {
  let n = Math.round(DUR1 / DT1), f = (t) => stimAt(shape1, t, amp1), rs = simulate1(f, TAU_SLOW, n), rf = simulate1(f, tauFast, n);
  run1 = { s: rs.s, slow: slowRate(rs), fast: fastRate(rf) };
  run1.spS = rateToSpikes(run1.slow, DT1); run1.spF = rateToSpikes(run1.fast, DT1); t1 = 0;
}

function draw() {
  tankBg();
  hudTitle('順応：強さを伝えつづける型と、変化だけを伝える型', '1〜4 刺激の形　↑↓ 刺激の強さ　← → 速い型の τ　スペース 最初から描き直す　S 画像を保存');
  t1 = Math.min(DUR1, t1 + Math.min(deltaTime, 60) / 1000);
  let x = 110, w = Math.min(820, width - 420), n = Math.max(2, Math.floor(t1 / DT1)), xt = [0, 1, 2, 3, 4], ymax = GAIN1 * 1.6;
  let gs = { x, y: 110, w, h: 110, x0: 0, x1: DUR1, y0: 0, y1: 1.6 };
  let ga = { x, y: 275, w, h: 130, x0: 0, x1: DUR1, y0: 0, y1: ymax }, gb = { x, y: 510, w, h: 130, x0: 0, x1: DUR1, y0: 0, y1: ymax };
  let cut = (arr) => { let xs = [], ys = []; for (let i = 0; i < n; i += 4) { xs.push(i * DT1); ys.push(arr[i]); } return [xs, ys]; };
  plotAxes(gs, '', '刺激 s：' + SHAPES1[shape1], [], [0, 1]);
  let c = cut(run1.s); drawCurve(gs, c[1], GOLD, 2.5, c[0]);
  plotAxes(ga, '', 'ゆっくり順応する型 [回/秒]', [], [0, 80, 160]); c = cut(run1.slow); drawCurve(ga, c[1], CORAL, 2.5, c[0]);
  drawRaster(run1.spS.filter((t) => t <= t1), x, ga.y + ga.h + 10, w, 24, 0, DUR1, CORAL);
  plotAxes(gb, '時間 [秒]', '速く順応する型 [回/秒]', [], [0, 80, 160]); c = cut(run1.fast); drawCurve(gb, c[1], TEAL, 2.5, c[0]);
  drawRaster(run1.spF.filter((t) => t <= t1), x, gb.y + gb.h + 36, w, 24, 0, DUR1, TEAL);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP); for (let t of xt) text(t, gX(gb, t), gb.y + gb.h + 8);
  let px = gX(gs, t1); stroke(...INK); strokeWeight(1); line(px, gs.y, px, gb.y + gb.h);
  // ---- 右：数字
  let rx = x + w + 40, i = Math.min(run1.s.length - 1, Math.floor(t1 / DT1));
  note('今（' + fmtN(t1, 2) + ' 秒）', rx, 130, INK, 15);
  note('刺激 ' + fmtN(run1.s[i], 2), rx, 156, GOLD, 15);
  note('ゆっくり型 ' + fmtN(run1.slow[i], 0) + ' 回/秒', rx, 300, CORAL, 15);
  note('時定数 ' + TAU_SLOW + ' 秒', rx, 324, DIMC, 13);
  note('つづく刺激では (1 − K) = ' + fmtN(1 - KEEP1, 1) + ' 倍', rx, 344, DIMC, 13); note('の応答が残る', rx, 362, DIMC, 13);
  note('出たスパイク ' + run1.spS.filter((t) => t <= t1).length + ' 回', rx, 392, CORAL, 14);
  note('速い型 ' + fmtN(run1.fast[i], 0) + ' 回/秒', rx, 535, TEAL, 15);
  note('時定数 ' + fmtN(tauFast * 1000, 0) + ' ms', rx, 559, DIMC, 13);
  note('変化があるあいだだけ応える', rx, 579, DIMC, 13);
  note('（押したとき・離したとき）', rx, 597, DIMC, 13);
  note('出たスパイク ' + run1.spF.filter((t) => t <= t1).length + ' 回', rx, 627, TEAL, 14);
  note(['服を着ている感じをすぐ忘れるのは、変化を伝える型が静かになることが理由の 1 つ', 'ゆっくり押すと、速い型の応答は「押す速さ」（ランプの傾き）に比例する', '振動では、速い型は強くなるときと弱くなるときの両方で応える', '段が上がるたびに速い型が 1 回応え、ゆっくり型は段の高さを伝える'][shape1], x, height - 50, INK, 14);
  drawSelfTest();
}
function keyPressed() {
  if (key >= '1' && key <= '4') { shape1 = +key - 1; rebuild1(); }
  if (key === UP_ARROW) { amp1 = Math.min(1.5, amp1 + 0.1); rebuild1(); }
  if (key === DOWN_ARROW) { amp1 = Math.max(0.2, amp1 - 0.1); rebuild1(); }
  if (key === RIGHT_ARROW) { tauFast = Math.min(0.4, tauFast * 1.5); rebuild1(); }
  if (key === LEFT_ARROW) { tauFast = Math.max(0.015, tauFast / 1.5); rebuild1(); }
  if (key === ' ') t1 = 0;
  if (key === 's' || key === 'S') saveCanvas('adaptation', 'png');
  return false;
}

// やってみよう
// 1. 刺激 1（ステップ）で、2 つの型が最後まで伝えている情報は何？
// 2. 刺激 2（ランプ）で ↑ を押すと、速い型の応答の高さはどうなる？
// 3. 刺激 3（振動）では、どちらの型が振動をよく伝えている？
// 4. ★ KEEP1 を 1 にすると、ゆっくり型は何を伝えられなくなる？ 0 にすると？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let st = (t) => (t > 0.5 && t < 3 ? 1 : 0), rs = simulate1(st, TAU_SLOW, 5000), rf = simulate1(st, 0.05, 5000), sl = slowRate(rs), fa = fastRate(rf);
  let worst = 0; for (let i = 500; i < 3000; i++) worst = Math.max(worst, Math.abs(1 - rf.a[i] - Math.exp(-((i + 1) * DT1 - 0.5) / 0.05)));
  check('RK4 の答えが、ステップの厳密な式 exp(−t/τ) と 1e-7 以内で一致', worst < 1e-7);
  check('押した瞬間は、どちらの型も強く応える（' + fmtN(sl[500], 0) + ' と ' + fmtN(fa[500], 0) + ' 回/秒）', sl[500] > 95 && fa[500] > 95);
  let pl = GAIN1 * (1 - KEEP1 * (1 - Math.exp(-2.5 / TAU_SLOW)));
  check('ゆっくり型は 2.5 秒押しつづけても残る（' + fmtN(sl[2999], 1) + ' 回/秒、式の値と一致）', near(sl[2999], pl, 1e-4) && sl[2999] > 0.35 * GAIN1);
  check('速い型は、押しつづけているあいだに 0 へもどる（' + fmtN(fa[2999], 3) + ' 回/秒）', fa[2999] < 0.01);
  check('速い型は、離した瞬間にも応える（' + fmtN(fa[3000], 0) + ' 回/秒）。ゆっくり型は離すと 0', fa[3000] > 95 && sl[3000] === 0);
  let rp = simulate1((t) => 0.5 * t, 0.05, 2000), f1 = fastRate(rp)[1999], f2 = fastRate(simulate1((t) => 1.0 * t, 0.05, 2000))[1999];
  check('ランプでは、速い型の応答 = G·τ·傾き（傾き 2 倍で応答も 2 倍）', near(f1, GAIN1 * 0.05 * 0.5, 0.06) && near(f2 / f1, 2, 1e-6));
  let sS = rateToSpikes(sl.slice(1500, 3000), DT1).length, sF = rateToSpikes(fa.slice(1500, 3000), DT1).length;
  check('刺激の後半（1.5〜3 秒）のスパイク：ゆっくり型 ' + sS + ' 回、速い型 ' + sF + ' 回', sS > 40 && sF === 0);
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
// ---- 発火の速さ [回/秒] → スパイクの時刻。速さを足しこんで、1 たまるごとに 1 回発火する
function rateToSpikes(rate, dt) {        // rate[i] は i·dt 秒の速さ → 時刻 [秒] の配列
  let acc = 0, out = [];
  for (let i = 0; i < rate.length; i++) { acc += Math.max(0, rate[i]) * dt; if (acc >= 1) { acc -= Math.floor(acc); out.push((i + 1) * dt); } }
  return out;
}
function drawRaster(ts, x, y, w, h, t0, t1, col) {   // スパイクの時刻をたて線で並べる
  stroke(...col); strokeWeight(1.6);
  for (let t of ts) if (t >= t0 && t <= t1) { let px = x + ((t - t0) / (t1 - t0)) * w; line(px, y, px, y + h); }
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
