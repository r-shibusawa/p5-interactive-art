// ============================================
// 05 量子化のビット数 ─ AD 変換は、入力範囲 ±Vr を 2^b 個の段に分け、いちばん近い段の値に丸める（b = ビット数）。
// 1 段の大きさは 1 LSB = 2·Vr / 2^b。丸めの誤差は ±LSB/2 の中にあり、その RMS はおよそ LSB / √12（量子化雑音）。
// 範囲いっぱいの正弦波なら SQNR = 6.02·b + 1.76 dB（1 ビットふやすと約 6 dB よくなる）。
// 心電図（模型 + 増幅器の雑音 5 µV、fs = 1000 Hz）は範囲をいっぱいには使わないので、同じビット数でもこれより低い。範囲がせますぎると頭が切れる
// ↑↓ ビット数 b　← → 入力範囲 ±Vr　スペース 止める／動かす　S 画像を保存
// ============================================

const FS05 = 1000, DUR05 = 10, AMPN05 = 0.005;   // ★ サンプリング周波数（Hz）、長さ（秒）、増幅器の雑音の RMS（mV。5 µV）
const VR05 = [0.5, 1, 2.5, 5, 10];               // ★ えらべる入力範囲 ±Vr（mV、入力換算）
let b05 = 8, vi05 = 3, run05 = true, tNow05 = 0, in05, out05, err05, sine05 = [], ecgS05 = [], clip05 = 0, beats05 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  beats05 = beatTimes(DUR05, 72, 0.03, 5);
  let c = ecgWave(FS05 * DUR05, FS05, beats05), w = whiteNoise(c.length, 9);
  in05 = new Float64Array(c.length); for (let i = 0; i < c.length; i++) in05[i] = c[i] + AMPN05 * w[i];
  for (let b = 4; b <= 16; b++) sine05.push(sineSqnr(b, 5, 20000));
  rebuild05();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function lsbOf(b, vr) { return (2 * vr) / Math.pow(2, b); }   // 1 段の大きさ（vr と同じ単位）
function quantize(x, b, vr) {            // いちばん近い段に丸める（0 が段の 1 つ）。範囲 −Vr 〜 Vr − LSB の外は切る
  let q = lsbOf(b, vr), o = new Float64Array(x.length);
  for (let i = 0; i < x.length; i++) o[i] = clampv(Math.round(x[i] / q) * q, -vr, vr - q);
  return o;
}
function testSine(b, vr, n) {            // 範囲いっぱい（振幅 Vr − LSB）の正弦波。周波数 17.3137 Hz は fs = 1000 Hz と割り切れない
  let a = vr - lsbOf(b, vr), x = new Float64Array(n); for (let i = 0; i < n; i++) x[i] = a * Math.sin((2 * Math.PI * 17.3137 * i) / 1000 + 0.3); return x;
}
function sineSqnr(b, vr, n) { let x = testSine(b, vr, n); return snrDb(x, quantize(x, b, vr)); }
function sqnrIdeal(b) { return 6.02 * b + 1.76; }                                   // 範囲いっぱいの正弦波の式
function sqnrFromRms(b, vr, r) { return 20 * Math.log10(r / (lsbOf(b, vr) / Math.sqrt(12))); }   // 信号の RMS が r で、誤差の RMS が LSB/√12 のとき
function rebuild05() {
  let vr = VR05[vi05]; out05 = quantize(in05, b05, vr); err05 = new Float64Array(in05.length); clip05 = 0;
  for (let i = 0; i < err05.length; i++) { err05[i] = 1000 * (out05[i] - in05[i]); if (in05[i] > vr - lsbOf(b05, vr) / 2 || in05[i] < -vr) clip05++; }
  ecgS05 = []; for (let b = 4; b <= 16; b++) ecgS05.push(snrDb(in05, quantize(in05, b, vr)));
}

function draw() {
  screenBg();
  let vr = VR05[vi05], q = lsbOf(b05, vr), qU = 1000 * q;
  hudTitle('量子化のビット数：1 LSB の大きさと量子化雑音', '↑↓ ビット数 b = ' + b05 + '（' + Math.pow(2, b05) + ' 段）　← → 入力範囲 ±' + vr + ' mV　1 LSB = ' + (qU >= 10 ? fmtN(qU, 1) : fmtN(qU, 3)) + ' µV　スペース 止める／動かす　S 画像を保存　fs = ' + FS05 + ' Hz');
  if (run05) tNow05 = (tNow05 + deltaTime / 1000) % (DUR05 - 3);
  let i0 = Math.floor(tNow05 * FS05), nW = 3 * FS05, t0 = i0 / FS05, tk = [Math.ceil(t0), Math.ceil(t0) + 1, Math.ceil(t0) + 2];
  let gA = { x: 70, y: 125, w: 640, h: 140, x0: t0, x1: t0 + 3, y0: -0.7, y1: 1.4 };
  plotAxes(gA, '時間（秒）', 'うすい線 = 入力（心電図の模型、mV）、緑 = AD 変換のあと（' + b05 + ' ビット）', tk, [-0.5, 0, 0.5, 1]);
  drawTrace(gA, in05, DIMC, 1, i0, nW, FS05, t0); drawTrace(gA, out05, GREEN, 1.5, i0, nW, FS05, t0);
  if (vr - q < 1.4) { stroke(...ROSE); strokeWeight(1); line(gA.x, gY(gA, vr - q), gA.x + gA.w, gY(gA, vr - q)); note('範囲の上のはし', gA.x + 6, gY(gA, vr - q) - 4, ROSE, 12); }
  if (vr < 0.7) { stroke(...ROSE); strokeWeight(1); line(gA.x, gY(gA, -vr), gA.x + gA.w, gY(gA, -vr)); }
  // ---- 左中：P 波のあたりを拡大（最初に見えている拍）
  let tb = beats05.find((t) => t - 0.32 >= t0) || beats05[1], j0 = Math.round((tb - 0.32) * FS05), nZ = 240, tz = j0 / FS05;
  let gB = { x: 70, y: 330, w: 640, h: 150, x0: 0, x1: 240, y0: -0.06, y1: 0.2 };
  plotAxes(gB, '時間（ms）', 'P 波のあたりを拡大（mV）：段の高さ = 1 LSB = ' + (qU >= 10 ? fmtN(qU, 1) : fmtN(qU, 3)) + ' µV', [0, 60, 120, 180, 240], [-0.05, 0, 0.05, 0.1, 0.15, 0.2]);
  if (q > 0.004) { stroke(LINEC[0], LINEC[1], LINEC[2], 255); strokeWeight(1); for (let k = Math.ceil(-0.06 / q); k * q <= 0.2; k++) line(gB.x, gY(gB, k * q), gB.x + gB.w, gY(gB, k * q)); }
  drawTrace(gB, in05, DIMC, 1.2, j0, nZ, 1, 0);
  let st = []; for (let i = 0; i < nZ; i++) { let y = gY(gB, out05[j0 + i]); st.push([gX(gB, i), y]); st.push([gX(gB, i + 1), y]); }
  stroke(...GREEN); strokeWeight(1.8); polyline(st);
  stroke(...AMBER); strokeWeight(1); noFill(); rect(gX(gA, tz), gA.y + 2, gX(gA, tz + 0.24) - gX(gA, tz), gA.h - 4);
  // ---- 左下：誤差
  let et = qU >= 1 ? qU : 1, gC = { x: 70, y: 545, w: 640, h: 120, x0: t0, x1: t0 + 3, y0: -et, y1: et };
  plotAxes(gC, '時間（秒）', '誤差 = AD 変換のあと − 入力（µV）。± LSB/2 = ± ' + (qU >= 10 ? fmtN(qU / 2, 1) : fmtN(qU / 2, 3)) + ' µV の中（範囲の外では切れてはみ出す）', tk, [-et, -et / 2, 0, et / 2, et].map((v) => +v.toPrecision(3)));
  drawTrace(gC, err05, ROSE, 1, i0, nW, FS05, t0);
  // ---- 右：SQNR とビット数
  let gS = { x: 800, y: 125, w: 420, h: 250, x0: 4, x1: 16, y0: 0, y1: 100 };
  plotAxes(gS, 'ビット数 b', 'SQNR（dB）', [4, 6, 8, 10, 12, 14, 16], [0, 20, 40, 60, 80, 100]);
  stroke(...DIMC); strokeWeight(1.5); line(gX(gS, 4), gY(gS, sqnrIdeal(4)), gX(gS, 16), gY(gS, sqnrIdeal(16)));
  noStroke(); fill(...AMBER); for (let b = 4; b <= 16; b++) circle(gX(gS, b), gY(gS, sine05[b - 4]), 7);
  let bs = []; for (let b = 4; b <= 16; b++) bs.push(b);
  drawCurve(gS, ecgS05, GREEN, 2, bs); noStroke(); fill(...GREEN); circle(gX(gS, b05), gY(gS, ecgS05[b05 - 4]), 11);
  legend(812, 142, [[DIMC, '式 6.02·b + 1.76 dB'], [AMBER, '範囲いっぱいの正弦波（測定、点）'], [GREEN, '心電図の模型（測定、範囲 ±' + vr + ' mV）']]);
  let r = rmsOf(in05), eR = rmsOf(err05), bx = 800, y = 440;
  note('心電図の SQNR（測定）= ' + fmtN(ecgS05[b05 - 4], 1) + ' dB　　正弦波の式 = ' + fmtN(sqnrIdeal(b05), 1) + ' dB', bx, y, GREEN, 15);
  note('誤差の RMS = ' + fmtN(eR, eR < 10 ? 3 : 1) + ' µV　　LSB / √12 = ' + fmtN(qU / Math.sqrt(12), qU < 30 ? 3 : 1) + ' µV', bx, y + 28, INK, 14);
  note('心電図の RMS = ' + fmtN(1000 * r, 0) + ' µV。範囲 ±' + vr + ' mV の ' + fmtN((100 * r) / vr, 1) + ' % しか使っていない', bx, y + 56, INK, 13);
  note('→ RMS と LSB/√12 から見積もると ' + fmtN(sqnrFromRms(b05, vr, r), 1) + ' dB（正弦波の式より ' + fmtN(sqnrIdeal(b05) - sqnrFromRms(b05, vr, r), 1) + ' dB 低い）', bx, y + 78, INK, 13);
  if (clip05 > 0) note('範囲の外に出たサンプルが ' + clip05 + ' 個 → 頭が切れている（範囲を広げる）', bx, y + 110, ROSE, 14);
  else note('範囲の外に出たサンプルはない', bx, y + 110, DIMC, 13);
  note('ビット数が少ないと、平らな部分は雑音ごと 0 に丸められて誤差が小さい', bx, y + 142, DIMC, 13);
  note('（見積もりより SQNR が高く出る）。1 LSB が増幅器の雑音 ' + fmtN(1000 * AMPN05, 0) + ' µV より', bx, y + 162, DIMC, 13);
  note('小さくなったら、ビットをふやしても得るものは少ない', bx, y + 182, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) b05 = Math.min(16, b05 + 1);
  if (key === DOWN_ARROW) b05 = Math.max(4, b05 - 1);
  if (key === RIGHT_ARROW) vi05 = Math.min(VR05.length - 1, vi05 + 1);
  if (key === LEFT_ARROW) vi05 = Math.max(0, vi05 - 1);
  if (key === ' ') run05 = !run05;
  if (key === 's' || key === 'S') saveCanvas('quantization_bits', 'png');
  rebuild05();
  return false;
}

// やってみよう
// 1. ↓ で 4 ビットにしよう。P 波は残る？ R 波は？ 何ビットから P 波の形がわかる？
// 2. ビット数を 1 つふやすごとに、SQNR は何 dB 上がる？ グラフのかたむきで確かめよう
// 3. ← で範囲を ±0.5 mV にすると何が起きる？ 範囲を ±10 mV に広げると、同じ 8 ビットでも SQNR は何 dB 下がる？
// 4. ★ AMPN05 を 0.05（50 µV）にして、12 ビットと 16 ビットの出力をくらべよう。ちがいはある？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let s8 = sineSqnr(8, 5, 20000), s12 = sineSqnr(12, 5, 20000), s9 = sineSqnr(9, 5, 20000);
  check('範囲いっぱいの正弦波の SQNR：8 ビットで ' + fmtN(s8, 2) + ' dB、12 ビットで ' + fmtN(s12, 2) + ' dB = 6.02·b + 1.76（± 0.5 dB）', near(s8, sqnrIdeal(8), 0.5) && near(s12, sqnrIdeal(12), 0.5));
  check('1 ビットふやすと約 6.02 dB よくなる（8 → 9 ビットで + ' + fmtN(s9 - s8, 2) + ' dB、± 0.3）', near(s9 - s8, 6.02, 0.3));
  check('1 LSB：±5 mV・12 ビットで 10 mV / 4096 = 2.441 µV、ビットを 1 つふやすと半分', near(1000 * lsbOf(12, 5), 2.44140625, 1e-9) && near(lsbOf(13, 5) / lsbOf(12, 5), 0.5, 1e-12));
  let x = testSine(10, 5, 20000), y = quantize(x, 10, 5), q = lsbOf(10, 5), mx = 0, grid = true, e2 = 0;
  for (let i = 0; i < x.length; i++) { let e = y[i] - x[i]; mx = Math.max(mx, Math.abs(e)); e2 += e * e; let k = y[i] / q; if (Math.abs(k - Math.round(k)) > 1e-9) grid = false; }
  check('切れていなければ、誤差はいつも ± LSB/2 の中で、出力は LSB の整数倍（10 ビット、20000 点）', mx <= q / 2 + 1e-12 && mx > 0.4 * q && grid);
  let er = Math.sqrt(e2 / x.length);
  check('誤差の RMS ≈ LSB / √12（' + fmtN(er / (q / Math.sqrt(12)), 3) + ' 倍、± 3 %）', near(er / (q / Math.sqrt(12)), 1, 0.03));
  check('RMS からの見積もり：範囲いっぱいの正弦波（RMS = Vr/√2）を入れると 6.02·b + 1.76 と同じ（± 0.05 dB）', near(sqnrFromRms(12, 5, 5 / Math.SQRT2), sqnrIdeal(12), 0.05));
  let big = new Float64Array([0.3, 0.9, -0.7, 2, -3]), c = quantize(big, 8, 0.5), ql = lsbOf(8, 0.5);
  check('範囲 ±0.5 mV の外は切れる：出力は −0.5 mV 〜 0.5 mV − 1 LSB の中', Math.max(...c) === 0.5 - ql && Math.min(...c) === -0.5 && near(c[0], Math.round(0.3 / ql) * ql, 1e-12));
  reportSelfTest();
}

// ==================================================
// ここから下は「生体信号の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（計測器の画面：暗い緑の地、蛍光の緑の波形、こはく色の合図）
const BGC = [9, 20, 16];              // 背景
const INK = [228, 238, 231];             // 文字
const GREEN = [84, 232, 142], AMBER = [255, 186, 66], CYAN = [102, 204, 238], ROSE = [255, 112, 104];
const OKC = [84, 232, 142], BADC = [255, 112, 104];
const DIMC = [146, 168, 156], PANEL = [14, 30, 24], LINEC = [44, 74, 62];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function screenBg() { background(...BGC); }
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ信号・同じ雑音をくり返せる）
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
function whiteNoise(n, seed) { rngPush(seed); let o = new Float64Array(n); for (let i = 0; i < n; i++) o[i] = randn(); rngPop(); return o; }   // 平均 0・分散 1 の白色雑音
// ---- 合成の心電図（模型）：1 拍 = P・Q・R・S・T の 5 つの山（ガウス関数）の和。高さは mV、時刻は R 波の頂点から（秒）
const ECG_BUMPS = [[0.15, -0.20, 0.025], [-0.10, -0.040, 0.010], [1.00, 0, 0.011], [-0.20, 0.035, 0.012], [0.30, 0.25, 0.045]];   // [高さ, 中心, 幅 σ]
function ecgBeat(dt) { let v = 0; for (let [a, c, s] of ECG_BUMPS) { let u = (dt - c) / s; if (u > -6 && u < 6) v += a * Math.exp(-0.5 * u * u); } return v; }
function beatTimes(dur, bpm, jitter, seed) {   // R 波の時刻の列（秒）。jitter = 間隔のゆらぎ（割合）。最初の拍は 0.5 秒
  let out = [], t = 0.5; rngPush(seed || 1);
  while (t < dur - 0.45) { out.push(t); t += (60 / bpm) * (1 + (jitter || 0) * clampv(randn(), -2.5, 2.5)); }
  rngPop(); return out;
}
function ecgAt(t, beats) { let v = 0; for (let tb of beats) if (t - tb > -0.4 && t - tb < 0.6) v += ecgBeat(t - tb); return v; }   // 好きな時刻 t の値（mV）
function ecgWave(n, fs, beats) {       // サンプリング周波数 fs で n 点（mV）
  let o = new Float64Array(n);
  for (let tb of beats) { let a = Math.max(0, Math.ceil((tb - 0.4) * fs)), b = Math.min(n - 1, Math.floor((tb + 0.6) * fs)); for (let i = a; i <= b; i++) o[i] += ecgBeat(i / fs - tb); }
  return o;
}
// ---- 大きさをはかる道具
function rmsOf(a, i0, n) { i0 = i0 || 0; n = n === undefined ? a.length - i0 : n; let s = 0; for (let i = i0; i < i0 + n; i++) s += a[i] * a[i]; return n > 0 ? Math.sqrt(s / n) : 0; }
function unitRms(a) { let r = rmsOf(a); if (r > 0) for (let i = 0; i < a.length; i++) a[i] /= r; return a; }
function snrDb(clean, noisy) {         // 信号対雑音比（dB）= 10·log10（きれいな信号のパワー ÷ 差のパワー）
  let ps = 0, pn = 0; for (let i = 0; i < clean.length; i++) { ps += clean[i] * clean[i]; let d = noisy[i] - clean[i]; pn += d * d; }
  return 10 * Math.log10(ps / Math.max(pn, 1e-300));
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1, lx（横軸を対数に）, ly（縦軸を対数に） }
function gX(g, v) { let u = g.lx ? Math.log(Math.max(v, 1e-300) / g.x0) / Math.log(g.x1 / g.x0) : (v - g.x0) / (g.x1 - g.x0); return g.x + clampv(u, -0.02, 1.02) * g.w; }
function gY(g, v) { let u = g.ly ? Math.log(Math.max(v, 1e-300) / g.y0) / Math.log(g.y1 / g.y0) : (v - g.y0) / (g.y1 - g.y0); return g.y + g.h - clampv(u, -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {   // 枠・目もりの線・数字・軸の名前（単位つき）
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  stroke(LINEC[0], LINEC[1], LINEC[2], 130);
  for (let v of xt) line(gX(g, v), g.y, gX(g, v), g.y + g.h);
  for (let v of yt) line(g.x, gY(g, v), g.x + g.w, gY(g, v));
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
function drawTrace(g, arr, col, sw, i0, n, fs, t0) {   // 波形：arr[i0 .. i0+n) を、時刻 t0 + k/fs の位置に。点が多いときは画面の 1 列ごとに最小と最大を描く（とがった山を落とさない）
  i0 = i0 || 0; n = n === undefined ? arr.length - i0 : n; fs = fs || 1; t0 = t0 || 0;
  let per = Math.max(1, Math.floor(n / (g.w * 1.5))), pts = [];
  for (let k = 0; k < n; k += per) {
    let lo = Infinity, hi = -Infinity, e = Math.min(n, k + per);
    for (let j = k; j < e; j++) { let v = arr[i0 + j]; if (v < lo) lo = v; if (v > hi) hi = v; }
    if (!(hi >= lo)) continue;
    let x = gX(g, t0 + k / fs); pts.push([x, gY(g, lo)]); if (per > 1) pts.push([x, gY(g, hi)]);
  }
  stroke(...col); strokeWeight(sw || 1.5); polyline(pts);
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
