// ============================================
// 00 運動単位 ─ 1 個の運動ニューロンと、それが動かす筋線維の集まり。力も筋電図も、この「組」が最小の単位になる。
// ニューロンが 1 回発火すると、軸索を伝わって全部の線維に届き、①小さな電気の波（MUAP）が 1 個、②小さな収縮（単収縮）が 1 回起きる。
// MUAP は、線維 1 本ずつの電位を「少しずつ時刻をずらして」足したもの。単収縮は f(t) = P·(t/T)·e^(1 − t/T)（2 次の臨界減衰の模型）
// 本物は 0.3 秒で終わるので、20 倍ゆっくり見せる。信号はすべて合成した模型
// スペース／クリック 発火　↑ ↓ 線維の数　F 速い単位 ⇔ 遅い単位　← → ゆっくりの倍率　S 画像を保存
// ============================================

const AXON00 = 0.6, VAX00 = 50;          // ★ 軸索の長さ [m]（ひじを曲げる筋まで）、伝わる速さ [m/s]
const SYN00 = 0.001;                     // 神経から筋へ渡す時間 [s]
const MID00 = 0.007;                     // 波が線維の上を進み、電極の下を通るまで [s]
const SPREAD00 = 0.0008;                 // ★ 線維ごとの到着時刻のばらつき [s]（標準偏差）
const FIBAMP00 = 0.0025, FIBW00 = 0.0018;   // 線維 1 本の電位の高さ [mV]（皮膚の上で見た大きさ）、幅 [s]
const FIBF00 = 0.2;                      // ★ 線維 1 本の単収縮の力 [mN]
const TYPES00 = [{ nm: '遅い単位', tc: 0.090 }, { nm: '速い単位', tc: 0.035 }];
let nFib00 = 200, type00 = 0, slow00 = 20, tFire00 = 0, delays00 = [], table00 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  rebuild00();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function arrive00() { return AXON00 / VAX00 + SYN00; }                                  // 発火から線維に届くまで [s]
function fibDelays00(n) { rngPush(100); let a = []; for (let i = 0; i < n; i++) a.push(SPREAD00 * randn()); rngPop(); return a; }
function fibPot00(t) { let z = t / FIBW00; return -FIBAMP00 * z * Math.exp(0.5 - 0.5 * z * z); }   // 線維 1 本の電位 [mV]
function muap00(t, ds) { let s = 0; for (let d of ds) s += fibPot00(t - arrive00() - MID00 - d); return s; }   // 足し合わせ（t = 発火からの秒）
function force00(t, n, tc) { return twitchF(t - arrive00(), n * FIBF00, tc); }           // 単位の力 [mN]
function rebuild00() {
  delays00 = fibDelays00(nFib00); table00 = [];
  for (let k = 0; k <= 200; k++) table00.push(muap00(k * 0.0002, delays00));             // 0〜40 ms を 0.2 ms きざみで
}
function fire00() { tFire00 = millis(); }

function draw() {
  boardBg();
  let tc = TYPES00[type00].tc, tv = (millis() - tFire00) / 1000 / slow00;                  // 発火からの、模型の中の時間 [s]
  if (tv > 0.36) { fire00(); tv = 0; }                                                     // 自動でくり返す
  hudTitle('運動単位：1 個のニューロンの 1 回の発火 → 電気の波 1 個と、小さな収縮 1 回', 'スペース／クリック 発火　↑↓ 線維の数 = ' + nFib00 + ' 本　F ' + TYPES00[type00].nm + '（山まで ' + fmtN(tc * 1000, 0) + ' ms）　← → ' + slow00 + ' 倍ゆっくり　S 画像を保存');
  drawUnit00(tv, tc);
  // ---- 右上：MUAP
  let pk = 1e-9; for (let v of table00) pk = Math.max(pk, Math.abs(v));
  let top = Math.max(0.2, Math.ceil(pk * 1.1 / 0.2) * 0.2), g = { x: 800, y: 140, w: 430, h: 210, x0: 0, x1: 40, y0: -top, y1: top };
  plotAxes(g, '発火からの時間 [ms]', '電気の波 MUAP [mV]（皮膚の上で）', [0, 10, 20, 30, 40], [-top, 0, top]);
  stroke(SKYC[0], SKYC[1], SKYC[2], 70); strokeWeight(1.5); polyline(table00.map((v, k) => [gX(g, k * 0.2), gY(g, v)]));
  stroke(...SKYC); strokeWeight(3); polyline(table00.filter((v, k) => k * 0.0002 <= tv).map((v, k) => [gX(g, k * 0.2), gY(g, v)]));
  // ---- 右下：単収縮
  let fm = 100 * Math.ceil(nFib00 * FIBF00 * 1.1 / 100), g2 = { x: 800, y: 440, w: 430, h: 230, x0: 0, x1: 350, y0: 0, y1: fm };
  plotAxes(g2, '発火からの時間 [ms]', '力（単収縮）[mN]', [0, 50, 100, 150, 200, 250, 300, 350], [0, fm / 2, fm]);
  drawFn(g2, (x) => force00(x / 1000, nFib00, tc), [ORGC[0], ORGC[1], ORGC[2], 70], 1.5);
  let pts = []; for (let x = 0; x <= Math.min(350, tv * 1000); x += 1) pts.push([gX(g2, x), gY(g2, force00(x / 1000, nFib00, tc))]);
  stroke(...ORGC); strokeWeight(3); polyline(pts);
  let xp = (arrive00() + tc) * 1000; stroke(...YELC); strokeWeight(1); line(gX(g2, xp), g2.y, gX(g2, xp), g2.y + g2.h);
  note('山 ' + fmtN(nFib00 * FIBF00, 0) + ' mN（' + fmtN(xp, 0) + ' ms）', gX(g2, xp) + 6, g2.y + 18, YELC, 13);
  note('MUAP の高さ ' + fmtN(pk, 2) + ' mV。電気の波は 10 ms ほどで終わり、', 800, 724, DIMC, 13); note('力はそのあとでゆっくり来る', 800, 743, DIMC, 13);
  note('いま ' + fmtN(Math.max(0, tv) * 1000, 0) + ' ms', 60, 130, YELC, 18);
  toyNote(); drawSelfTest();
}

function drawUnit00(tv, tc) {            // 模式図：細胞体 → 軸索 → 枝 → 線維
  let sx = 120, sy = 400, bx = 400, fx0 = 500, fx1 = 740, nd = Math.round(map(nFib00, 50, 400, 5, 17)), dy = 460 / 17;
  let frac = clampv(tv * VAX00 / AXON00, 0, 1), arr = arrive00(), act = clampv(force00(tv, 1, tc) / FIBF00, 0, 1), glow = Math.exp(-Math.pow(tv / 0.002, 2));
  stroke(...DIMC); strokeWeight(3); line(sx, sy, bx, sy);
  for (let k = 0; k < 7; k++) { let a = Math.PI * (0.55 + 0.9 * k / 6); line(sx, sy, sx + 62 * Math.cos(a), sy + 62 * Math.sin(a)); }   // 樹状突起
  for (let i = 0; i < nd; i++) {
    let y = sy + (i - (nd - 1) / 2) * dy; stroke(...DIMC); strokeWeight(1.5); line(bx, sy, fx0, y);
    let sh = 34 * act, hot = tv > arr && tv < arr + 0.010;                                 // 収縮すると短く、太くなる
    noStroke(); fill(lerpC00(118, 255, act), lerpC00(92, 150, act), lerpC00(88, 74, act)); rect(fx0 + sh, y - 7 - 3 * act, fx1 - fx0 - sh * 2, 14 + 6 * act, 6);
    if (hot) { let r = (tv - arr) / 0.010, xm = (fx0 + fx1) / 2, hw = (fx1 - fx0 - 2 * sh) / 2; fill(...SKYC); circle(xm - hw * r, y, 9); circle(xm + hw * r, y, 9); }   // 線維の上を両側へ伝わる
  }
  stroke(...INK); strokeWeight(2); fill(lerpC00(60, 250, glow), lerpC00(90, 222, glow), lerpC00(84, 120, glow)); circle(sx, sy, 70);
  if (tv < arr) {                                                                          // 軸索を走る発火
    noStroke(); fill(...YELC);
    if (frac < 1) circle(sx + (bx + 60 - sx) * frac, frac * (bx + 60 - sx) + sx <= bx ? sy : sy, 16);
  }
  noteC('運動ニューロン（脊髄）', sx + 30, sy + 92, INK, 14);
  noteC('軸索 ' + AXON00 + ' m、' + VAX00 + ' m/s → ' + fmtN(AXON00 / VAX00 * 1000, 0) + ' ms', 280, sy - 22, DIMC, 13);
  noteC('筋線維（' + nFib00 + ' 本のうち ' + nd + ' 本を表示）', (fx0 + fx1) / 2, 152, INK, 14);
  note('届いた線維は全部いっしょに縮む（一部だけ、はない）', 60, 730, DIMC, 13);
}
function lerpC00(a, b, u) { return a + (b - a) * u; }

function mousePressed() { fire00(); }
function keyPressed() {
  if (key === ' ') fire00();
  if (key === UP_ARROW) { nFib00 = Math.min(400, nFib00 + 50); rebuild00(); }
  if (key === DOWN_ARROW) { nFib00 = Math.max(50, nFib00 - 50); rebuild00(); }
  if (key === LEFT_ARROW) slow00 = Math.max(5, slow00 - 5);
  if (key === RIGHT_ARROW) slow00 = Math.min(60, slow00 + 5);
  if (key === 'f' || key === 'F') { type00 = 1 - type00; fire00(); }
  if (key === 's' || key === 'S') saveCanvas('motor_unit', 'png');
  return false;
}

// やってみよう
// 1. ↑↓ で線維の数を 2 倍にすると、MUAP と力はそれぞれ何倍になる？
// 2. F で速い単位にすると、変わるのは電気の波？ それとも力？
// 3. ★ SPREAD00 を 0.003 にすると、線維の電位がずれて打ち消し合う。MUAP の高さと幅はどうなる？
// 4. ★ VAX00 を 10 にすると（神経の伝わりが遅い模型）、力が出るまで何 ms かかる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  check('届くまでの時間 = 0.6 m ÷ 50 m/s + 1 ms = 13 ms', near(arrive00(), 0.013, 1e-12));
  let pk = 0, tp = 0; for (let k = 0; k <= 400000; k += 1) { let f = twitchF(k * 1e-6, 40, 0.09); if (f > pk) { pk = f; tp = k * 1e-6; } }
  check('単収縮の山は t = T（90 ms）で高さ P（40 mN）', near(pk, 40, 1e-6) && near(tp, 0.09, 2e-6));
  let s = twKick({ x: 0, v: 0 }, 40, 0.09), worst = 0; for (let k = 1; k <= 400; k++) { twStep(s, 0.09, 0.001); worst = Math.max(worst, Math.abs(s.x - twitchF(k * 0.001, 40, 0.09))); }
  check('1 ms ずつ進める計算と式の値が一致（差 ' + worst.toExponential(1) + ' < 1e-9 mN）', worst < 1e-9 && s.x > 0);
  let d = fibDelays00(200), a = muap00(0.0185, d), twice = muap00(0.0185, d.concat(d));
  check('MUAP は線維の電位の和：同じ線維を 2 組にすると、ちょうど 2 倍', Math.abs(a) > 0.05 && near(twice, 2 * a, 1e-12));
  let sum = 0, big = 0, one = 0; for (let k = 0; k <= 400; k++) { let t = k * 0.0001, v = muap00(t, d); sum += v; big = Math.max(big, Math.abs(v)); one = Math.max(one, Math.abs(fibPot00(t - 0.02))); }
  check('到着がばらつくので、MUAP の高さは「1 本 × 200」より低い（' + fmtN(big, 2) + ' < ' + fmtN(one * 200, 2) + ' mV）。面積は 0', big < 0.98 * one * 200 && big > 0.4 * one * 200 && Math.abs(sum) < 0.01 * big);
  let te = 0, be = 0; for (let k = 0; k <= 400; k++) { let v = Math.abs(muap00(k * 0.0001, d)); if (v > be) { be = v; te = k * 0.0001; } }
  check('電気が先、力はあと：MUAP の山 ' + fmtN(te * 1000, 0) + ' ms、力の山 ' + fmtN((arrive00() + 0.09) * 1000, 0) + ' ms', te > 0.013 && te < 0.027 && arrive00() + 0.090 > te + 0.05);
  check('発火が届く前は、力も 0', force00(0.0129, 200, 0.09) === 0 && force00(0.02, 200, 0.09) > 0);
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
// ---- 単収縮（1 回の発火で生まれる小さな力）：f(t) = P·(t/T)·e^(1 − t/T)。t = T で山 P になる（2 次の臨界減衰の応答）
function twitchF(t, pk, tc) { return t <= 0 ? 0 : pk * (t / tc) * Math.exp(1 - t / tc); }
function twStep(s, tc, h) {              // 発火がない h 秒ぶん進める（厳密な式。きざみによる誤差なし）。s = { x: 力, v: 力の変わる速さ }
  let e = Math.exp(-h / tc), c = s.v + s.x / tc; s.x = (s.x + c * h) * e; s.v = (s.v - c * h / tc) * e; return s;
}
function twKick(s, pk, tc) { s.v += pk * Math.E / tc; return s; }   // 発火 1 回：単収縮を 1 つ足す（力の速さがとぶ）
