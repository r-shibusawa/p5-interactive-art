// ============================================
// 11 ウィンドケッセル ─ 心臓は血液を「どくっ、どくっ」と間をあけて送り出すのに、血圧は 0 まで下がらない。
// 大動脈がふくらんで血液をためる（コンプライアンス C）ことと、細い血管が流れにくい（末梢の抵抗 R）ことの 2 つだけで、血圧の波をつくる。
//   C·dP/dt = Q(t) − P/R　　P = 大動脈の圧 [mmHg]、Q = 心臓が送り出す流量 [mL/s]、R [mmHg·s/mL]、C [mL/mmHg]
// 拡張期（Q = 0）は P が exp(−t/RC) の形で下がる。C を小さく（血管を硬く）すると、脈圧（最高 − 最低）が大きくなる。
// 計算：4 次のルンゲ–クッタ法、きざみ dt = 1 ms（固定）。Q は収縮期 0.3 秒の半波のサイン（1 回 70 mL）。管の中の流れはシリーズ 44 で扱った
// ↑↓ コンプライアンス C　← → 抵抗 R　H 心拍数を切りかえ　0 もとに戻す　スペース 止める　S 画像を保存
// ============================================

const R0_11 = 1.15, C0_11 = 1.15;        // ★ はじめの抵抗 R [mmHg·s/mL] とコンプライアンス C [mL/mmHg]
const HRS11 = [60, 72, 90, 120];         // ★ H で切りかえる心拍数 [回/分]
const SPAN11 = 5;                        // 画面に出す時間 [s]
const NBUF11 = SPAN11 * 1000;
let res11 = R0_11, cmp11 = C0_11, hrIdx11 = 1, perMs11 = 833, paused11 = false, acc11 = 0;
let pm11 = 0, pr11 = 0, kb11 = 0, tMs11 = 0;      // 今の圧（変えたほう・もとのほう）、拍の中の ms、通しの ms
let bufP11 = new Float64Array(NBUF11), bufR11 = new Float64Array(NBUF11), bufQ11 = new Float64Array(NBUF11);
let ends11 = [], stat11 = null, statRef11 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  reset11();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function reset11() { res11 = R0_11; cmp11 = C0_11; hrIdx11 = 1; restart11(); }
function restart11() {                   // 落ちついた状態（式で求めた拍の始まりの圧）から始めて、画面いっぱいぶん進めておく
  perMs11 = Math.round(60000 / HRS11[hrIdx11]);
  pm11 = wkP0(res11, cmp11, perMs11); pr11 = wkP0(R0_11, C0_11, perMs11); kb11 = 0; tMs11 = 0; ends11 = [];
  refresh11();
  for (let k = 0; k < NBUF11; k++) stepOne11();
}
function refresh11() {                   // 表示する数値：落ちついたときの 1 拍から
  stat11 = wkBeat(wkP0(res11, cmp11, perMs11), res11, cmp11, perMs11);
  statRef11 = wkBeat(wkP0(R0_11, C0_11, perMs11), R0_11, C0_11, perMs11);
}
function stepOne11() {
  let i = tMs11 % NBUF11;
  bufP11[i] = pm11; bufR11[i] = pr11; bufQ11[i] = wkQ(kb11 * WK_DT);
  pm11 = wkStep(pm11, kb11, res11, cmp11); pr11 = wkStep(pr11, kb11, R0_11, C0_11);
  kb11++; tMs11++;
  if (kb11 === Math.round(WK_TS * 1000)) { ends11.push({ t: tMs11, p: pm11, tau: res11 * cmp11 }); if (ends11.length > 12) ends11.shift(); }   // 収縮期の終わり：ここから exp で下がる
  if (kb11 >= perMs11) kb11 = 0;
}

function draw() {
  monitorBg();
  hudTitle('ウィンドケッセル：ふくらむ大動脈と、流れにくい末梢で血圧の波をつくる', '↑↓ コンプライアンス C（小さい = 硬い）　← → 末梢の抵抗 R　H 心拍数を切りかえ　0 もとに戻す　スペース 止める／動かす　S 画像を保存');
  if (!paused11) { acc11 += Math.min(deltaTime, 50); while (acc11 >= 1) { stepOne11(); acc11 -= 1; } }
  let t1 = tMs11 / 1000, t0 = t1 - SPAN11, changed = res11 !== R0_11 || cmp11 !== C0_11;
  let ticks = []; for (let v = Math.ceil(t0); v <= t1; v++) ticks.push(v);
  // ---- 上：圧
  let hi = Math.max(160, Math.ceil((stat11.sys + 10) / 20) * 20), g = { x: 70, y: 140, w: 820, h: 300, x0: t0, x1: t1, y0: 40, y1: hi };
  let yt = []; for (let v = 40; v <= hi; v += 20) yt.push(v);
  plotAxes(g, '', '大動脈の圧 P [mmHg]', ticks, yt);
  let series = (buf) => { let pts = []; for (let k = 0; k < NBUF11; k += 4) { let tm = tMs11 - NBUF11 + k; pts.push([g.x + (k / NBUF11) * g.w, buf[((tm % NBUF11) + NBUF11) % NBUF11]]); } return pts; };
  if (changed) { stroke(...DIMC); strokeWeight(1.5); polyline(series(bufR11).map((p) => [p[0], gY(g, p[1])])); }
  stroke(...REDC); strokeWeight(2.5); polyline(series(bufP11).map((p) => [p[0], gY(g, p[1])]));
  // 拡張期の式 P = P_es·exp(−(t − t_es)/RC)（黄色の細い線を赤の上に重ねる。次の拍が来なかった場合の続きも少し描く）
  stroke(...AMBC); strokeWeight(1.2);
  for (let e of ends11) {
    let pts = [];
    for (let d = 0; d <= 1.3; d += 0.02) { let tt = e.t / 1000 + d; if (tt < t0 || tt > t1) continue; pts.push([gX(g, tt), gY(g, e.p * Math.exp(-d / e.tau))]); }
    polyline(pts);
  }
  legend(g.x + 14, g.y + 16, [[REDC, 'いまの R と C'], [AMBC, '式 exp(−t/RC)（拡張期）']].concat(changed ? [[DIMC, 'はじめの R と C（くらべる用）']] : []));
  // ---- 下：流量
  let g2 = { x: 70, y: 510, w: 820, h: 150, x0: t0, x1: t1, y0: 0, y1: 400 };
  plotAxes(g2, '時間 [s]（右が今）', '心臓が送り出す流量 Q [mL/s]', ticks, [0, 200, 400]);
  stroke(...CYANC); strokeWeight(2); polyline(series(bufQ11).map((p) => [p[0], gY(g2, p[1])]));
  note('1 回に ' + WK_SV + ' mL（山の面積）。収縮期 ' + WK_TS + ' 秒のあいだだけ流れ、拡張期は 0。それでも圧は 0 にならない', 70, 716, DIMC, 13);
  // ---- 右：数値と模式図
  let x = 940, hr = HRS11[hrIdx11];
  note('C（ふくらみやすさ）', x, 160, DIMC, 13); note(fmtN(cmp11, 2) + ' mL/mmHg', x + 150, 160, INK, 16);
  note('R（末梢の抵抗）', x, 186, DIMC, 13); note(fmtN(res11, 2) + ' mmHg·s/mL', x + 150, 186, INK, 16);
  note('心拍数', x, 212, DIMC, 13); note(hr + ' 回/分（' + perMs11 + ' ms）', x + 150, 212, INK, 16);
  note('時定数 RC', x, 238, DIMC, 13); note(fmtN(res11 * cmp11, 2) + ' s', x + 150, 238, AMBC, 16);
  note('落ちついたときの 1 拍', x, 284, INK, 14);
  let rows = [['最高（収縮期）', stat11.sys, statRef11.sys], ['最低（拡張期）', stat11.dia, statRef11.dia], ['脈圧（最高 − 最低）', stat11.sys - stat11.dia, statRef11.sys - statRef11.dia], ['平均', stat11.mean, statRef11.mean]];
  for (let k = 0; k < 4; k++) {
    note(rows[k][0], x, 312 + k * 26, DIMC, 13); note(fmtN(rows[k][1], 0) + ' mmHg', x + 150, 312 + k * 26, k === 2 ? REDC : INK, 16);
    if (changed) note('（' + fmtN(rows[k][2], 0) + '）', x + 248, 312 + k * 26, DIMC, 13);
  }
  if (changed) note('（ ）は、はじめの R と C のとき', x, 418, DIMC, 12);
  note('平均の流量 × R = ' + fmtN(WK_SV / (perMs11 / 1000) * res11, 0) + ' mmHg', x, 446, CYANC, 14);
  note('→ 平均の圧は R と流量で決まり、C では変わらない', x, 466, DIMC, 12);
  note('1 分に送り出す量 ' + fmtN(WK_SV * hr / 1000, 1) + ' L', x, 490, DIMC, 13);
  drawChamber11(x + 20, 590);
  toyNote(); drawSelfTest();
}

function drawChamber11(x, y) {           // 模式図：心臓 →（ふくらむ大動脈）→ 細い末梢。大動脈の太さは圧に合わせて変わる
  let sw = clampv((pm11 - 40) / cmp11 * 0.22 + 30, 26, 110), q = wkQ(kb11 * WK_DT);
  noStroke(); fill(REDC[0], REDC[1], REDC[2], 70 + 150 * clampv(q / 370, 0, 1)); rect(x, y - 22, 46, 44, 8);
  noteC('心臓', x + 23, y + 44, DIMC, 12);
  stroke(...REDC); strokeWeight(2); fill(120, 30, 40); ellipse(x + 120, y, 120, sw);
  noteC('大動脈（C）', x + 120, y + 74, DIMC, 12);
  stroke(...REDC); strokeWeight(clampv(7 / res11, 2, 14)); line(x + 182, y, x + 262, y);
  noteC('末梢（R）', x + 222, y + 44, DIMC, 12);
  stroke(...REDC); strokeWeight(3); line(x + 46, y, x + 60, y);
}

function keyPressed() {
  let before = res11 + ',' + cmp11 + ',' + hrIdx11;
  if (key === UP_ARROW) cmp11 = Math.min(4, +(cmp11 * 1.1).toFixed(3));
  if (key === DOWN_ARROW) cmp11 = Math.max(0.4, +(cmp11 / 1.1).toFixed(3));
  if (key === RIGHT_ARROW) res11 = Math.min(2.5, +(res11 + 0.05).toFixed(2));
  if (key === LEFT_ARROW) res11 = Math.max(0.5, +(res11 - 0.05).toFixed(2));
  if (key === 'h' || key === 'H') { hrIdx11 = (hrIdx11 + 1) % HRS11.length; restart11(); }
  if (key === '0') reset11();
  if (before !== res11 + ',' + cmp11 + ',' + hrIdx11) { refresh11(); ends11 = []; }
  if (key === ' ') paused11 = !paused11;
  if (key === 's' || key === 'S') saveCanvas('windkessel', 'png');
  return false;
}

// やってみよう
// 1. ↓ で C を小さく（血管を硬く）していこう。最高・最低・脈圧・平均のうち、変わるのはどれ？ 変わらないのはどれ？
// 2. → で R を大きくすると、4 つの数はどう変わる？ C を変えたときとのちがいは？
// 3. 黄色の線（exp(−t/RC)）は、拡張期の赤い線とぴったり重なる。RC を大きくすると、下がり方はどうなる？
// 4. H で心拍数を 120 にしよう。拡張期が短くなると、最低の圧はどうなる？
// 5. ★ WK_SV（道具の中、1 回の拍出量）を 70 から 100 にすると、脈圧と平均はそれぞれ何倍くらいになる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let rr = R0_11, cc = C0_11, per = 833;
  let sv = 0; for (let k = 0; k < per; k++) sv += wkQ(k * WK_DT) * WK_DT;
  check('流量 Q を 1 拍ぶん足すと、1 回の拍出量 ' + WK_SV + ' mL（' + fmtN(sv, 3) + '）', near(sv, WK_SV, 0.05) && wkQ(0.5) === 0 && wkQ(0.15) > 300);
  // 拡張期：P = P0·exp(−t/RC)
  let p = 100, worst = 0; for (let k = 300; k < 800; k++) { p = wkStep(p, k, rr, cc); worst = Math.max(worst, Math.abs(p / (100 * Math.exp(-(k - 299) * WK_DT / (rr * cc))) - 1)); }
  check('拡張期は exp(−t/RC) で下がる（0.5 秒ぶん、相対誤差 ' + worst.toExponential(1) + ' < 1e-3）', worst < 1e-3 && p < 75 && p > 60);
  // くり返すと落ちつく：60 拍後の拍の始まりの圧 = 式で解いた値
  let q = 80, prev = 0, st = null; for (let b = 0; b < 60; b++) { prev = q; st = wkBeat(q, rr, cc, per); q = st.end; }
  let p0 = wkP0(rr, cc, per);
  check('60 拍くり返すと落ちつき、拍の始まりの圧は式の値 ' + fmtN(p0, 2) + ' mmHg に一致（相対誤差 < 1e-6）', Math.abs(q - prev) < 1e-9 && Math.abs(q / p0 - 1) < 1e-6);
  let mq = WK_SV / (per / 1000);
  check('落ちついたとき、平均の圧 = 平均の流量 × R（' + fmtN(st.mean, 2) + ' と ' + fmtN(mq * rr, 2) + ' mmHg、差 1% 以内）', Math.abs(st.mean / (mq * rr) - 1) < 0.01);
  check('はじめの値で、最高 ' + fmtN(st.sys, 0) + '・最低 ' + fmtN(st.dia, 0) + ' mmHg（教科書に書かれる目安 120 / 80 に近い大きさ）', st.sys > 105 && st.sys < 135 && st.dia > 65 && st.dia < 90);
  let cs = [3, 2, 1.5, 1, 0.7, 0.5], pps = [], means = [];
  for (let c of cs) { let s = wkBeat(wkP0(rr, c, per), rr, c, per); pps.push(s.sys - s.dia); means.push(s.mean); }
  let mono = true; for (let k = 1; k < pps.length; k++) if (!(pps[k] > pps[k - 1] + 1)) mono = false;
  check('C を小さくするほど脈圧が大きくなる（C = 3 → 0.5 で ' + fmtN(pps[0], 0) + ' → ' + fmtN(pps[5], 0) + ' mmHg）。平均は変わらない', mono && pps[0] > 5 && means.every((v) => Math.abs(v / means[0] - 1) < 1e-3));
  let s1 = wkBeat(wkP0(1, cc, per), 1, cc, per), s2 = wkBeat(wkP0(1.5, cc, per), 1.5, cc, per);
  check('R を 1.5 倍にすると、平均の圧も 1.5 倍（比 ' + fmtN(s2.mean / s1.mean, 4) + '）', near(s2.mean / s1.mean, 1.5, 1e-3));
  reportSelfTest();
}

// ==================================================
// ここから下は「心臓と循環の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（心電図モニタの画面：濃い紺の地、赤 = 心臓・拍、水色 = 測った値、緑 = 波形）
const BGC = [9, 14, 26];                 // 背景（濃い紺）
const INK = [232, 236, 242];             // 文字（オフホワイト）
const REDC = [255, 98, 98], CYANC = [120, 220, 240], GRNC = [112, 232, 152], AMBC = [255, 198, 92], VIOC = [186, 160, 255];
const OKC = [112, 232, 152], BADC = [255, 98, 98];
const DIMC = [132, 148, 170], PANEL = [15, 23, 40], LINEC = [44, 60, 88], FAINT = [26, 38, 60];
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
function monitorBg() { background(...BGC); }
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
// ---- ウィンドケッセル（2 要素）：C·dP/dt = Q(t) − P/R。P = 大動脈の圧 [mmHg]、Q = 心臓が送り出す流量 [mL/s]
// 4 次のルンゲ–クッタ法、きざみ dt = 1 ms（固定）。Q は収縮期（WK_TS 秒）だけの半波のサイン、拡張期は 0
const WK_TS = 0.3, WK_SV = 70;           // ★ 収縮期の長さ [s]、1 回の拍出量 [mL]
const WK_DT = 0.001;                     // きざみ [s]
function wkQ(t) { return t >= 0 && t < WK_TS ? WK_SV * Math.PI / (2 * WK_TS) * Math.sin(Math.PI * t / WK_TS) : 0; }   // t = 拍の始まりからの秒
function wkStep(p, k, rr, cc) {        // 拍の中の k 番目の 1 ms を進める（p → 次の p）
  return rk4Step((t, y) => [(wkQ(t) - y[0] / rr) / cc], k * WK_DT, [p], WK_DT)[0];
}
function wkP0(rr, cc, perMs) {         // くり返しが落ちついたときの、拍の始まりの圧（線形の方程式なので式で解ける）
  let tau = rr * cc, w = Math.PI / WK_TS, kk = WK_SV * Math.PI / (2 * WK_TS) * rr / (1 + w * w * tau * tau);
  let e1 = Math.exp(-WK_TS / tau), e2 = Math.exp(-(perMs / 1000 - WK_TS) / tau);
  return kk * w * tau * e2 * (e1 + 1) / (1 - e1 * e2);
}
function wkBeat(p0, rr, cc, perMs) {   // 1 拍ぶん進めて、最高・最低・平均・終わりの圧を返す
  let p = p0, hi = -Infinity, lo = Infinity, sum = 0;
  for (let k = 0; k < perMs; k++) { sum += p; if (p > hi) hi = p; if (p < lo) lo = p; p = wkStep(p, k, rr, cc); }
  return { sys: hi, dia: lo, mean: sum / perMs, end: p };
}
