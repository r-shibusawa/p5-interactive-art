// ============================================
// 11 なめらかな手の動き ─ 手を点から点へ動かすとき、道すじはほぼまっすぐで、速さは釣鐘形になる。
// この形は「躍度（加速度の変わる速さ）の 2 乗の合計を最小にする」と決めるだけで出てくる：x(s) = 10s³ − 15s⁴ + 6s⁵（s = t/T）
// 両端で速度も加速度も 0。最大の速さは平均の速さのちょうど 1.875 倍（15/8）。かかる時間 T がどう決まるかは別の話（シリーズ 52 のフィッツの法則）
// マウスを光っている円に入れて、もう一方の円まで一気に動かす → 自分の速さの形と、躍度最小の形を重ねて比べる
// ↑ ↓ 2 つの円の距離　D 合成した手の動き（自動）　0 記録を消す　S 画像を保存　HUD：学習用・医療用ではありません
// ============================================

const YC11 = 260, XM11 = 640, RC11 = 26; // 円の高さ、まん中、半径 [ピクセル]
const SMOOTH11 = 0.030;                  // ★ 記録をならす幅 [s]（ガウス関数の標準偏差）
const EDGE11 = 0.05;                     // 動きの始まりと終わり = 最大の速さの 5 % を横切る時刻
let dist11 = 640, demo11 = true, from11 = 0, armed11 = false, rec11 = [], moving11 = false, last11 = null, peaks11 = [], demoT11 = 0, demoN11 = 0, demoTr11 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  nextDemo11(); last11 = analyse11(demoTr11.pts); peaks11.push(last11.ratio);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function ends11() { return [[XM11 - dist11 / 2, YC11], [XM11 + dist11 / 2, YC11]]; }
function edgeFrac() { let q = (1 - Math.sqrt(1 - 4 * Math.sqrt(EDGE11 * 1.875 / 30))) / 2; return 1 - 2 * q; }   // 躍度最小の動きで、5 % を横切る区間が全体に占める割合
function analyse11(raw) {                // 記録 [[t, x, y], …] → 100 Hz にならして、速さの形・T・なめらかさを出す
  if (raw.length < 8) return null;
  let t0 = raw[0][0], t1 = raw[raw.length - 1][0], h = 0.01, n = Math.floor((t1 - t0) / h), X = [], Y = [], j = 0; if (n < 12) return null;
  for (let i = 0; i <= n; i++) { let t = t0 + i * h; while (j < raw.length - 2 && raw[j + 1][0] < t) j++; let u = clampv((t - raw[j][0]) / Math.max(1e-6, raw[j + 1][0] - raw[j][0]), 0, 1); X.push(raw[j][1] + u * (raw[j + 1][1] - raw[j][1])); Y.push(raw[j][2] + u * (raw[j + 1][2] - raw[j][2])); }
  let sm = (a) => a.map((v, i) => { let s = 0, w = 0; for (let k = -12; k <= 12; k++) { let g = Math.exp(-0.5 * (k * h / SMOOTH11) ** 2), q = clampv(i + k, 0, n); s += g * a[q]; w += g; } return s / w; });
  X = sm(X); Y = sm(Y); let dif = (a) => a.map((v, i) => (a[Math.min(n, i + 1)] - a[Math.max(0, i - 1)]) / (h * (Math.min(n, i + 1) - Math.max(0, i - 1))));
  let vx = dif(X), vy = dif(Y), sp = vx.map((v, i) => Math.hypot(v, vy[i])), pk = Math.max(...sp); if (!(pk > 1)) return null;
  let ip = sp.indexOf(pk), a = ip, b = ip; while (a > 0 && sp[a - 1] > EDGE11 * pk) a--; while (b < n && sp[b + 1] > EDGE11 * pk) b++;
  let ca = a > 0 ? a - 1 + (EDGE11 * pk - sp[a - 1]) / Math.max(1e-9, sp[a] - sp[a - 1]) : 0, cb = b < n ? b + (sp[b] - EDGE11 * pk) / Math.max(1e-9, sp[b] - sp[b + 1]) : n;   // 横切る時刻を直線で細かく
  let T = (cb - ca) * h / edgeFrac(), mid = (ca + cb) / 2 * h, D = Math.hypot(X[n] - X[0], Y[n] - Y[0]); if (!(T > 0.05) || !(D > 5)) return null;
  let jx = dif(dif(vx)), jy = dif(dif(vy)), J = 0; for (let i = a; i <= b; i++) J += (jx[i] * jx[i] + jy[i] * jy[i]) * h;
  let len = 0; for (let i = 1; i <= n; i++) len += Math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1]);
  return { X, Y, sp, h, T, D, t0: mid - T / 2, pk, ratio: pk / (D / T), cost: J * Math.pow(T, 5) / (D * D), sym: (ip * h - (mid - T / 2)) / T, straight: len / D };
}
function demoTrial11(seed, D, dir) {     // 合成した「手の動き」：躍度最小の動き + 途中の小さな修正 + ゆっくりしたずれ + 小さな雑音（種つき、100 Hz）
  rngPush(seed); let T = 0.62 + 0.25 * rnd(), under = 0.05 + 0.06 * rnd(), bow = 14 * randn(), T2 = 0.34, pts = [], x0 = XM11 - dir * D / 2, ph = 6 * rnd();
  for (let k = 0; k <= Math.round((T + 0.45) * 100); k++) {
    let t = k / 100 - 0.1, m = (1 - under) * mjPos(t / T) + under * mjPos((t - 0.72 * T) / T2), s = clampv(t / T, 0, 1);
    pts.push([k / 100, x0 + dir * D * m + 0.5 * Math.sin(40 * t + ph), YC11 + bow * 16 * s * s * (1 - s) * (1 - s) + 0.5 * Math.cos(37 * t + ph)]);
  }
  rngPop(); return { pts, dur: pts[pts.length - 1][0] };
}
function nextDemo11() { demoN11++; demoTr11 = demoTrial11(1000 + demoN11, dist11, demoN11 % 2 ? 1 : -1); demoT11 = -0.6; }
function finish11(pts) { let r = analyse11(pts); if (r && r.D > dist11 * 0.6) { last11 = r; peaks11.push(r.ratio); if (peaks11.length > 40) peaks11.shift(); } }

function draw() {
  boardBg();
  let e = ends11(), cx = mouseX, cy = mouseY, now = millis() / 1000;
  hudTitle('なめらかな手の動き：点から点へ動かすと、速さは釣鐘形になる', 'マウス 光っている円に入れてから、もう一方の円へ一気に動かす　↑↓ 距離 ' + dist11 + '　D 合成した手の動き ' + (demo11 ? 'ON' : 'OFF') + '　0 記録を消す　S 画像を保存');
  panelBox(60, 130, 1160, 250);
  if (demo11) {
    demoT11 += Math.min(deltaTime, 50) / 1000; let p = demoTr11.pts, i = clampv(Math.floor(demoT11 * 100), 0, p.length - 1); cx = p[i][1]; cy = p[i][2]; rec11 = p.slice(0, i + 1); from11 = demoN11 % 2 ? 0 : 1;
    if (demoT11 > demoTr11.dur + 0.3) { finish11(p); nextDemo11(); }
  } else track11(e, cx, cy, now);
  for (let k = 0; k < 2; k++) { let src = k === from11; stroke(...(src ? YELC : ORGC)); strokeWeight(3); if (src && !moving11) fill(YELC[0], YELC[1], YELC[2], 90); else noFill(); circle(e[k][0], e[k][1], RC11 * 2); }
  stroke(FAINT[0] + 30, FAINT[1] + 30, FAINT[2] + 30); strokeWeight(1); line(e[0][0] + RC11, YC11, e[1][0] - RC11, YC11);
  stroke(...SKYC); strokeWeight(2.5); polyline(rec11.map((p) => [p[1], p[2]])); noStroke(); fill(...SKYC); if (cy > 130 && cy < 380) circle(cx, cy, 15);
  note(demo11 ? '合成した手の動き（模型）。D でやめて、自分のマウスで試す' : moving11 ? '記録中…' : armed11 ? '用意ができた。もう一方の円へ！' : '光っている円にマウスを入れる', 76, 154, YELC, 14);
  if (last11) drawPlots11(last11);
  noteR('学習用・医療用ではありません', 1210, 154, DIMC, 13);
  toyNote(); drawSelfTest();
}
function track11(e, cx, cy, now) {       // 自分のマウス：円から出たら記録を始め、もう一方の円の中で止まったら終わり
  let inA = Math.hypot(cx - e[from11][0], cy - e[from11][1]) < RC11, inB = Math.hypot(cx - e[1 - from11][0], cy - e[1 - from11][1]) < RC11 * 1.4;
  rec11.push([now, cx, cy]);
  if (!moving11) { if (inA) { armed11 = true; while (rec11.length > 2 && rec11[0][0] < now - 0.15) rec11.shift(); } else if (armed11) moving11 = true; else rec11 = rec11.slice(-2); return; }
  let q = rec11.find((p) => p[0] > now - 0.12), still = q && Math.hypot(cx - q[1], cy - q[2]) < 3;
  if (inB && still) { finish11(rec11); from11 = 1 - from11; moving11 = false; armed11 = false; rec11 = []; }
  else if (now - rec11[0][0] > 4) { moving11 = false; armed11 = false; rec11 = []; }
}
function drawPlots11(r) {
  let v0 = r.D / r.T, g1 = { x: 80, y: 440, w: 330, h: 230, x0: -0.15, x1: 1.15, y0: 0, y1: 1.1 }, g2 = { x: 480, y: 440, w: 330, h: 230, x0: -0.15, x1: 1.15, y0: 0, y1: 2.6 }, xs = r.sp.map((v, i) => (i * r.h - r.t0) / r.T), ax = [(r.X[r.X.length - 1] - r.X[0]) / r.D, (r.Y[r.Y.length - 1] - r.Y[0]) / r.D];
  plotAxes(g1, '時間 s = t/T', '進んだ割合（空色 = 記録、オレンジ = 躍度最小）', [0, 0.25, 0.5, 0.75, 1], [0, 0.5, 1]);
  drawFn(g1, (s) => mjPos(s), ORGC, 2.5, 100); drawCurve(g1, r.X.map((v, i) => ((v - r.X[0]) * ax[0] + (r.Y[i] - r.Y[0]) * ax[1]) / r.D), SKYC, 2.5, xs);
  plotAxes(g2, '時間 s = t/T', '速さ ÷ 平均の速さ', [0, 0.25, 0.5, 0.75, 1], [0, 0.5, 1, 1.5, 2, 2.5]);
  drawFn(g2, (s) => mjVel(s), ORGC, 2.5, 100); drawCurve(g2, r.sp.map((v) => v / v0), SKYC, 2.5, xs); stroke(...DIMC); strokeWeight(1); line(g2.x, gY(g2, 1.875), g2.x + g2.w, gY(g2, 1.875)); note('1.875', g2.x + 6, gY(g2, 1.875) - 5, DIMC, 12);
  let x = 870; note('かかった時間 T = ' + fmtN(r.T, 2) + ' 秒　距離 ' + fmtN(r.D, 0) + ' ピクセル', x, 450, INK, 15);
  note('最大の速さ ÷ 平均 = ' + fmtN(r.ratio, 2) + '（躍度最小なら 1.875）', x, 478, SKYC, 15);
  note('山の位置 s = ' + fmtN(r.sym, 2) + '（左右対称なら 0.5）', x, 504, INK, 15); note('道のり ÷ 直線の距離 = ' + fmtN(r.straight, 2), x, 530, INK, 15);
  note('躍度の合計 ' + fmtN(r.cost, 0) + '（最小 720。がたつきで急に増える）', x, 556, INK, 15);
  let g3 = { x: 905, y: 600, w: 325, h: 70, x0: 0, x1: 40, y0: 1, y1: 3 }; plotAxes(g3, '', 'これまでの 最大 ÷ 平均', [], [1, 2, 3]); stroke(...ORGC); strokeWeight(1); line(g3.x, gY(g3, 1.875), g3.x + g3.w, gY(g3, 1.875)); noStroke(); fill(...SKYC); peaks11.forEach((v, i) => circle(gX(g3, i + 0.7), gY(g3, v), 7));
}

function keyPressed() {
  let old = dist11;
  if (key === UP_ARROW) dist11 = Math.min(960, dist11 + 80);
  if (key === DOWN_ARROW) dist11 = Math.max(160, dist11 - 80);
  if (key === 'd' || key === 'D') { demo11 = !demo11; rec11 = []; moving11 = false; armed11 = false; if (demo11) nextDemo11(); }
  if (old !== dist11) { rec11 = []; moving11 = false; armed11 = false; if (demo11) nextDemo11(); }
  if (key === '0') peaks11 = [];
  if (key === 's' || key === 'S') saveCanvas('minimum_jerk', 'png');
  return false;
}

// やってみよう
// 1. D で自分のマウスに切りかえて 10 回動かそう。「最大 ÷ 平均」は 1.875 の近くに集まる？
// 2. わざとゆっくり、慎重に動かすと、速さの形はどうなる？（山がいくつにも分かれる → 細かい修正）
// 3. ↓ で距離を短くしても、時間で割ってそろえた形は同じ？
// 4. ★ SMOOTH11 を 0.01 にすると、記録の形と「躍度の合計」はどう変わる？ ならすことの良い点と悪い点は？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  check('始まりと終わりで、速度も加速度も 0。位置は 0 と 1', [0, 1].every((s) => near(mjVel(s), 0, 1e-12) && near(mjAcc(s), 0, 1e-12)) && near(mjPos(0), 0, 1e-12) && near(mjPos(1), 1, 1e-12));
  let pk = 0, av = 0, n = 2000; for (let k = 0; k < n; k++) { let v = mjVel((k + 0.5) / n); av += v / n; } for (let k = 0; k <= n; k++) pk = Math.max(pk, mjVel(k / n));
  check('最大の速さ = 平均の 1.875 倍（' + fmtN(pk / av, 6) + '、1e-6 以内）', near(pk / av, 1.875, 1e-6));
  let sy = 0; for (let k = 0; k <= 100; k++) sy = Math.max(sy, Math.abs(mjVel(k / 100) - mjVel(1 - k / 100)), Math.abs(mjPos(k / 100) + mjPos(1 - k / 100) - 1)); check('速さの形は左右対称', sy < 1e-12);
  let cost = (c) => { let s = 0; for (let k = 0; k < n; k++) { let u = (k + 0.5) / n, h = 1e-3, w = (z) => Math.pow(z * (1 - z), 3) * (1 + z), d3 = (w(u + 2 * h) - 2 * w(u + h) + 2 * w(u - h) - w(u - 2 * h)) / (2 * h * h * h), j = mjJerk(u) + c * d3; s += j * j / n; } return s; }, c0 = cost(0);
  check('躍度の 2 乗の合計は 720 で、両端の条件を守ったまま形を変えると必ず増える', near(c0, 720, 0.01) && cost(0.5) > c0 + 0.1 && cost(-0.5) > c0 + 0.1);
  let pts = []; for (let k = 0; k <= 110; k++) pts.push([k / 100, 100 + 500 * mjPos((k / 100 - 0.15) / 0.8), 300]); let r = analyse11(pts);
  check('記録の解析：躍度最小の動きを入れると T = 0.8 秒（ならすので少し長めに出る：' + fmtN(r.T, 3) + '）、比 1.875（' + fmtN(r.ratio, 3) + '）', near(r.T, 0.8, 0.035) && near(r.ratio, 1.875, 0.05) && near(r.sym, 0.5, 0.02));
  let d = analyse11(demoTrial11(1001, 640, 1).pts); check('合成した手の動き：比は 1.5〜2.4 の中。躍度の合計は最小の動きより大きい', d && d.ratio > 1.5 && d.ratio < 2.4 && d.cost > r.cost);
  check('同じ種 → 同じ動き', valHash(demoTrial11(5, 640, 1).pts.map((p) => p[1])) === valHash(demoTrial11(5, 640, 1).pts.map((p) => p[1])) && valHash(demoTrial11(5, 640, 1).pts.map((p) => p[1])) !== valHash(demoTrial11(6, 640, 1).pts.map((p) => p[1])));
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
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ信号をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー法）
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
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
// ---- 躍度最小の軌道：0 → 1 へ、時間 s = t/T（0〜1）で。両端で速度も加速度も 0
function mjPos(s) { s = clampv(s, 0, 1); return s * s * s * (10 - 15 * s + 6 * s * s); }
function mjVel(s) { s = clampv(s, 0, 1); return 30 * s * s * (1 - s) * (1 - s); }            // s での微分（平均が 1、最大 1.875）
function mjAcc(s) { s = clampv(s, 0, 1); return 60 * s * (1 - s) * (1 - 2 * s); }
function mjJerk(s) { s = clampv(s, 0, 1); return 60 * (1 - 6 * s + 6 * s * s); }
