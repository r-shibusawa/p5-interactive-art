// ============================================
// 00 脳波のリズム ─ 頭皮の上の電極には、数十 µV（1 µV = 100 万分の 1 ボルト）の小さなゆれが出る。これが脳波。
// ゆれの速さで δ（0.5〜4 Hz）・θ（4〜8）・α（8〜13）・β（13〜30）・γ（30 Hz〜）と呼び分ける。
// ここでは 5 つのリズムを「白色ノイズを共振するフィルタに通したもの」として合成し、混ぜる量を変える（本物の記録ではない）。
// 左：それぞれのリズムと、足し合わせた「脳波」。右：足し合わせた波のパワースペクトル（どの速さのゆれが強いか）
// 1〜5 リズムを選ぶ　↑↓ 選んだリズムの量　0 背景ノイズの入／切　Z X C 模型の例（安静・ねむり・考えごと）　スペース 止める　R 最初から
// ============================================

const AMP_START = [12, 8, 30, 6, 2];     // ★ はじめの量 [µV]（RMS）：δ θ α β γ
const BG_UV = 6;                         // ★ 背景ノイズ（1/f に近い）の量 [µV]
const NBUF0 = 2048;                      // 画面とスペクトルに使う長さ（2048 点 = 約 8.2 秒）
const NSEG0 = 512;                       // スペクトルの 1 区間（512 点 = 約 2 秒 → 周波数の刻み 約 0.49 Hz）
let amps0 = AMP_START.slice(), sel0 = 2, bgOn0 = true, running0 = true;
let gens0 = [], pink0 = null, bufs0 = [], sumBuf0 = null, acc0 = 0, psd0 = null, psdMax0 = 1;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  resetAll();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll() {
  seedRng(99); amps0 = AMP_START.slice(); bgOn0 = true;
  gens0 = []; bufs0 = [];
  for (let b = 0; b < 5; b++) { gens0.push(bandRhythm(b)); bufs0.push(new Float64Array(NBUF0)); }
  pink0 = pinkNew(); sumBuf0 = new Float64Array(NBUF0); psd0 = null;
  for (let i = 0; i < NBUF0; i++) stepSignal();   // はじめから画面いっぱいに
}
function stepSignal() {                  // 1 点（1/250 秒）進める：5 つのリズム + 背景を作って、古い点を 1 つ捨てる
  let s = bgOn0 ? BG_UV * pinkStep(pink0) : (pinkStep(pink0), 0);
  for (let b = 0; b < 5; b++) {
    let v = amps0[b] * rhythmStep(gens0[b]);
    bufs0[b].copyWithin(0, 1); bufs0[b][NBUF0 - 1] = v; s += v;
  }
  sumBuf0.copyWithin(0, 1); sumBuf0[NBUF0 - 1] = s;
}

function draw() {
  nightBg();
  hudTitle('脳波のリズム：δ・θ・α・β・γ を混ぜる', '1〜5 リズムを選ぶ　↑↓ 選んだリズムの量　0 背景ノイズの入／切　Z X C 模型の例（安静・ねむり・考えごと）　スペース 止める　R 最初から');
  if (running0) { acc0 += (FS * Math.min(deltaTime, 100)) / 1000; while (acc0 >= 1) { stepSignal(); acc0 -= 1; } }
  if (frameCount % 6 === 1 || !psd0) psd0 = welchPsd(sumBuf0, NSEG0);
  // ---- 左：リズムごとの波形（いちばん新しい 4 秒）
  let x0 = 150, w = Math.min(560, width * 0.44), n = 4 * FS, i0 = NBUF0 - n, uvpp = 1.6;
  for (let b = 0; b < 5; b++) {
    let y = 150 + b * 78, on = b === sel0;
    if (on) { noStroke(); fill(40, 44, 82); rect(24, y - 36, x0 + w - 14, 72, 6); }
    noStroke(); fill(...BAND_COL[b]); textSize(26); textAlign(LEFT, CENTER); text(BAND_NAMES[b], 36, y - 8);
    fill(...(on ? INK : DIMC)); textSize(12); text((b + 1) + '：' + BAND_LO[b] + '〜' + BAND_HI[b] + ' Hz', 66, y - 12);
    text('量 ' + amps0[b] + ' µV', 66, y + 6);
    fill(...LINEC); rect(36, y + 20, 100, 5, 2); fill(...BAND_COL[b]); rect(36, y + 20, (100 * amps0[b]) / 60, 5, 2);
    stroke(...LINEC); strokeWeight(1); line(x0, y, x0 + w, y);
    traceRow(bufs0[b], x0, y, w, uvpp, BAND_COL[b], 1.5, i0, n);
  }
  let ys = 150 + 5 * 78 + 40;
  noStroke(); fill(...INK); textSize(15); textAlign(LEFT, CENTER); text('足した波', 36, ys - 10);
  fill(...DIMC); textSize(12); text('（電極に出る「脳波」）', 36, ys + 10); text('RMS ' + fmtN(rmsOf(sumBuf0), 1) + ' µV', 36, ys + 28);
  stroke(...LINEC); strokeWeight(1); line(x0, ys, x0 + w, ys);
  traceRow(sumBuf0, x0, ys, w, uvpp, INK, 1.5, i0, n);
  scaleBar(x0 + 8, ys + 96, 50, uvpp, 1, w / 4);
  note('標本化 ' + FS + ' Hz（1 秒に ' + FS + ' 点）。横は 4 秒ぶん' + (running0 ? '' : '　― 止めています'), x0 + 150, ys + 96, DIMC, 13);
  // ---- 右：パワースペクトル
  let gx = x0 + w + 80, g = { x: gx, y: 140, w: width - gx - 40, h: 360, x0: 0, x1: 50, y0: 0, y1: 1 };
  let mx = 1; for (let k = 1; k < psd0.length; k++) if ((k * FS) / NSEG0 <= 50) mx = Math.max(mx, psd0[k]);
  psdMax0 += (mx * 1.15 - psdMax0) * 0.08; g.y1 = psdMax0;
  plotAxes(g, '周波数 [Hz]', 'パワースペクトル [µV²/Hz]（足した波、最近の約 8 秒）', [0, 4, 8, 13, 30, 50], [0, +psdMax0.toPrecision(2)]);
  for (let b = 0; b < 5; b++) {
    let xa = gX(g, BAND_LO[b]), xb = gX(g, Math.min(50, BAND_HI[b]));
    noStroke(); fill(BAND_COL[b][0], BAND_COL[b][1], BAND_COL[b][2], b === sel0 ? 60 : 26); rect(xa, g.y, xb - xa, g.h);
    fill(...BAND_COL[b]); textSize(18); textAlign(CENTER, TOP); text(BAND_NAMES[b], (xa + xb) / 2, g.y + 6);
  }
  let fs = [], ps = []; for (let k = 0; k < psd0.length && (k * FS) / NSEG0 <= 50; k++) { fs.push((k * FS) / NSEG0); ps.push(psd0[k]); }
  drawCurve(g, ps, INK, 2, fs);
  // ---- 右下：帯域ごとのパワー（スペクトルを帯域の中で足したもの）
  let by = g.y + g.h + 70, tot = 0, bp = [];
  for (let b = 0; b < 5; b++) { bp.push(psdBand(psd0, NSEG0, BAND_LO[b], BAND_HI[b])); tot += bp[b]; }
  note('帯域ごとのパワー [µV²]（帯域の中のスペクトルの面積）と、5 つの中での割合', gx, by, INK, 13);
  for (let b = 0; b < 5; b++) {
    let yy = by + 16 + b * 24;
    noStroke(); fill(...BAND_COL[b]); textSize(15); textAlign(LEFT, CENTER); text(BAND_NAMES[b], gx, yy + 8);
    fill(...LINEC); rect(gx + 26, yy + 3, 240, 11, 3); fill(...BAND_COL[b]); rect(gx + 26, yy + 3, (240 * bp[b]) / Math.max(1e-9, tot), 11, 3);
    fill(...INK); textSize(13); text(fmtN(bp[b], 0) + ' µV²　' + fmtN((100 * bp[b]) / Math.max(1e-9, tot), 0) + ' %', gx + 276, yy + 8);
  }
  note('量（RMS）を 2 倍にすると、パワーは 4 倍になる（パワー = 振幅の 2 乗）', gx, by + 16 + 5 * 24 + 16, DIMC, 13);
  note('合成した信号です（本物の脳波の記録ではありません）', gx, by + 16 + 5 * 24 + 36, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key >= '1' && key <= '5') sel0 = +key - 1;
  if (key === UP_ARROW) amps0[sel0] = Math.min(60, amps0[sel0] + 2);
  if (key === DOWN_ARROW) amps0[sel0] = Math.max(0, amps0[sel0] - 2);
  if (key === '0') bgOn0 = !bgOn0;
  if (key === 'z' || key === 'Z') amps0 = [8, 6, 40, 6, 2];     // 模型：目を閉じて安静（α が強い）
  if (key === 'x' || key === 'X') amps0 = [50, 12, 4, 2, 0];    // 模型：深いねむり（δ が強い）
  if (key === 'c' || key === 'C') amps0 = [6, 6, 6, 16, 6];     // 模型：考えごと（β・γ が相対的に強い）
  if (key === ' ') running0 = !running0;
  if (key === 'r' || key === 'R') resetAll();
  return false;
}

// やってみよう
// 1. 3（α）を選んで ↑ で量を増やそう。足した波の中に、1 秒に約 10 回のゆれが見えてくる？ スペクトルの山はどこ？
// 2. Z・X・C の 3 つの模型で、足した波の「見た目」とスペクトルはどう変わる？
// 3. 0 で背景ノイズを切ると、スペクトルの低い周波数のところはどう変わる？
// 4. ★ BAND_Q（道具の中）の α の 6 を 20 にすると、α の波はどう変わる？（山が鋭い = 周波数がそろう）

// ---- 自己テスト（合成した信号だけを使う。終わったら乱数の位置を戻す）
function selfTest() {
  selfTestResults = [];
  rngPush(7);
  let n = 15000, recs = [], peaks = [], rmss = [];
  for (let b = 0; b < 5; b++) {
    let r = bandRhythm(b), x = new Float64Array(n); for (let i = 0; i < n; i++) x[i] = rhythmStep(r);
    recs.push(x); rmss.push(rmsOf(x)); peaks.push(psdPeak(welchPsd(x, 1024), 1024, 0, 125));
  }
  check('5 つのリズムのスペクトルの山が、それぞれの帯域の中にある（' + peaks.map((v) => fmtN(v, 1)).join('・') + ' Hz、60 秒の記録）', peaks.every((f, b) => f > BAND_LO[b] && f < BAND_HI[b]));
  check('リズムの大きさ（RMS）が、決めた量の ±15 % 以内（量 1 に対して ' + rmss.map((v) => fmtN(v, 2)).join('・') + '）', rmss.every((v) => Math.abs(v - 1) < 0.15));
  let gains = [0, 1, 2, 3, 4].map((b) => bqGain(bqMake('bp', BAND_F0[b], BAND_Q[b]), BAND_F0[b]));
  let side = bqGain(bqMake('bp', 10, 6), 6) < 0.3 && bqGain(bqMake('bp', 10, 6), 20) < 0.3;
  check('帯域通過フィルタの利得は中心の周波数で 1（誤差 1e-9 以内）、となりの帯域（6 Hz・20 Hz）では 0.3 未満', gains.every((v) => near(v, 1, 1e-9)) && side);
  let mix = new Float64Array(n), want = 0;
  for (let b = 0; b < 5; b++) { want += (AMP_START[b] * rmss[b]) ** 2; for (let i = 0; i < n; i++) mix[i] += AMP_START[b] * recs[b][i]; }
  let got = rmsOf(mix) ** 2;
  check('別々のリズムを足すと、パワーはほぼ足し算になる（' + fmtN(got, 0) + ' と ' + fmtN(want, 0) + ' µV²、±10 %）', Math.abs(got - want) < 0.1 * want);
  let re = new Float64Array(256), im = new Float64Array(256), e1 = 0, e2 = 0;
  for (let i = 0; i < 256; i++) { re[i] = recs[2][i + 500]; e1 += re[i] * re[i]; }
  fftInPlace(re, im); for (let i = 0; i < 256; i++) e2 += (re[i] * re[i] + im[i] * im[i]) / 256;
  check('FFT のパーセバルの等式：Σ x² = (1/N) Σ |X|²（相対誤差 1e-9 以内）', Math.abs(e1 - e2) < 1e-9 * e1 && e1 > 0);
  let pk = pinkNew(), px = new Float64Array(n); for (let i = 0; i < n; i++) px[i] = pinkStep(pk);
  let pp = welchPsd(px, 1024), lo = psdBand(pp, 1024, 2, 4) / 2, hi = psdBand(pp, 1024, 20, 40) / 20, slope = Math.log(hi / lo) / Math.log(10);
  check('背景ノイズは 1/f に近い：周波数が 10 倍（3 → 30 Hz）で密度が約 1/10（傾き ' + fmtN(slope, 2) + '、−1.4〜−0.6）', slope > -1.4 && slope < -0.6 && Math.abs(rmsOf(px) - 1) < 0.2);
  rngPop();
  let mk = (seed) => { rngPush(seed); let r = bandRhythm(2), o = []; for (let i = 0; i < 400; i++) o.push(rhythmStep(r)); rngPop(); return intHash([o]); };
  check('同じ種なら同じ波形（1e-6 に丸めたハッシュが一致）、ちがう種ならちがう', mk(5) === mk(5) && mk(5) !== mk(6));
  reportSelfTest();
}

// ==================================================
// ここから下は「脳をはかる道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夜の記録室：藍色の部屋、ラベンダーの波形、オレンジの合図）
const NIGHT = [20, 22, 43];              // 背景（夜の藍色）
const INK = [236, 232, 224];             // 文字（オフホワイト）
const LAV = [178, 160, 255], ORANGE = [255, 160, 88], TEAL = [104, 204, 222], OKC = [112, 214, 152], BADC = [255, 112, 112];
const DIMC = [156, 159, 194], PANEL = [30, 33, 62], LINEC = [70, 74, 116];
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
function nightBg() { background(...NIGHT); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ「脳波」をくり返せる）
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
// ---- 統計の小さな道具
function rmsOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * a[i]; return a.length ? Math.sqrt(s / a.length) : 0; }
function varOf(a) { let m = meanOf(a), s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - m) * (a[i] - m); return a.length ? s / a.length : 0; }
function corrOf(a, b) {                // 相関係数（−1〜1）
  let ma = meanOf(a), mb = meanOf(b), sab = 0, saa = 0, sbb = 0;
  for (let i = 0; i < a.length; i++) { let x = a[i] - ma, y = b[i] - mb; sab += x * y; saa += x * x; sbb += y * y; }
  return saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : 0;
}
function intHash(arrs) {               // 値を 1e-6 に丸めた整数の列のハッシュ（FNV-1a 32 ビット）。同じ中身なら同じ数
  let h = 0x811c9dc5;
  for (let a of arrs) for (let i = 0; i < a.length; i++) { let q = Math.round(a[i] * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
// ---- ディジタルフィルタ（2 次の IIR = バイカッド。係数は RBJ の「クックブック」の形）。標本化周波数 FS = 250 Hz
const FS = 250;                        // 脳波計の標本化周波数 [Hz]（1 秒に 250 点）
function bqMake(type, f0, q) {         // type：'bp' 帯域通過（f0 で利得 1）／'lp' 低域通過／'hp' 高域通過／'notch' f0 だけ消す
  let w0 = (2 * Math.PI * f0) / FS, c = Math.cos(w0), al = Math.sin(w0) / (2 * q), b0, b1, b2, a0 = 1 + al;
  if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; }
  else if (type === 'lp') { b1 = 1 - c; b0 = b2 = (1 - c) / 2; }
  else if (type === 'hp') { b1 = -(1 + c); b0 = b2 = (1 + c) / 2; }
  else { b0 = 1; b1 = -2 * c; b2 = 1; }
  return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: (-2 * c) / a0, a2: (1 - al) / a0, x1: 0, x2: 0, y1: 0, y2: 0 };
}
function bqStep(f, x) {                // 1 点入れて 1 点出す：y[n] = b0·x[n] + b1·x[n−1] + b2·x[n−2] − a1·y[n−1] − a2·y[n−2]
  let y = f.b0 * x + f.b1 * f.x1 + f.b2 * f.x2 - f.a1 * f.y1 - f.a2 * f.y2;
  f.x2 = f.x1; f.x1 = x; f.y2 = f.y1; f.y1 = y; return y;
}
function bqReset(f) { f.x1 = f.x2 = f.y1 = f.y2 = 0; }
function bqRun(f, arr) { bqReset(f); let o = new Float64Array(arr.length); for (let i = 0; i < arr.length; i++) o[i] = bqStep(f, arr[i]); bqReset(f); return o; }
function bqGain(f, freq) {             // 周波数 freq [Hz] での利得 |H|
  let w = (2 * Math.PI * freq) / FS, c1 = Math.cos(w), s1 = Math.sin(w), c2 = Math.cos(2 * w), s2 = Math.sin(2 * w);
  let nr = f.b0 + f.b1 * c1 + f.b2 * c2, ni = -(f.b1 * s1 + f.b2 * s2), dr = 1 + f.a1 * c1 + f.a2 * c2, di = -(f.a1 * s1 + f.a2 * s2);
  return Math.hypot(nr, ni) / Math.hypot(dr, di);
}
function bqNoiseGain(f) {              // 白色ノイズ（RMS 1）を通したときの出力の RMS = √(Σ h[n]²)（h はインパルス応答）
  let g = { b0: f.b0, b1: f.b1, b2: f.b2, a1: f.a1, a2: f.a2, x1: 0, x2: 0, y1: 0, y2: 0 }, s = 0;
  for (let n = 0; n < 6000; n++) { let h = bqStep(g, n === 0 ? 1 : 0); s += h * h; }
  return Math.sqrt(s);
}
// ---- 高速フーリエ変換（基数 2）と、パワースペクトル（ウェルチ法：ハン窓、半分ずつ重ねて平均）
function fftInPlace(re, im) {          // 長さは 2 のべき。その場で書きかえる
  let n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit;
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    let ang = (-2 * Math.PI) / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        let a = i + k, b = a + len / 2, xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr;
        re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
        let t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
}
function segPsd(x, start, nseg, useHann) {   // 1 区間の片側パワースペクトル密度 [単位²/Hz]。全部の周波数で足して df をかけると、区間の 2 乗平均（窓の重みつき）
  let re = new Float64Array(nseg), im = new Float64Array(nseg), ws = 0;
  for (let i = 0; i < nseg; i++) { let w = useHann ? 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / nseg) : 1; re[i] = x[start + i] * w; ws += w * w; }
  fftInPlace(re, im);
  let p = new Float64Array(nseg / 2 + 1);
  for (let k = 0; k <= nseg / 2; k++) p[k] = ((k === 0 || k === nseg / 2 ? 1 : 2) * (re[k] * re[k] + im[k] * im[k])) / (ws * FS);
  return p;
}
function welchPsd(x, nseg) {           // 長い記録を nseg 点の区間（半分ずつ重ねる）に分け、スペクトルを平均する。p[k] は周波数 k·FS/nseg
  let p = new Float64Array(nseg / 2 + 1), cnt = 0;
  for (let s = 0; s + nseg <= x.length; s += nseg / 2) { let q = segPsd(x, s, nseg, true); for (let k = 0; k < p.length; k++) p[k] += q[k]; cnt++; }
  if (cnt) for (let k = 0; k < p.length; k++) p[k] /= cnt;
  return p;
}
function psdBand(p, nseg, f1, f2) {    // f1 ≤ f < f2 の帯域のパワー [単位²]（密度 × 周波数の刻み df の和）
  let df = FS / nseg, s = 0;
  for (let k = 0; k < p.length; k++) { let f = k * df; if (f >= f1 && f < f2) s += p[k] * df; }
  return s;
}
function psdPeak(p, nseg, f1, f2) {    // f1〜f2 でいちばん強い周波数 [Hz]
  let df = FS / nseg, bk = -1;
  for (let k = 0; k < p.length; k++) { let f = k * df; if (f >= f1 && f <= f2 && (bk < 0 || p[k] > p[bk])) bk = k; }
  return bk * df;
}
// ---- 合成の脳波：リズム = 白色ノイズを共振するバイカッド（帯域通過）に通したもの。背景 = 1/f に近いノイズ
// （本物の記録は使わない。振幅の単位は µV）
const BAND_NAMES = ['δ', 'θ', 'α', 'β', 'γ'];
const BAND_LO = [0.5, 4, 8, 13, 30], BAND_HI = [4, 8, 13, 30, 45];   // 帯域の境目 [Hz]（教科書によって少しちがう）
const BAND_F0 = [2, 6, 10, 20, 38], BAND_Q = [1.5, 4, 6, 4, 6];      // 各リズムの中心の周波数と鋭さ Q
const BAND_COL = [[122, 150, 255], [104, 204, 222], [178, 160, 255], [255, 160, 88], [255, 118, 160]];
function rhythmNew(f0, q) { let f = bqMake('bp', f0, q); return { f, g: 1 / bqNoiseGain(f) }; }
function rhythmStep(r) { return bqStep(r.f, randn()) * r.g; }        // RMS がほぼ 1 のリズムを 1 点
function bandRhythm(b) { return rhythmNew(BAND_F0[b], BAND_Q[b]); }
function pinkNew() {                   // 1/f に近いノイズ（1 次の低域通過 3 つの和）+ 0.5 Hz の高域通過（アンプの時定数のかわり）
  let p = { s0: 0, s1: 0, s2: 0, hp: bqMake('hp', 0.5, 0.707), g: 1 };
  let q = { s0: 0, s1: 0, s2: 0, hp: bqMake('hp', 0.5, 0.707), g: 1 }, s = 0;
  for (let n = 0; n < 20000; n++) { let h = pinkRaw(q, n === 0 ? 1 : 0); s += h * h; }
  p.g = 1 / Math.sqrt(s); return p;
}
function pinkRaw(p, w) {
  p.s0 = 0.99765 * p.s0 + w * 0.099046; p.s1 = 0.963 * p.s1 + w * 0.2965164; p.s2 = 0.57 * p.s2 + w * 1.0526913;
  return bqStep(p.hp, p.s0 + p.s1 + p.s2 + w * 0.1848);
}
function pinkStep(p) { return pinkRaw(p, randn()) * p.g; }           // RMS がほぼ 1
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
function traceRow(arr, x, y, w, uvPerPx, col, sw, i0, n) {   // 脳波計の 1 行：arr[i0 .. i0+n) を横幅 w に。たては uvPerPx [µV/ピクセル]、上がプラス
  i0 = i0 || 0; n = n || arr.length - i0; let stride = Math.max(1, Math.floor(n / w)), pts = [];
  for (let i = 0; i < n; i += stride) { let v = arr[i0 + i]; if (isFinite(v)) pts.push([x + (i / n) * w, y - clampv(v / uvPerPx, -400, 400)]); }
  stroke(...col); strokeWeight(sw || 1.5); polyline(pts);
}
function scaleBar(x, y, uv, uvPerPx, sec, pxPerSec) {   // めもり：たて uv [µV]、横 sec [秒]
  stroke(...INK); strokeWeight(2); line(x, y, x, y - uv / uvPerPx); line(x, y, x + sec * pxPerSec, y);
  noStroke(); fill(...INK); textSize(12); textAlign(LEFT, BASELINE); text(uv + ' µV', x + 6, y - uv / uvPerPx / 2 + 4); text(sec + ' 秒', x + 4, y + 15);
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
