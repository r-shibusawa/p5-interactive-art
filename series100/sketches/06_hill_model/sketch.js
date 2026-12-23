// ============================================
// 06 ヒルの筋モデル ─ 筋を 3 つの部品で表す。CE（収縮要素：05 の力–長さ・力–速度で力を出す）、SE（直列の弾性：腱）、PE（並列の弾性）。
// 力のつり合い：腱の力 F_SE = CE の力 + PE の力。CE の力から「縮む速さ」を逆算して、CE の長さを時間で積分する（RK4、dt = 0.2 ms）。
// ①等尺性：両端を固定。筋全体の長さは変わらないのに、中では CE が縮んで腱が伸びる。
// ②等張性：力がおもりの重さに届くと持ち上がり始め、あとは力が一定のまま縮む（おもりの慣性は無視できる軽いてこ、とする）
// 1 等尺性　2 等張性　← → 長さ（1）／おもり（2）　↑ ↓ 活動の強さ　スペース はじめから　P 止める　S 画像を保存
// ============================================

const FM06 = 1000, LO06 = 0.10, LS06 = 0.10, VM06 = 0.8;   // ★ 最大の力 [N]、CE の最適長 [m]、腱の自然長 [m]、最大の短縮速度 [m/s]
const E006 = 0.04;                       // ★ 最大の力のときの腱の伸び（4 %）。小さいほど硬い腱
const TAU06 = 0.040, DT06 = 0.0002;      // 活動の立ち上がりの時定数 [s]、積分のきざみ [s]
const TON06 = 0.05, TOFF06 = 0.80, TEND06 = 1.4;   // 指令の始まり、終わり、記録の終わり [s]
let mode06 = 0, len06 = 0.200, load06 = 400, act06 = 1, rec06 = null, dots06 = [], t06 = 0, paused06 = false;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  rebuild06();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function fSE(ls) { let e = (ls / LS06 - 1) / E006; return e <= 0 ? 0 : FM06 * e * e; }          // 腱の力 [N]（伸びの 2 乗。4 % 伸びて FM06）
function lSE(f) { return LS06 * (1 + E006 * Math.sqrt(Math.max(0, f) / FM06)); }                // その逆：力 → 腱の長さ [m]
function ceRate(l, a, f) { let ac = Math.max(a, 0.02) * fL(l); return -fVinv((f / FM06 - fP(l)) / ac) * VM06 / LO06; }   // CE の長さ（最適長 = 1）の変わる速さ [1/s]
function restLen06(L) {                  // 活動 0 のときのつり合い（PE の力 = 腱の力）。二分法
  let a = 0.3, b = 2; for (let k = 0; k < 60; k++) { let m = (a + b) / 2; if (fP(m) * FM06 > fSE(L - m * LO06)) b = m; else a = m; }
  return Math.min(b, Math.max(0.3, (L - LS06) / LO06) > 1 ? b : (L - LS06) / LO06);
}
function runHill(md, L, W, u, tEnd, hold) {   // 記録（1 ms ごと）：{ t, a, l（CE）, L（全体）, f, lift } 。hold = 指令を切らない
  let y = [0, restLen06(L)], lifting = false, out = [], n = Math.round(tEnd / DT06), every = 5, tFix = lSE(W);
  for (let k = 0; k <= n; k++) {
    let t = k * DT06, f = lifting ? W : fSE(L - y[1] * LO06), Lt = lifting ? y[1] * LO06 + tFix : L;
    if (k % every === 0) out.push({ t, a: y[0], l: y[1], L: Lt, f, lift: lifting });
    if (md === 1 && !lifting && f >= W) lifting = true;                                     // 力がおもりに届いた → 持ち上がる
    else if (lifting && Lt >= L && ceRate(y[1], y[0], W) > 0) lifting = false;              // 台にもどった
    let uu = t >= TON06 && (hold || t < TOFF06) ? u : 0, lf = lifting;
    y = rk4Step((tt, s) => [(uu - s[0]) / TAU06, ceRate(s[1], s[0], lf ? W : fSE(L - s[1] * LO06))], t, y, DT06);
    y[1] = clampv(y[1], 0.3, 1.9);
  }
  return out;
}
function rebuild06() {
  rec06 = runHill(mode06, len06, load06, act06, TEND06, false); t06 = 0; dots06 = [];
  rec06.top = Math.max(...rec06.map((r) => r.f)); rec06.up = Math.max(0, ...rec06.map((r) => len06 - r.L));
}

function draw() {
  boardBg();
  if (!paused06) { t06 += Math.min(deltaTime, 50) / 1000 * 0.35; if (t06 > TEND06 + 0.15) t06 = 0; }
  let r = rec06[Math.min(rec06.length - 1, Math.floor(t06 * 1000))], ti = mode06 === 0 ? '等尺性（長さを固定）' : '等張性（おもりを持ち上げる）';
  hudTitle('ヒルの筋モデル：縮む部品と 2 つのばね ─ ' + ti, '1 等尺性　2 等張性　← → ' + (mode06 === 0 ? '全体の長さ ' + fmtN(len06 * 100, 1) + ' cm' : 'おもり ' + load06 + ' N') + '　↑↓ 活動の強さ ' + fmtN(act06 * 100, 0) + ' %　スペース はじめから　P 止める／動かす　S 画像を保存');
  drawMuscle06(r);
  // ---- 力と長さの時間変化
  let g1 = { x: 80, y: 370, w: 640, h: 140, x0: 0, x1: TEND06, y0: 0, y1: 1200 }, g2 = { x: 80, y: 570, w: 640, h: 130, x0: 0, x1: TEND06, y0: mode06 === 0 ? -0.2 : -1.5, y1: mode06 === 0 ? 0.6 : 4 }, xt = [0, 0.2, 0.4, 0.6, 0.8, 1, 1.2, 1.4];
  if (rec06.top > 1180) g1.y1 = 2000;
  plotAxes(g1, '', '力 [N]（オレンジ = 腱の力、黄 = 活動 a × 1000）', xt, [0, 500, 1000]);
  let ser = (g, fn, col, sw, all) => { let p = []; for (let k = 0; k < rec06.length; k += 4) { if (!all && rec06[k].t > t06) break; p.push([gX(g, rec06[k].t), gY(g, fn(rec06[k]))]); } stroke(...col); strokeWeight(sw); polyline(p); };
  ser(g1, (q) => q.a * 1000, [YELC[0], YELC[1], YELC[2], 130], 1.5, true); ser(g1, (q) => q.f, [ORGC[0], ORGC[1], ORGC[2], 80], 1.5, true); ser(g1, (q) => q.f, ORGC, 3);
  if (mode06 === 1) { stroke(...DIMC); strokeWeight(1); line(g1.x, gY(g1, load06), g1.x + g1.w, gY(g1, load06)); }
  plotAxes(g2, '時間 [s]（3 倍ゆっくり）', '縮んだ量 [cm]（緑 = CE、空色 = 筋全体、紫 = 腱の伸びの増え分）', xt, mode06 === 0 ? [0, 0.2, 0.4, 0.6] : [-1, 0, 1, 2, 3, 4]);
  let l0 = rec06[0].l, s0 = rec06[0].L - l0 * LO06;
  ser(g2, (q) => (l0 - q.l) * LO06 * 100, GRNC, 6); ser(g2, (q) => (len06 - q.L) * 100, SKYC, 2.5); ser(g2, (q) => (q.L - q.l * LO06 - s0) * 100, VIOC, 2);
  // ---- 右：力–速度の上に、いまの CE の点
  let g3 = { x: 810, y: 150, w: 420, h: 280, x0: -0.2, x1: 1, y0: 0, y1: 1.5 };
  plotAxes(g3, '縮む速さ（vmax = ' + VM06 * 100 + ' cm/s を 1）', 'CE の力 ÷ F0（曲線 = ヒルの式 × いまの a と長さの効果）', [-0.2, 0, 0.2, 0.4, 0.6, 0.8, 1], [0, 0.5, 1, 1.5]);
  drawFn(g3, (v) => fV(v), [ORGC[0], ORGC[1], ORGC[2], 90], 1.5); let ac = Math.max(r.a, 0.02) * fL(r.l); drawFn(g3, (v) => ac * fV(v), ORGC, 2.5);
  let fce = r.f / FM06 - fP(r.l), v = fVinv(fce / ac); noStroke(); fill(...YELC); circle(gX(g3, v), gY(g3, Math.max(0, fce)), 13);
  let x = 810;
  note('いま t = ' + fmtN(r.t, 2) + ' s', x, 500, YELC, 17);
  note('腱の力 ' + fmtN(r.f, 0) + ' N　活動 a = ' + fmtN(r.a, 2), x, 528, ORGC, 15);
  note('CE の長さ ' + fmtN(r.l * 10, 2) + ' cm（最適長 10 cm）　縮む速さ ' + fmtN(v * VM06 * 100, 1) + ' cm/s', x, 554, GRNC, 15);
  if (mode06 === 0) {
    note('最大の力 ' + fmtN(rec06.top, 0) + ' N', x, 590, INK, 15);
    note('外から見ると動かないのに、中では CE が縮んで腱を引き伸ばしている', x, 616, DIMC, 13); note('だから力は、縮んだあとの CE の長さで決まる（はじめの長さではない）', x, 636, DIMC, 13);
  } else {
    note(rec06.up > 0.0005 ? '持ち上げた高さ ' + fmtN(rec06.up * 100, 1) + ' cm　仕事 ' + fmtN(rec06.up * load06, 1) + ' J' : 'おもりが重すぎて、持ち上がらない（等尺性と同じ）', x, 590, INK, 15);
    note('重いほど、持ち上がり始めるのがおそく、速さも遅い（力–速度の関係）', x, 616, DIMC, 13); note('縮むと力–長さの効果で弱くなり、力 = おもり のところで止まる', x, 636, DIMC, 13);
  }
  toyNote(); drawSelfTest();
}
function drawMuscle06(r) {               // 模式図：固定端 ─ [CE ∥ PE] ─ SE ─ 固定端／おもり
  let x0 = 110, sc = 2300, y = 230, w1 = r.l * LO06 * sc, x1 = x0 + w1, x2 = x0 + r.L * sc, hot = clampv(r.f / 1000, 0, 1);
  stroke(...DIMC); strokeWeight(6); line(x0 - 8, 160, x0 - 8, 300); strokeWeight(2);
  stroke(...ORGC); strokeWeight(2); fill(90 + 165 * hot, 60 + 80 * hot, 56 + 20 * hot); rect(x0, y - 42, w1, 44 , 10); noteC('CE', x0 + w1 / 2, y - 14, INK, 16);
  zig06(x0, y + 34, x1, y + 34, VIOC, 9); stroke(...DIMC); line(x1, y - 20, x1, y + 34); noteC('PE', x0 + w1 / 2, y + 64, VIOC, 14);
  zig06(x1, y + 4, x2, y + 4, SKYC, 11); noteC('SE（腱）', (x1 + x2) / 2, y + 40, SKYC, 14);
  if (mode06 === 0) { stroke(...DIMC); strokeWeight(6); line(x2 + 6, 160, x2 + 6, 300); }
  else { stroke(...INK); strokeWeight(2); line(x2, y + 4, 630, y + 4); noFill(); circle(630, y + 18, 28); let up = (len06 - r.L) * sc * 0.45, s = 26 + load06 / 45; line(644, y + 18, 644, 300 - up); fill(...PANEL); rect(644 - s / 2, 300 - up, s, s * 0.7, 4); noteC(load06 + ' N', 700, 316 - up, YELC, 13); stroke(...DIMC); strokeWeight(3); line(610, 302 + s * 0.7, 680, 302 + s * 0.7); }
}
function zig06(x1, y1, x2, y2, col, nz) { let p = [[x1, y1]], L = x2 - x1; for (let k = 0; k <= nz * 2; k++) p.push([x1 + L * (0.12 + 0.76 * k / (nz * 2)), y1 + (k === 0 || k === nz * 2 ? 0 : k % 2 ? -9 : 9)]); p.push([x2, y2]); stroke(...col); strokeWeight(2.5); polyline(p); }

function keyPressed() {
  let old = [mode06, len06, load06, act06].join();
  if (key === '1') mode06 = 0;
  if (key === '2') { mode06 = 1; len06 = 0.2; }
  let d = key === RIGHT_ARROW ? 1 : key === LEFT_ARROW ? -1 : 0;
  if (d && mode06 === 0) len06 = clampv(+(len06 + d * 0.005).toFixed(3), 0.165, 0.235);
  if (d && mode06 === 1) load06 = clampv(load06 + d * 100, 100, 1100);
  if (key === UP_ARROW) act06 = Math.min(1, +(act06 + 0.1).toFixed(1));
  if (key === DOWN_ARROW) act06 = Math.max(0.1, +(act06 - 0.1).toFixed(1));
  if (old !== [mode06, len06, load06, act06].join()) rebuild06();
  if (key === ' ') t06 = 0;
  if (key === 'p' || key === 'P') paused06 = !paused06;
  if (key === 's' || key === 'S') saveCanvas('hill_model', 'png');
  return false;
}

// やってみよう
// 1. 等尺性（1）で、緑（CE が縮んだ量）と紫（腱が伸びた量）をくらべよう。なぜ同じ形？
// 2. 等張性（2）で → を押しておもりを重くすると、持ち上がり始める時刻と速さはどう変わる？ 何 N で持ち上がらなくなる？
// 3. 仕事（力 × 高さ）がいちばん大きいおもりは何 N ？ 重すぎても軽すぎても小さいのはなぜ？
// 4. ★ E006 を 0.10（やわらかい腱）にすると、力の立ち上がりはどうなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let worst = 0, txt = []; for (let [L, u] of [[0.2, 1], [0.185, 1], [0.2, 0.4]]) { let r = runHill(0, L, 0, u, 0.8, true), e = r[r.length - 1], pr = FM06 * (u * fL(e.l) + fP(e.l)); worst = Math.max(worst, Math.abs(e.f / pr - 1)); txt.push(fmtN(e.f, 0)); }
  check('等尺性：力は a·fL(縮んだあとの CE の長さ)·Fmax に落ちつく（' + txt.join('・') + ' N、1 % 以内）', worst < 0.01);
  let r = runHill(0, 0.2, 0, 1, 0.8, true), a = r[0], b = r[r.length - 1];
  check('等尺性：全体の長さは変わらないのに CE は ' + fmtN((a.l - b.l) * LO06 * 1000, 1) + ' mm 縮み、腱が同じだけ伸びる', b.L === a.L && (a.l - b.l) > 0.02 && near(lSE(b.f) - LS06, (a.l - b.l) * LO06, 1e-6));
  let q = runHill(1, 0.2, 400, 1, 0.8, true), lo = q.filter((s) => s.lift);
  check('等張性：持ち上がっている間、力はおもり 400 N のまま一定で、筋は短くなる', lo.length > 200 && lo.every((s) => s.f === 400) && lo[lo.length - 1].L < 0.2 - 0.005);
  let first = [200, 400, 600].map((W) => { let z = runHill(1, 0.2, W, 1, 0.3, true), i = z.findIndex((s) => s.lift); return { t: z[i].t, v: -(z[i + 31].L - z[i + 29].L) / (z[i + 31].t - z[i + 29].t), p: fVinv(W / FM06 / (z[i + 30].a * fL(z[i + 30].l))) * VM06 }; });
  check('持ち上がって 30 ms 後の速さ = ヒルの式の速さ（200・400・600 N で ' + first.map((f) => fmtN(f.v * 100, 0)).join('・') + ' cm/s、3 % 以内）。重いほど、おそく始まり、ゆっくり', first.every((f) => Math.abs(f.v / f.p - 1) < 0.03 && f.p > 0.02) && first[0].t < first[1].t && first[1].t < first[2].t && first[0].v > first[1].v && first[1].v > first[2].v);
  let far = runHill(1, 0.2, 400, 1, 1.6, true), z = far[far.length - 1];
  check('縮むと弱くなり、a·fL(l)·Fmax = おもり のところで止まる（l = ' + fmtN(z.l, 3) + '、1 % 以内）', Math.abs(FM06 * fL(z.l) / 400 - 1) < 0.01 && z.l < 0.8);
  let h = runHill(1, 0.2, 1100, 1, 0.6, true); check('最大の力より重い 1100 N は持ち上がらない', h.every((s) => !s.lift) && h[h.length - 1].f > 900);
  let s0 = runHill(0, 0.23, 0, 1, 0.01, false)[0]; check('活動 0 のつり合い：引き伸ばした筋では PE の力 = 腱の力（' + fmtN(s0.f, 0) + ' N）', s0.f > 50 && Math.abs(fP(s0.l) * FM06 - s0.f) < 0.01);
  reportSelfTest();
}

// ==================================================
// ここから下は「筋肉と運動の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（体育館と黒板：深い緑がかった石板の地、チョークの白、あたたかいオレンジ = 筋・力、空色 = 電気・はかった値）
const BGC = [20, 34, 32];                // 背景（黒板）
const INK = [240, 240, 230];             // 文字（チョークの白）
const ORGC = [255, 164, 84], SKYC = [122, 204, 246], GRNC = [150, 226, 150], REDC = [255, 116, 104], YELC = [250, 222, 120], VIOC = [200, 176, 250];
const OKC = [150, 226, 150], BADC = [255, 116, 104];
const DIMC = [156, 176, 168], PANEL = [27, 45, 42], LINEC = [72, 98, 92], FAINT = [42, 64, 60];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return (/^-0\.?0*$/.test(s) ? s.slice(1) : s).replace('-', '−'); }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function noteR(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(RIGHT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function boardBg() { background(...BGC); }
function toyNote(extra) { note('学習用の模型です。診断や健康の判断には使えません' + (extra ? '　' + extra : ''), 30, height - 14, DIMC, 12); }   // 左下の 1 行
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let len = Math.hypot(x2 - x1, y2 - y1); if (!(len > 0.5)) return;
  let ux = (x2 - x1) / len, uy = (y2 - y1) / len; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 古典的な 4 次のルンゲ–クッタ法（きざみ dt は固定）。f(t, y) は y と同じ長さの配列を返す
function rk4Step(f, t, y, dt) {
  let n = y.length, k1 = f(t, y), y2 = new Array(n), y3 = new Array(n), y4 = new Array(n), out = new Array(n);
  for (let i = 0; i < n; i++) y2[i] = y[i] + 0.5 * dt * k1[i];
  let k2 = f(t + 0.5 * dt, y2);
  for (let i = 0; i < n; i++) y3[i] = y[i] + 0.5 * dt * k2[i];
  let k3 = f(t + 0.5 * dt, y3);
  for (let i = 0; i < n; i++) y4[i] = y[i] + dt * k3[i];
  let k4 = f(t + dt, y4);
  for (let i = 0; i < n; i++) out[i] = y[i] + dt * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]) / 6;
  return out;
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), 0, 1) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), 0, 1) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {  // 枠、目盛り（xt, yt の値）、軸の名前（単位つき）
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  stroke(...FAINT);
  for (let v of xt || []) line(gX(g, v), g.y + 1, gX(g, v), g.y + g.h - 1);
  for (let v of yt || []) line(g.x + 1, gY(g, v), g.x + g.w - 1, gY(g, v));
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt || []) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt || []) text(+v.toPrecision(4), g.x - 5, gY(g, v));
  textAlign(RIGHT, BASELINE); fill(...DIMC); textSize(12);
  if (xl) text(xl, g.x + g.w, g.y + g.h + 32);
  textAlign(LEFT, BASELINE); if (yl) text(yl, g.x, g.y - 7);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。枠の外の x は描かない
  let pts = [];
  for (let i = 0; i < arr.length; i++) {
    let xv = xs ? xs[i] : i; if (!isFinite(arr[i]) || xv < g.x0 || xv > g.x1) continue;
    pts.push([gX(g, xv), gY(g, arr[i])]);
  }
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function drawFn(g, fn, col, sw, n) {    // 関数 fn(x) を n 点で描く
  let pts = []; n = n || Math.round(g.w);
  for (let i = 0; i <= n; i++) { let xv = g.x0 + (g.x1 - g.x0) * i / n, yv = fn(xv); if (isFinite(yv)) pts.push([gX(g, xv), gY(g, yv)]); }
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function drawStrip(g, arr, fs, tNow, col, sw) {   // 流れる波形：記録 arr（fs Hz、くり返し）の、時刻 tNow までの (g.x1 − g.x0) 秒を描く
  let span = g.x1 - g.x0, n = arr.length, pts = [], stepN = Math.max(1, Math.floor(span * fs / (g.w * 1.5)));
  let i1 = Math.floor(tNow * fs), i0 = i1 - Math.floor(span * fs);
  for (let i = i0; i <= i1; i += stepN) { let v = arr[((i % n) + n) % n]; pts.push([g.x + (i - i0) / (span * fs) * g.w, gY(g, v)]); }
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
  textAlign(LEFT, BASELINE);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
function valHash(a) {                  // 数の列を 1e-6 に丸めて作る整数のハッシュ（同じ種 → 同じ値、を確かめる）
  let h = 0x811c9dc5;
  for (let v of a) { let q = Math.round(v * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
// ---- 筋の力学の道具：長さ l は最適な長さを 1、速さ v は最大の短縮速度を 1（縮む向きが正）、力は等尺性の最大を 1 とした割合
const HILL_K = 0.25;                     // ★ ヒルの式の a/F0（曲線の曲がり方。小さいほど深く曲がる）
const ECC_MAX = 1.4;                     // ★ 伸ばされながら出せる力の上限（等尺性の何倍か）
function fL(l) { let z = (l - 1) / 0.45; return Math.exp(-z * z); }                            // 能動の力と長さ（l = 1 で最大）
function fP(l) { return l <= 1 ? 0 : (Math.exp(4 * (l - 1) / 0.6) - 1) / (Math.exp(4) - 1); }   // 受動の力（引き伸ばされた並列の弾性。l = 1.6 で 1）
function fV(v, k) {                      // 力と速さ。縮むとき：ヒルの双曲線 (F + a)(v + b) = (F0 + a)·b。伸びるとき：なめらかにつながる曲線（模型）
  k = k || HILL_K; if (v >= 0) return v >= 1 ? 0 : (1 - v) / (1 + v / k);
  let c = (ECC_MAX - 1) / (1 + 1 / k); return 1 + (ECC_MAX - 1) * (-v) / (-v + c);
}
function fVinv(f, k) {                   // 力の割合 → 速さ（fV の逆）
  k = k || HILL_K; if (f <= 0) return 1; if (f <= 1) return (1 - f) / (1 + f / k);
  let c = (ECC_MAX - 1) / (1 + 1 / k), g = Math.min(f, ECC_MAX - 0.02) - 1; return -c * g / (ECC_MAX - 1 - g);
}
function vBest(k) { return Math.sqrt(k * k + k) - k; }   // パワー F·v が最大になる速さ（ヒルの式から）
