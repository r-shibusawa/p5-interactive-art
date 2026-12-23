// ============================================
// 09 向かい合う筋と硬さ ─ 関節には、曲げる筋と伸ばす筋が向かい合って付いている。筋は引くことしかできないので、2 つで 1 組。
// 活動した筋はばねのようにふるまい（伸ばされるほど強く引く）、活動が強いほど硬い：F = u·(F0 + K·伸び)
// トルクの和が 0 の角度 θ0 = (u1 − u2)/(u1 + u2)·F0/(K·r) は「比」だけで決まり、硬さ (u1 + u2)·K·r² は「和」で決まる。
// だから、比を同じにして両方を強めると（同時収縮）、角度は変わらずに硬さだけが上がる。
// 運動方程式 I·θ'' = トルク − b·θ' を RK4（dt = 1 ms）で解く。水平面の動きとして重力は考えない
// ↑ ↓ 同時収縮の強さ　← → 角度（2 つの筋の比）　スペース／クリック 外から押す　H 押しつづける　S 画像を保存
// ============================================

const F009 = 1000, KM09 = 40000, RM09 = 0.04;   // ★ 活動 1 のときの筋の力 [N]、筋の硬さ [N/m]、筋のうで [m]
const IN09 = 0.08;                       // 前腕の回りにくさ（慣性モーメント）[kg·m²]
const DT09 = 0.001, PUSH09 = 6, PT09 = 0.08;     // きざみ [s]、★ 押すトルク [N·m]、押す時間 [s]
const LOW09 = 0.15;                      // くらべる相手（ゆるめた状態）の同時収縮
let co09 = 0.8, ratio09 = 0.2, arms09 = [], hold09 = false, tPush09 = -9, clock09 = 0, hist09 = [], acc09 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  arms09 = [LOW09, co09].map((c) => [eqAngle(c, ratio09), 0]);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function acts09(c, q) { return [c * (1 + q) / 2, c * (1 - q) / 2]; }     // 同時収縮 c（和）と比 q → 曲げる筋 u1、伸ばす筋 u2
function mF09(u, stretchM) { return Math.max(0, u * (F009 + KM09 * stretchM)); }   // 筋の力 [N]。筋は押せないので 0 以上
function jointTq(th, c, q) { let [u1, u2] = acts09(c, q); return RM09 * (mF09(u1, -RM09 * th) - mF09(u2, RM09 * th)); }   // 曲げる向きを正 [N·m]
function eqAngle(c, q) { let [u1, u2] = acts09(c, q); return (u1 - u2) / (u1 + u2) * F009 / (KM09 * RM09); }             // つり合う角度 [rad]
function stiffOf(c) { return c * KM09 * RM09 * RM09; }                   // 関節の硬さ [N·m/rad]
function damp09(c) { return 0.1 + 1.2 * c; }                             // ねばり [N·m·s/rad]（活動した筋ほど大きい、とした）
function stepArm(y, c, q, ext) { return rk4Step((t, s) => [s[1], (jointTq(s[0], c, q) - damp09(c) * s[1] + ext) / IN09], 0, y, DT09); }
function push09() { tPush09 = clock09; }

function draw() {
  boardBg();
  acc09 += Math.min(deltaTime, 50) / 1000;
  while (acc09 >= DT09) {
    let ext = hold09 ? -PUSH09 * 0.4 : clock09 - tPush09 < PT09 ? -PUSH09 : 0;
    arms09 = arms09.map((y, i) => stepArm(y, i === 0 ? LOW09 : co09, ratio09, ext)); clock09 += DT09; acc09 -= DT09;
    if (Math.round(clock09 / DT09) % 5 === 0) { hist09.push([clock09, arms09[0][0], arms09[1][0], ext]); if (hist09.length > 600) hist09.shift(); }
  }
  if (!hold09 && clock09 - tPush09 > 3) push09();                                         // 3 秒ごとに自動で押す
  let u = acts09(co09, ratio09), deg = 180 / Math.PI, e0 = eqAngle(co09, ratio09);
  hudTitle('向かい合う筋と硬さ：両方を強めると、角度は同じまま、関節が硬くなる', '↑↓ 同時収縮の強さ ' + fmtN(co09 * 100, 0) + ' %　← → 2 つの筋の比（角度）　スペース／クリック 外から押す　H 押しつづける ' + (hold09 ? 'ON' : 'OFF') + '　S 画像を保存');
  drawArm09(190, 'ゆるめた関節（同時収縮 ' + LOW09 * 100 + ' %）', arms09[0][0], LOW09, SKYC); drawArm09(530, 'いまの設定（' + fmtN(co09 * 100, 0) + ' %）', arms09[1][0], co09, ORGC);
  // ---- 左下：角度の時間変化
  let t1 = clock09, g = { x: 80, y: 480, w: 620, h: 190, x0: -3, x1: 0, y0: -40, y1: 60 };
  plotAxes(g, '時間 [s]（右が今）', '関節の角度 [°]（空色 = ゆるめた、オレンジ = いまの設定、黄 = つり合いの角度）', [-3, -2, -1, 0], [-40, -20, 0, 20, 40, 60]);
  stroke(...YELC); strokeWeight(1); line(g.x, gY(g, e0 * deg), g.x + g.w, gY(g, e0 * deg));
  for (let [k, c] of [[1, SKYC], [2, ORGC]]) { let p = hist09.filter((h) => h[0] > t1 - 3).map((h) => [gX(g, h[0] - t1), gY(g, h[k] * deg)]); stroke(...c); strokeWeight(2.5); polyline(p); }
  noStroke(); fill(REDC[0], REDC[1], REDC[2], 150); for (let h of hist09) if (h[3] !== 0 && h[0] > t1 - 3) rect(gX(g, h[0] - t1), g.y + g.h - 6, 2, 6);
  note('赤 = 押している間', 80, 712, REDC, 13);
  // ---- 右上：トルクと角度
  let g2 = { x: 800, y: 150, w: 430, h: 270, x0: -30, x1: 30, y0: -40, y1: 40 };
  plotAxes(g2, '関節の角度 [°]（右 = 曲げる）', 'トルク [N·m]（緑 = 曲げる筋、紫 = 伸ばす筋、オレンジ = 和）', [-30, -15, 0, 15, 30], [-40, -20, 0, 20, 40]);
  drawFn(g2, (a) => RM09 * mF09(u[0], -RM09 * a / deg), GRNC, 2, 60); drawFn(g2, (a) => -RM09 * mF09(u[1], RM09 * a / deg), VIOC, 2, 60);
  drawFn(g2, (a) => jointTq(a / deg, LOW09, ratio09), SKYC, 2, 60); drawFn(g2, (a) => jointTq(a / deg, co09, ratio09), ORGC, 3, 60);
  stroke(...DIMC); strokeWeight(1); line(g2.x, gY(g2, 0), g2.x + g2.w, gY(g2, 0)); noStroke(); fill(...YELC); circle(gX(g2, e0 * deg), gY(g2, 0), 12);
  note('和が 0 の角度（黄色の点）は、空色もオレンジも同じ。傾き = 硬さがちがう', 800, 482, DIMC, 13);
  let x = 800; note('曲げる筋 u1 = ' + fmtN(u[0], 2) + '　伸ばす筋 u2 = ' + fmtN(u[1], 2), x, 520, INK, 15);
  note('つり合いの角度 ' + fmtN(e0 * deg, 1) + '°（比 (u1 − u2)/(u1 + u2) = ' + fmtN(ratio09, 1) + ' だけで決まる）', x, 548, YELC, 15);
  note('硬さ ' + fmtN(stiffOf(co09), 1) + ' N·m/rad（ゆるめた関節 ' + fmtN(stiffOf(LOW09), 1) + '）', x, 576, ORGC, 15);
  note('ゆれの速さ 約 ' + fmtN(Math.sqrt(stiffOf(co09) / IN09) / 2 / Math.PI, 1) + ' Hz（ゆるめた関節 ' + fmtN(Math.sqrt(stiffOf(LOW09) / IN09) / 2 / Math.PI, 1) + ' Hz）', x, 604, INK, 15);
  note('硬くする代わりに、2 つの筋が力を出しつづけるので疲れる。', x, 646, DIMC, 13); note('重力や荷物がかかると、硬さで角度も変わる（この模型は水平面）', x, 666, DIMC, 13);
  toyNote(); drawSelfTest();
}
function drawArm09(cx, nm, th, c, col) { // 上から見た腕：上腕は下から、前腕は上へ。右に傾く = 曲げる
  let cy = 330, L = 165, a = th, dx = Math.sin(a), dy = -Math.cos(a), u = acts09(c, ratio09);
  noteC(nm, cx, 138, col, 15);
  stroke(70, 96, 90); strokeWeight(34); line(cx, cy + 95, cx, cy); strokeWeight(26); line(cx, cy, cx + L * dx, cy + L * dy);
  for (let s of [1, -1]) { let v = s > 0 ? u[0] : u[1], px = cx + s * 24 * Math.cos(a) + 46 * dx, py = cy + s * 24 * Math.sin(a) + 46 * dy; stroke(120 + 135 * v * 2, 90 + 60 * v * 2, 80); strokeWeight(4 + 26 * v); line(cx + s * 26, cy + 90, cx + s * 27, cy); line(cx + s * 27, cy, px, py); }
  stroke(...INK); strokeWeight(4); line(cx, cy + 95, cx, cy); line(cx, cy, cx + L * dx, cy + L * dy); noStroke(); fill(...INK); circle(cx, cy, 20); circle(cx + L * dx, cy + L * dy, 26);
  let on = hold09 || clock09 - tPush09 < PT09 + 0.12; if (on) { stroke(...REDC); strokeWeight(5); arrowLine(cx + L * dx + 80, cy + L * dy, cx + L * dx + 20, cy + L * dy, 14); }
  noteC('伸ばす筋', cx - 78, cy + 60, VIOC, 12); noteC('曲げる筋', cx + 78, cy + 60, GRNC, 12);
}

function mousePressed() { push09(); }
function keyPressed() {
  if (key === UP_ARROW) co09 = Math.min(1, +(co09 + 0.05).toFixed(2));
  if (key === DOWN_ARROW) co09 = Math.max(0.1, +(co09 - 0.05).toFixed(2));
  if (key === RIGHT_ARROW) ratio09 = Math.min(0.6, +(ratio09 + 0.1).toFixed(1));
  if (key === LEFT_ARROW) ratio09 = Math.max(-0.6, +(ratio09 - 0.1).toFixed(1));
  if (key === ' ') push09();
  if (key === 'h' || key === 'H') hold09 = !hold09;
  if (key === 's' || key === 'S') saveCanvas('antagonist_stiffness', 'png');
  return false;
}

// やってみよう
// 1. ↑↓ で同時収縮を変えて押してみよう。動く量と、もどる速さはどう変わる？ つり合いの角度は？
// 2. ← → で角度を変えると、硬さは変わる？（この模型では変わらない。右の数字で確かめる）
// 3. H で押しつづけると、どれだけ曲がったままになる？ 押すトルク ÷ 硬さ と比べよう
// 4. 両方の筋に「同じ量」を足すと（u1 + 0.1、u2 + 0.1）、比が変わる。角度はどちらへ動く？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let settle = (c, q, ext, n) => { let y = [0, 0]; for (let k = 0; k < n; k++) y = stepArm(y, c, q, ext); return y; };
  let es = [0.2, 0.5, 1].map((c) => settle(c, 0.3, 0, 12000)[0]);
  check('同時収縮を 20・50・100 % にしても、落ちつく角度は同じ（' + fmtN(es[0] * 180 / Math.PI, 3) + '°、差 1e-6 以内）', es.every((v) => near(v, es[0], 1e-6)) && near(es[0], 0.3 * F009 / (KM09 * RM09), 1e-6) && es[0] > 0.1);
  let st = [0.2, 0.5, 1].map((c) => -(jointTq(es[0] + 1e-5, c, 0.3) - jointTq(es[0] - 1e-5, c, 0.3)) / 2e-5);
  check('硬さ（トルクの傾き）= (u1 + u2)·K·r²。同時収縮とともに上がる（' + st.map((v) => fmtN(v, 1)).join(' < ') + ' N·m/rad）', st[0] < st[1] && st[1] < st[2] && [0.2, 0.5, 1].every((c, i) => near(st[i], stiffOf(c), 1e-5)));
  let d = settle(0.5, 0, 1, 12000)[0]; check('1 N·m で押しつづけたときの曲がり = トルク ÷ 硬さ（' + fmtN(d * 180 / Math.PI, 2) + '°）', near(d, 1 / stiffOf(0.5), 1e-6));
  let dev = (c) => { let y = [0, 0], m = 0; for (let k = 0; k < 600; k++) { y = stepArm(y, c, 0, k < 80 ? -PUSH09 : 0); m = Math.max(m, Math.abs(y[0])); } return m; }, a = dev(0.15), b = dev(1);
  check('同じ押し方でも、硬い関節は動きが小さい（' + fmtN(a * 57.2958, 0) + '° → ' + fmtN(b * 57.2958, 0) + '°）', b < 0.6 * a && b > 0.01);
  let u = acts09(0.5, 0.3), v = [u[0] + 0.1, u[1] + 0.1], q2 = (v[0] - v[1]) / (v[0] + v[1]); check('両方に同じ量を足すと、比が変わるので角度は 0 に近づく（「比を同じに」が条件）', eqAngle(0.7, q2) < eqAngle(0.5, 0.3) - 0.01 && eqAngle(0.7, q2) > 0);
  check('筋は押せない：どんなに縮めても力は 0 以上', mF09(0.5, -1) === 0 && mF09(0.5, 0) === 0.5 * F009);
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
