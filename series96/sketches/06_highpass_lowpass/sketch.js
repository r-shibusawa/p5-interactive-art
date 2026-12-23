// ============================================
// 06 取り除きすぎに注意 ─ 心電図（模型、fs = 1000 Hz）に、呼吸による基線のゆれ（0.25 Hz、0.3 mV）と筋電のような高周波雑音（0.05 mV）を足す。
// ハイパス（0.05 / 0.5 / 5 Hz）でゆれを、ローパス（150 / 40 / 15 Hz）で高周波雑音を取る。どちらも 2 次の IIR（RBJ の式、Q = 0.707）を 1 サンプルずつ計算。
// 遮断周波数を心電図の成分の中まで入れると、雑音は減るが波形そのものがゆがむ：5 Hz のハイパスは T 波と ST 部分を、15 Hz のローパスは R 波をこわす
// ← → ハイパスの遮断周波数　↑↓ ローパスの遮断周波数　スペース 止める／動かす　S 画像を保存　（フィルタの基本はシリーズ 5）
// ============================================

const FS06 = 1000, PRE06 = 20, DUR06 = 10;    // ★ サンプリング周波数（Hz）、助走（秒。フィルタが落ち着くまで捨てる分）、見せる長さ（秒）
const HPS06 = [0, 0.05, 0.5, 5];              // ★ ハイパスの遮断周波数（Hz。0 = なし）
const LPS06 = [0, 150, 40, 15];               // ★ ローパスの遮断周波数（Hz。0 = なし）
const WANDER06 = 0.3, EMG06 = 0.05;           // ★ 基線のゆれの大きさ（mV）、高周波雑音の RMS（mV）
let hi06 = 2, li06 = 2, run06 = true, tNow06 = 0, beats06, clean06, wand06, emgPart06, in06, out06, outC06, remW06 = 1, remE06 = 1, mC06, mF06, zoomA06, zoomB06;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  let p = parts06(6); beats06 = p.beats; clean06 = p.c; wand06 = p.w; emgPart06 = p.e;
  in06 = new Float64Array(clean06.length); for (let i = 0; i < in06.length; i++) in06[i] = clean06[i] + wand06[i] + emgPart06[i];
  rebuild06();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function parts06(seed) {                 // きれいな心電図・基線のゆれ・高周波雑音を別々に作る（助走つき）
  let n = FS06 * (PRE06 + DUR06), beats = beatTimes(PRE06 + DUR06, 72, 0.03, seed), c = ecgWave(n, FS06, beats), w = new Float64Array(n), e = emgNoise(n, FS06, seed + 60);
  for (let i = 0; i < n; i++) { w[i] = WANDER06 * Math.sin((2 * Math.PI * 0.25 * i) / FS06); e[i] *= EMG06; }
  return { beats, c, w, e };
}
function chain06(x, hf, lf) {            // ハイパス → ローパス の順に通す（0 なら通さない）
  let y = x;
  if (hf > 0) y = bqRun(bqMake('hp', FS06, hf, Math.SQRT1_2), y, true);
  if (lf > 0) y = bqRun(bqMake('lp', FS06, lf, Math.SQRT1_2), y, true);
  return y;
}
function chainMag(f, hf, lf) { return (hf > 0 ? bqMag(bqMake('hp', FS06, hf, Math.SQRT1_2), f, FS06) : 1) * (lf > 0 ? bqMag(bqMake('lp', FS06, lf, Math.SQRT1_2), f, FS06) : 1); }
function beatMeasure(y, beats) {         // 見せる区間の拍の平均。PQ 部分（R の 90 ms 前）を 0 として、R の高さ・ST のずれ（R の 100 ms 後）・T の高さ（mV）
  let r = 0, st = 0, tw = 0, k = 0;
  for (let tb of beats) if (tb > PRE06 + 0.5 && tb < PRE06 + DUR06 - 0.7) {
    let i = Math.round(tb * FS06), b = y[i - 90], m = -Infinity, mt = -Infinity;
    for (let j = i - 20; j <= i + 40; j++) m = Math.max(m, y[j]);
    for (let j = i + 150; j <= i + 350; j++) mt = Math.max(mt, y[j]);
    r += m - b; st += y[i + 100] - b; tw += mt - b; k++;
  }
  return { r: r / k, st: st / k, tw: tw / k, k };
}
function rebuild06() {
  let hf = HPS06[hi06], lf = LPS06[li06], i0 = PRE06 * FS06, n = DUR06 * FS06;
  out06 = chain06(in06, hf, lf); outC06 = chain06(clean06, hf, lf);
  remW06 = rmsOf(chain06(wand06, hf, lf), i0, n) / rmsOf(wand06, i0, n);
  remE06 = rmsOf(chain06(emgPart06, hf, lf), i0, n) / rmsOf(emgPart06, i0, n);
  mC06 = beatMeasure(clean06, beats06); mF06 = beatMeasure(outC06, beats06);
  let tb = beats06.find((t) => t > PRE06 + 4), ib = Math.round(tb * FS06);   // 1 拍の拡大：PQ 部分を 0 にそろえて重ねる
  zoomA06 = new Float64Array(800); zoomB06 = new Float64Array(800);
  for (let k = 0; k < 800; k++) { zoomA06[k] = clean06[ib - 300 + k] - clean06[ib - 90]; zoomB06[k] = outC06[ib - 300 + k] - outC06[ib - 90]; }
}
function fcName(f) { return f > 0 ? f + ' Hz' : 'なし'; }

function draw() {
  screenBg();
  let hf = HPS06[hi06], lf = LPS06[li06];
  hudTitle('取り除きすぎに注意：ハイパスとローパスで雑音を取ると、波形もゆがむ', '← → ハイパス = ' + fcName(hf) + '　↑↓ ローパス = ' + fcName(lf) + '　スペース 止める／動かす　S 画像を保存　fs = ' + FS06 + ' Hz、2 次の IIR（Q = 0.707）　（フィルタの基本はシリーズ 5）');
  if (run06) tNow06 = (tNow06 + deltaTime / 1000) % (DUR06 - 4);
  let k0 = Math.floor(tNow06 * FS06), i0 = PRE06 * FS06 + k0, nW = 4 * FS06, t0 = k0 / FS06, tk = [Math.ceil(t0), Math.ceil(t0) + 1, Math.ceil(t0) + 2, Math.ceil(t0) + 3];
  let gA = { x: 70, y: 125, w: 640, h: 130, x0: t0, x1: t0 + 4, y0: -0.7, y1: 1.5 };
  plotAxes(gA, '時間（秒）', '入力：心電図（模型）+ 基線のゆれ 0.25 Hz + 高周波雑音（mV）', tk, [-0.5, 0, 0.5, 1]);
  drawTrace(gA, in06, AMBER, 1.2, i0, nW, FS06, t0);
  let gB = { x: 70, y: 320, w: 640, h: 130, x0: t0, x1: t0 + 4, y0: -0.7, y1: 1.5 };
  plotAxes(gB, '時間（秒）', '出力：フィルタのあと（mV）　うすい線 = もとの心電図', tk, [-0.5, 0, 0.5, 1]);
  drawTrace(gB, clean06, DIMC, 1, i0, nW, FS06, t0); drawTrace(gB, out06, GREEN, 1.5, i0, nW, FS06, t0);
  // ---- 左下：周波数特性（同じ係数から。横軸は対数）
  let gH = { x: 70, y: 515, w: 640, h: 150, x0: 0.01, x1: 500, y0: -40, y1: 6, lx: true };
  plotAxes(gH, '周波数（Hz、対数）', '通しやすさ 20·log10|H(f)|（dB）　こはく色の帯 = 心電図の成分がある 0.05〜150 Hz', [0.01, 0.1, 1, 10, 100], [-40, -30, -20, -10, 0]);
  noStroke(); fill(AMBER[0], AMBER[1], AMBER[2], 26); rect(gX(gH, 0.05), gH.y, gX(gH, 150) - gX(gH, 0.05), gH.h);
  let pts = []; for (let k = 0; k <= 300; k++) { let f = 0.01 * Math.pow(50000, k / 300); pts.push([gX(gH, f), gY(gH, 20 * Math.log10(Math.max(1e-6, chainMag(f, hf, lf))))]); }
  stroke(...GREEN); strokeWeight(2); polyline(pts);
  stroke(...CYAN); strokeWeight(1); line(gX(gH, 0.25), gH.y, gX(gH, 0.25), gH.y + gH.h); note('ゆれ 0.25 Hz', gX(gH, 0.25) + 4, gH.y + gH.h - 8, CYAN, 12);
  // ---- 右上：1 拍の拡大（雑音なしの心電図だけを通したもの = フィルタによるゆがみ）
  let gZ = { x: 800, y: 125, w: 420, h: 250, x0: -0.3, x1: 0.5, y0: -0.45, y1: 1.1 };
  plotAxes(gZ, 'R 波からの時間（秒）', '1 拍の拡大（mV）：雑音なしの心電図を同じフィルタに通す', [-0.2, 0, 0.2, 0.4], [-0.4, 0, 0.4, 0.8]);
  drawTrace(gZ, zoomA06, DIMC, 1.5, 0, 800, FS06, -0.3); drawTrace(gZ, zoomB06, GREEN, 2, 0, 800, FS06, -0.3);
  stroke(...ROSE); strokeWeight(1); line(gX(gZ, 0.1), gZ.y + gZ.h * 0.45, gX(gZ, 0.1), gZ.y + gZ.h * 0.9); note('ST', gX(gZ, 0.1) + 4, gZ.y + gZ.h * 0.5, ROSE, 12);
  legend(1040, 145, [[DIMC, 'もとの心電図'], [GREEN, 'フィルタのあと']]);
  // ---- 右下：数字
  let tx = 800, ty = 450;
  note('波形のゆがみ（PQ 部分を 0 として測る。拍の平均）', tx, ty, INK, 14);
  note('　　　　　　　　もと　　　フィルタのあと', tx, ty + 26, DIMC, 13);
  let rows = [['R 波の高さ', mC06.r, mF06.r, 0.05], ['ST のずれ', mC06.st, mF06.st, 0.02], ['T 波の高さ', mC06.tw, mF06.tw, 0.03]];
  for (let k = 0; k < 3; k++) {
    let [nm, a, b, tol] = rows[k], bad = Math.abs(b - a) > tol, y = ty + 52 + k * 26;
    note(nm, tx, y, INK, 14); note(fmtN(a, 3) + ' mV', tx + 120, y, DIMC, 14); note(fmtN(b, 3) + ' mV' + (bad ? '　← ゆがんだ' : ''), tx + 220, y, bad ? ROSE : GREEN, 14);
  }
  note('残った雑音（もとの大きさに対する割合）', tx, ty + 150, INK, 14);
  note('基線のゆれ（0.25 Hz）　' + fmtN(100 * remW06, 1) + ' %　→ ' + fmtN(1000 * WANDER06 * Math.SQRT1_2 * remW06, 0) + ' µV RMS', tx, ty + 176, remW06 < 0.3 ? GREEN : AMBER, 14);
  note('高周波雑音（20〜450 Hz）　' + fmtN(100 * remE06, 1) + ' %　→ ' + fmtN(1000 * EMG06 * remE06, 0) + ' µV RMS', tx, ty + 202, remE06 < 0.3 ? GREEN : AMBER, 14);
  note('ハイパスは直流（0 Hz）を完全に止めるので、出力の平均は 0 になる。遮断周波数は「雑音より上、信号より下」に置きたいが、', 70, 738, DIMC, 13);
  note('心電図の成分は 0.05〜150 Hz に広がっているので、雑音と重なるところを切れば、信号も必ず少しけずれる（模型での数字）', 70, 760, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) hi06 = Math.min(HPS06.length - 1, hi06 + 1);
  if (key === LEFT_ARROW) hi06 = Math.max(0, hi06 - 1);
  if (key === UP_ARROW) li06 = Math.min(LPS06.length - 1, li06 + 1);
  if (key === DOWN_ARROW) li06 = Math.max(0, li06 - 1);
  if (key === ' ') run06 = !run06;
  if (key === 's' || key === 'S') saveCanvas('highpass_lowpass', 'png');
  rebuild06();
  return false;
}

// やってみよう
// 1. ハイパスを「なし → 0.05 → 0.5 → 5 Hz」と上げよう。基線のゆれが消えるのはどこから？ そのとき T 波と ST はどうなった？
// 2. ローパスを 15 Hz にすると高周波雑音はほとんど消える。かわりに R 波の高さは何 % になった？
// 3. ゆれ（0.25 Hz）も心電図の成分（0.05 Hz〜）も同じあたりにある。「全部は取れない」ことを周波数特性の図で説明しよう
// 4. ★ WANDER06 を 1.0 にしてみよう。0.5 Hz のハイパスで残るゆれは何 µV？ 2 回通す（4 次にする）とどうなるだろう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let hps = [0.05, 0.5, 5].map((f) => bqMake('hp', FS06, f, Math.SQRT1_2)), lps = [150, 40, 15].map((f) => bqMake('lp', FS06, f, Math.SQRT1_2));
  check('ハイパスは直流を通さない（3 つとも |H(0)| < 1e-9）。ローパスは直流をそのまま通す（|H(0)| = 1）', hps.every((c) => bqMag(c, 0, FS06) < 1e-9) && lps.every((c) => near(bqMag(c, 0, FS06), 1, 1e-9)));
  check('遮断周波数では |H| = 0.707（−3 dB、6 つとも ± 1e-6）', [0.05, 0.5, 5].every((f, k) => near(bqMag(hps[k], f, FS06), Math.SQRT1_2, 1e-6)) && [150, 40, 15].every((f, k) => near(bqMag(lps[k], f, FS06), Math.SQRT1_2, 1e-6)));
  let n = 12000, x = new Float64Array(n); for (let i = 0; i < n; i++) x[i] = Math.sin((2 * Math.PI * 1 * i) / FS06);
  let g = rmsOf(bqRun(hps[1], x), 6000, 6000) / rmsOf(x, 6000, 6000);
  check('1 Hz の正弦波を 0.5 Hz のハイパスに実際に通した大きさの比 = 係数から計算した |H(1)|（' + fmtN(g, 4) + '、差 < 1e-3）', near(g, bqMag(hps[1], 1, FS06), 1e-3) && g > 0.9 && g < 1);
  let p = parts06(6), m0 = beatMeasure(p.c, p.beats), mm = (hf, lf) => beatMeasure(chain06(p.c, hf, lf), p.beats);
  let r150 = mm(0, 150).r, r40 = mm(0, 40).r, r15 = mm(0, 15).r;
  check('ローパスを下げるほど R 波が低くなる：150 Hz ' + fmtN(r150, 3) + ' > 40 Hz ' + fmtN(r40, 3) + ' > 15 Hz ' + fmtN(r15, 3) + ' mV（150 Hz ならもとの 99 % 以上、15 Hz は 85 % 未満）', m0.k >= 8 && r150 > 0.99 * m0.r && r150 > r40 && r40 > r15 && r15 < 0.85 * m0.r);
  let h005 = mm(0.05, 0), h5 = mm(5, 0);
  check('ハイパス 0.05 Hz は波形をほぼ変えない（R・ST・T の差 < 0.01 mV）。5 Hz は T 波を半分以下にし、ST を 0.03 mV 以上ずらす', Math.abs(h005.r - m0.r) < 0.01 && Math.abs(h005.st - m0.st) < 0.01 && Math.abs(h005.tw - m0.tw) < 0.01 && h5.tw < 0.5 * m0.tw && Math.abs(h5.st - m0.st) > 0.03);
  let i0 = PRE06 * FS06, nn = DUR06 * FS06, rw = (hf) => rmsOf(chain06(p.w, hf, 0), i0, nn) / rmsOf(p.w, i0, nn);
  check('基線のゆれ（0.25 Hz）：0.05 Hz のハイパスでは 95 % 以上残り、0.5 Hz で 30 % 未満、5 Hz で 1 % 未満', rw(0.05) > 0.95 && rw(0.5) < 0.3 && rw(0.5) > 0.15 && rw(5) < 0.01);
  let re = (lf) => rmsOf(chain06(p.e, 0, lf), i0, nn) / rmsOf(p.e, i0, nn);
  check('高周波雑音：ローパスを下げるほど減る（150 Hz > 40 Hz > 15 Hz、15 Hz で 15 % 未満）', re(150) < 1 && re(150) > re(40) && re(40) > re(15) && re(15) < 0.15);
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
// ---- 2 次の IIR フィルタ（バイカッド）。係数は RBJ の式。y[n] = b0·x[n] + b1·x[n−1] + b2·x[n−2] − a1·y[n−1] − a2·y[n−2]
function bqMake(kind, fs, f0, Q) {     // kind = 'lp' ローパス / 'hp' ハイパス / 'bp' バンドパス（山の高さ 1）/ 'notch' ノッチ
  let w = (2 * Math.PI * f0) / fs, cw = Math.cos(w), al = Math.sin(w) / (2 * Q), b0, b1, b2, a0 = 1 + al;
  if (kind === 'lp') { b0 = (1 - cw) / 2; b1 = 1 - cw; b2 = b0; }
  else if (kind === 'hp') { b0 = (1 + cw) / 2; b1 = -(1 + cw); b2 = b0; }
  else if (kind === 'bp') { b0 = al; b1 = 0; b2 = -al; }
  else { b0 = 1; b1 = -2 * cw; b2 = 1; }
  return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: (-2 * cw) / a0, a2: (1 - al) / a0 };
}
function bqRun(c, x, warm) {           // 1 サンプルずつ計算（転置直接形 II）。warm = true なら、x[0] がずっと続いていたものとして始める
  let n = x.length, y = new Float64Array(n), z1 = 0, z2 = 0;
  if (warm && n) { let g = (c.b0 + c.b1 + c.b2) / (1 + c.a1 + c.a2), y0 = g * x[0]; z1 = y0 - c.b0 * x[0]; z2 = z1 - c.b1 * x[0] + c.a1 * y0; }
  for (let i = 0; i < n; i++) { let v = x[i], o = c.b0 * v + z1; z1 = c.b1 * v - c.a1 * o + z2; z2 = c.b2 * v - c.a2 * o; y[i] = o; }
  return y;
}
function bqMag(c, f, fs) {             // 周波数 f での通しやすさ |H(f)|（上と同じ係数から計算）
  let w = (2 * Math.PI * f) / fs, c1 = Math.cos(w), s1 = Math.sin(w), c2 = Math.cos(2 * w), s2 = Math.sin(2 * w);
  let nr = c.b0 + c.b1 * c1 + c.b2 * c2, ni = -(c.b1 * s1 + c.b2 * s2), dr = 1 + c.a1 * c1 + c.a2 * c2, di = -(c.a1 * s1 + c.a2 * s2);
  return Math.sqrt((nr * nr + ni * ni) / (dr * dr + di * di));
}
// ---- 大きさをはかる道具
function rmsOf(a, i0, n) { i0 = i0 || 0; n = n === undefined ? a.length - i0 : n; let s = 0; for (let i = i0; i < i0 + n; i++) s += a[i] * a[i]; return n > 0 ? Math.sqrt(s / n) : 0; }
function unitRms(a) { let r = rmsOf(a); if (r > 0) for (let i = 0; i < a.length; i++) a[i] /= r; return a; }
function snrDb(clean, noisy) {         // 信号対雑音比（dB）= 10·log10（きれいな信号のパワー ÷ 差のパワー）
  let ps = 0, pn = 0; for (let i = 0; i < clean.length; i++) { ps += clean[i] * clean[i]; let d = noisy[i] - clean[i]; pn += d * d; }
  return 10 * Math.log10(ps / Math.max(pn, 1e-300));
}
// ---- ほかの合成信号（模型）。どれも RMS = 1 にそろえて返すので、使う側で大きさ（mV・µV）を掛ける
function emgNoise(n, fs, seed) {       // 筋電図らしい雑音：白色雑音を 20 Hz〜（fs の 0.45 倍か 450 Hz）の帯だけ通す
  return unitRms(bqRun(bqMake('lp', fs, Math.min(450, 0.45 * fs), 0.707), bqRun(bqMake('hp', fs, 20, 0.707), whiteNoise(n, seed))));
}
function eegNoise(n, fs, seed, alpha) { // 脳波らしい信号：低い周波数ほど大きい雑音 + 10 Hz のアルファ波（alpha = 混ぜる強さ 0〜1）
  let w = bqRun(bqMake('hp', fs, 0.5, 0.707), bqRun(bqMake('lp', fs, 4, 0.5), whiteNoise(n, seed))), hi = bqRun(bqMake('lp', fs, 30, 0.707), whiteNoise(n, seed + 1));
  let al = unitRms(bqRun(bqMake('bp', fs, 10, 8), whiteNoise(n, seed + 2))); unitRms(w); unitRms(hi);
  let o = new Float64Array(n), a = alpha === undefined ? 0.6 : alpha;
  for (let i = 0; i < n; i++) o[i] = w[i] + 0.35 * hi[i] + 2 * a * al[i];
  return unitRms(o);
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
