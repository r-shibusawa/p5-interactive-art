// ============================================
// 10 伸張反射とふるえ ─ 筋が急に伸ばされると、脊髄を通る反射がその筋を縮める。伸びをもどそうとする「負のフィードバック」。
// ただし、信号が脊髄まで行って帰るのに時間がかかる（遅れ D）。強く効かせすぎると、もどす力がタイミングを外して、ふるえになる。
// 模型：I·θ'' + b·θ' + k·θ = −Gs·tanh(G·θ(t − D)/Gs)。G = 反射の強さ、Gs = 反射が出せるトルクの上限。RK4、dt = 1 ms（遅れの途中の値は直線でつなぐ）
// 境目のゲイン：s = iω を入れた式 k − I·ω² + i·b·ω + G·e^(−iωD) = 0 から計算できる（フィードバックと遅れはシリーズ 20・51）
// ↑ ↓ 反射の強さ G　← → 遅れ D　スペース／クリック たたく　0 もとにもどす　S 画像を保存
// ============================================

const IN10 = 0.003, B10 = 0.04, K10 = 1.5;   // ★ 手の回りにくさ [kg·m²]、ねばり [N·m·s/rad]、ばね [N·m/rad]
const GSAT10 = 1.2, DT10 = 0.001;        // 反射のトルクの上限 [N·m]、きざみ [s]
let gain10 = 0.8, dms10 = 30, st10 = null, hist10 = [], acc10 = 0, tTap10 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  st10 = newLoop(); tap10();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function newLoop() { return { y: [0, 0], buf: new Float64Array(256), n: 0 }; }   // buf = 過去の角度（1 ms ごと、256 ms ぶん）
function past10(s, back) { return s.buf[(s.n - back + 2560000) & 255]; }          // back ミリ秒前の角度
function loopStep(s, G, D, ext) {        // 1 ms 進める。D は整数のミリ秒（2 以上）
  s.buf[s.n & 255] = s.y[0]; let d0 = past10(s, D), d1 = past10(s, D - 1);         // θ(t − D) と、1 ms あとの θ(t + dt − D)
  s.y = rk4Step((t, q) => { let d = d0 + (d1 - d0) * t / DT10; return [q[1], (ext - GSAT10 * Math.tanh(G * d / GSAT10) - B10 * q[1] - K10 * q[0]) / IN10]; }, 0, s.y, DT10);
  s.n = (s.n + 1) % 2560000; return s;
}
function critical10(D) {                 // 遅れ D [s] の境目：{ w: 角周波数, G: ゲイン }。角度の条件 arg(b·ω·i + I·ω² − k の向き) = ω·D を二分法で解く
  let a = 1e-3, b = Math.PI / D; for (let k = 0; k < 70; k++) { let m = (a + b) / 2; if (Math.atan2(B10 * m, IN10 * m * m - K10) - m * D > 0) a = m; else b = m; }
  let I2 = IN10 * a * a - K10; return { w: a, G: Math.hypot(I2, B10 * a) };
}
function tap10() { st10.y = [st10.y[0], st10.y[1] + 9]; tTap10 = millis(); }

function draw() {
  boardBg();
  acc10 += Math.min(deltaTime, 50) / 1000 * 0.5;                                            // 半分の速さで見せる
  while (acc10 >= DT10) { loopStep(st10, gain10, dms10, 0); acc10 -= DT10; if (st10.n % 4 === 0) { hist10.push([st10.y[0], past10(st10, dms10)]); if (hist10.length > 750) hist10.shift(); } }
  if (millis() - tTap10 > 6000) tap10();
  let c = critical10(dms10 / 1000), ratio = gain10 / c.G, amp = 0; for (let h of hist10.slice(-200)) amp = Math.max(amp, Math.abs(h[0]));
  hudTitle('伸張反射とふるえ：遅れのあるフィードバックは、強すぎると振動する', '↑↓ 反射の強さ G = ' + fmtN(gain10, 2) + ' N·m/rad　← → 遅れ D = ' + dms10 + ' ms　スペース／クリック たたく　0 もとにもどす　S 画像を保存　（半分の速さ）');
  // ---- 左：手の絵と、反射の道
  let cx = 200, cy = 300, th = clampv(st10.y[0], -1, 1), L = 190, hx = cx + L * Math.cos(th), hy = cy + L * Math.sin(th), pd = clampv(past10(st10, dms10), -1, 1);
  stroke(70, 96, 90); strokeWeight(40); line(60, cy, cx, cy); strokeWeight(34); line(cx, cy, hx, hy); stroke(...INK); strokeWeight(4); line(60, cy, cx, cy); line(cx, cy, hx, hy); for (let k = -1; k <= 1; k++) { let q = th + k * 0.09; stroke(70, 96, 90); strokeWeight(11); line(hx, hy, hx + 62 * Math.cos(q), hy + 62 * Math.sin(q)); } noStroke(); fill(...INK); circle(cx, cy, 18);
  let f = -GSAT10 * Math.tanh(gain10 * pd / GSAT10); stroke(...ORGC); strokeWeight(5); if (Math.abs(f) > 0.03) arrowLine(cx + 110, cy + (f > 0 ? -70 : 70), cx + 110, cy + (f > 0 ? -70 : 70) + f * 60, 11);
  note('反射が押しもどす向き', cx + 126, cy - 84, ORGC, 13);
  note('いまの角度 ' + fmtN(st10.y[0] * 57.2958, 1) + '°', 60, 150, SKYC, 15); note('脊髄が見ている角度（' + dms10 + ' ms 前）' + fmtN(past10(st10, dms10) * 57.2958, 1) + '°', 60, 174, VIOC, 15);
  noteC('筋のセンサ → 脊髄 → 筋', 200, 420, DIMC, 13);
  // ---- 左下：時間変化
  let g = { x: 80, y: 480, w: 600, h: 190, x0: -3, x1: 0, y0: -60, y1: 60 }; plotAxes(g, '時間 [s]（右が今）', '角度 [°]（空色 = いま、紫 = 遅れて届く角度）', [-3, -2, -1, 0], [-60, -30, 0, 30, 60]);
  for (let [k, col, sw] of [[1, VIOC, 1.5], [0, SKYC, 2.5]]) { stroke(...col); strokeWeight(sw); polyline(hist10.map((h, i) => [gX(g, (i - hist10.length) * 0.004), gY(g, h[k] * 57.2958)])); }
  // ---- 右：安定の地図
  let g2 = { x: 780, y: 150, w: 450, h: 330, x0: 10, x1: 80, y0: 0, y1: 4.5 };
  plotAxes(g2, '遅れ D [ms]', '反射の強さ G [N·m/rad]', [10, 20, 30, 40, 50, 60, 70, 80], [0, 1, 2, 3, 4]);
  let pts = []; for (let d = 10; d <= 80; d += 2) pts.push([gX(g2, d), gY(g2, critical10(d / 1000).G)]);
  noStroke(); fill(REDC[0], REDC[1], REDC[2], 45); beginShape(); vertex(g2.x + g2.w, g2.y); vertex(pts[0][0], g2.y); for (let p of pts) vertex(p[0], p[1]); endShape(CLOSE);
  stroke(...REDC); strokeWeight(3); polyline(pts); note('ふるえる（振動がつづく）', g2.x + 190, g2.y + 90, REDC, 16); note('おさまる', g2.x + 40, g2.y + g2.h - 30, GRNC, 16);
  noStroke(); fill(...YELC); circle(gX(g2, dms10), gY(g2, gain10), 14);
  let x = 780; note('境目のゲイン（計算）' + fmtN(c.G, 2) + '　いまは境目の ' + fmtN(ratio, 2) + ' 倍', x, 550, INK, 16);
  note(ratio < 0.95 ? '→ たたいても、ゆれはおさまる' : ratio > 1.05 ? '→ ふるえがつづく（反射の力に上限があるので、大きさは一定で止まる）' : '→ ちょうど境目', x, 578, ratio < 0.95 ? GRNC : ratio > 1.05 ? REDC : YELC, 15);
  note('境目での振動の周波数（計算）' + fmtN(c.w / 2 / Math.PI, 1) + ' Hz　いまのゆれの大きさ ' + fmtN(amp * 57.2958, 1) + '°', x, 606, INK, 15);
  note('遅れが長いほど、弱い反射でもふるえ始める', x, 640, DIMC, 13); note('遅れたループ 1 つだけの模型。本物のふるえの原因はいろいろで、', x, 660, DIMC, 13); note('これで病気は説明できない', x, 680, DIMC, 13);
  toyNote(); drawSelfTest();
}

function mousePressed() { tap10(); }
function keyPressed() {
  if (key === UP_ARROW) gain10 = Math.min(4.4, +(gain10 + 0.1).toFixed(2));
  if (key === DOWN_ARROW) gain10 = Math.max(0, +(gain10 - 0.1).toFixed(2));
  if (key === RIGHT_ARROW) dms10 = Math.min(80, dms10 + 5);
  if (key === LEFT_ARROW) dms10 = Math.max(10, dms10 - 5);
  if (key === ' ') tap10();
  if (key === '0') { gain10 = 0.8; dms10 = 30; st10 = newLoop(); hist10 = []; tap10(); }
  if (key === 's' || key === 'S') saveCanvas('stretch_reflex', 'png');
  return false;
}

// やってみよう
// 1. ↑ で G を上げていこう。ふるえがつづき始める G は、赤い線（計算した境目）と合う？
// 2. G はそのままで → を押し、遅れだけを長くしよう。何 ms でふるえ始める？
// 3. ふるえているとき、紫（遅れて届く角度）は空色の波のどこに来ている？ 「もどす力」が「押す力」になる瞬間をさがそう
// 4. ★ B10（ねばり）を 2 倍にすると、赤い線は上がる？ 下がる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let run = (G, D, n) => { let s = newLoop(); s.y = [0.01, 0]; let a = []; for (let k = 0; k < n; k++) { loopStep(s, G, D, 0); a.push(s.y[0]); } return a; };
  let mx = (a, i, j) => { let m = 0; for (let k = i; k < j; k++) m = Math.max(m, Math.abs(a[k])); return m; };
  let ok = true; for (let d of [20, 40, 80]) { let c = critical10(d / 1000), re = K10 - IN10 * c.w * c.w + c.G * Math.cos(c.w * d / 1000), im = B10 * c.w - c.G * Math.sin(c.w * d / 1000); if (Math.hypot(re, im) > 1e-9 || !(c.w > 1)) ok = false; }
  check('境目のゲインと周波数は、特性方程式を満たす（遅れ 20・40・80 ms、1e-9 以内）', ok);
  let c = critical10(0.03), lo = run(0.6 * c.G, 30, 4000), hi = run(1.4 * c.G, 30, 6000);
  check('境目の 0.6 倍：ゆれはおさまる（4 秒で 1/100 以下）', mx(lo, 3500, 4000) < 1e-4 && mx(lo, 0, 100) > 0.005);
  check('境目の 1.4 倍：ゆれは大きくなって、つづく', mx(hi, 5000, 6000) > 10 * 0.01 && mx(hi, 5000, 5500) > 0.8 * mx(hi, 4000, 4500));
  let edge = run(1.03 * c.G, 30, 5000), z = []; for (let k = 2000; k < 4999; k++) if (edge[k] <= 0 && edge[k + 1] > 0) z.push(k); let fr = 1000 * (z.length - 1) / (z[z.length - 1] - z[0]);
  check('境目の近くでの振動の周波数 ' + fmtN(fr, 2) + ' Hz ≒ 計算 ' + fmtN(c.w / 2 / Math.PI, 2) + ' Hz（5 % 以内）', z.length > 5 && Math.abs(fr / (c.w / 2 / Math.PI) - 1) < 0.05);
  let dec = true; for (let d = 12; d <= 80; d += 2) if (!(critical10(d / 1000).G < critical10((d - 2) / 1000).G)) dec = false;
  check('遅れが長いほど、境目のゲインは低い（10〜80 ms）', dec);
  let no = run(0, 30, 3000); check('反射がなければ（G = 0）、ばねとねばりだけでおさまる', mx(no, 2500, 3000) < 1e-4);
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
