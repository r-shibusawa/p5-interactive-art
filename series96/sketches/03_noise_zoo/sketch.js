// ============================================
// 03 雑音の動物園 ─ 心電図（模型、fs = 1000 Hz）に混ざる 5 種類の雑音（どれも模型）を、1 つずつ足したり引いたりする。
// ① 電源のハム（50 / 60 Hz）② 基線のゆれ（呼吸、0.25 Hz ほど）③ 筋電の混入（20〜450 Hz）④ 体の動き（電極がずれてゆれる）⑤ 白色雑音。
// 「設定の SNR」になるように、入っている雑音をまとめて同じ倍率で大きく／小さくし、きれいな信号とくらべて SNR（dB）を測る。
// SNR = 10·log10（信号のパワー ÷ 雑音のパワー）。10 dB 下がると雑音のパワーは 10 倍、大きさ（RMS）は約 3.16 倍
// 1〜5 雑音を入れる／はずす　A 全部入れる　0 全部はずす　← → 設定の SNR　H ハム 50 / 60 Hz　スペース 止める／動かす　S 画像を保存
// ============================================

const FS03 = 1000, DUR03 = 20;           // ★ サンプリング周波数（Hz）、長さ（秒）
const WT03 = [1, 1.5, 0.6, 1.2, 0.5];    // ★ 5 種類の雑音の大きさの比（RMS）
const NAME03 = ['電源のハム', '基線のゆれ（呼吸）', '筋電の混入', '体の動き', '白色雑音'];
const BAND03 = ['50 / 60 Hz の 1 本', '0.5 Hz より下', '20〜450 Hz に広く', '2〜5 Hz のゆれ（ときどき）', 'すべての周波数に同じ強さ'];
const CURE03 = ['ノッチ（07）・適応フィルタ（11）', 'ハイパス（06）', 'ローパス（06）。帯が重なり取りきれない', '帯が心電図と重なる → 電極の固定', '加算平均（09）・帯をしぼる'];
const COL03 = [[255, 186, 66], [102, 204, 238], [255, 112, 104], [200, 150, 255], [146, 168, 156]];   // 雑音ごとの色
let on03 = [true, true, false, false, true], snr03 = 6, humF03 = 50, run03 = true, tNow03 = 0, clean03, parts03 = null, mixed03, scale03 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  clean03 = ecgWave(FS03 * DUR03, FS03, beatTimes(DUR03, 72, 0.03, 5));
  parts03 = makeParts(FS03 * DUR03, FS03, 31, humF03);
  rebuild03();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function makeParts(n, fs, seed, humF) {  // 5 種類の雑音。どれも RMS = 1（ハムは振幅 √2 の正弦波、白色雑音は分散 1）
  let hum = new Float64Array(n), base = new Float64Array(n), mot = new Float64Array(n);
  for (let i = 0; i < n; i++) { let t = i / fs; hum[i] = Math.SQRT2 * Math.sin(2 * Math.PI * humF * t); base[i] = Math.sin(2 * Math.PI * 0.25 * t) + 0.5 * Math.sin(2 * Math.PI * 0.07 * t + 1); }
  rngPush(seed); let t = 1 + 2 * rnd();  // 体の動き：2〜6 秒おきに、電極がずれて 2〜5 Hz でゆれながら静まる
  while (t < n / fs) {
    let a = (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd()), tau = 0.15 + 0.25 * rnd(), f0 = 2 + 3 * rnd(), i0 = Math.floor(t * fs);
    for (let i = i0; i < Math.min(n, i0 + 3 * fs); i++) { let u = (i - i0) / fs; mot[i] += a * Math.exp(-u / tau) * Math.sin(2 * Math.PI * f0 * u); }
    t += 2 + 4 * rnd();
  }
  rngPop();
  let m = meanOf(mot); for (let i = 0; i < n; i++) mot[i] -= m;
  return [hum, unitRms(base), emgNoise(n, fs, seed + 1), unitRms(mot), whiteNoise(n, seed + 2)];
}
function noiseScale(clean, on, wts, snr) {   // 設定の SNR になる倍率：雑音どうしは無関係と考えて、パワー（RMS の 2 乗）を足す
  let ps = Math.pow(rmsOf(clean), 2), sw = 0; for (let k = 0; k < wts.length; k++) if (on[k]) sw += wts[k] * wts[k];
  return sw > 0 ? Math.sqrt(ps / Math.pow(10, snr / 10) / sw) : 0;
}
function mixNoise(clean, parts, on, wts, snr) {
  let sc = noiseScale(clean, on, wts, snr), o = new Float64Array(clean.length);
  for (let i = 0; i < o.length; i++) { let v = clean[i]; for (let k = 0; k < parts.length; k++) if (on[k]) v += sc * wts[k] * parts[k][i]; o[i] = v; }
  return o;
}
function rebuild03() { scale03 = noiseScale(clean03, on03, WT03, snr03); mixed03 = mixNoise(clean03, parts03, on03, WT03, snr03); }
function niceTop(v) { let p = Math.pow(10, Math.floor(Math.log10(v))), m = v / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; }

function draw() {
  screenBg();
  let nOn = on03.filter((v) => v).length;
  hudTitle('雑音の動物園：5 種類の雑音を足し引きして、SNR（dB）を測る', '1〜5 雑音を入れる／はずす　A 全部　0 なし　← → 設定の SNR = ' + snr03 + ' dB　H ハム ' + humF03 + ' Hz　スペース 止める／動かす　S 画像を保存　fs = ' + FS03 + ' Hz');
  if (run03) tNow03 = (tNow03 + deltaTime / 1000) % (DUR03 - 4);
  let i0 = Math.floor(tNow03 * FS03), nW = 4 * FS03, t0 = i0 / FS03, tk = [0, 1, 2, 3].map((k) => Math.ceil(t0) + k);
  let gM = { x: 70, y: 125, w: 640, h: 150, x0: t0, x1: t0 + 4, y0: -1.2, y1: 1.8 };
  plotAxes(gM, '', '測った信号 = 心電図（模型）+ 雑音（mV）　うすい線 = きれいな心電図', tk, [-1, 0, 1]);
  drawTrace(gM, mixed03, GREEN, 1.2, i0, nW, FS03, t0); drawTrace(gM, clean03, INK, 1, i0, nW, FS03, t0);
  let wmax = 0; for (let k = 0; k < 5; k++) if (on03[k]) wmax = Math.max(wmax, WT03[k]);
  let yr = niceTop(Math.max(0.05, 2.5 * scale03 * Math.max(wmax, 0.5)));
  for (let k = 0; k < 5; k++) {
    let g = { x: 70, y: 322 + k * 86, w: 640, h: 54, x0: t0, x1: t0 + 4, y0: -yr, y1: yr };
    plotAxes(g, k === 4 ? '時間（秒）' : '', (k + 1) + '  ' + NAME03[k] + (on03[k] ? '（mV）　RMS = ' + fmtN(1000 * scale03 * WT03[k], 0) + ' µV' : '　─ 入っていない'), k === 4 ? tk : [], [-yr, 0, yr]);
    if (on03[k]) { let a = new Float64Array(nW), sc = scale03 * WT03[k]; for (let i = 0; i < nW; i++) a[i] = sc * parts03[k][i0 + i]; drawTrace(g, a, COL03[k], 1.2, 0, nW, FS03, t0); }
  }
  // ---- 右：表と SNR
  let bx = 770, by = 140, measured = nOn ? snrDb(clean03, mixed03) : Infinity;
  note('雑音（どれも模型）　どこにいるか（周波数）　→ 取り方', bx, by - 12, INK, 13);
  for (let k = 0; k < 5; k++) {
    let y = by + k * 62; panelBox(bx, y, 450, 54);
    noStroke(); fill(...(on03[k] ? COL03[k] : LINEC)); rect(bx, y, 6, 54, 3);
    note((k + 1) + '  ' + NAME03[k] + (on03[k] ? '' : '（なし）'), bx + 16, y + 21, on03[k] ? INK : DIMC, 14); note(BAND03[k], bx + 220, y + 21, on03[k] ? COL03[k] : DIMC, 13);
    note('→ ' + CURE03[k], bx + 16, y + 43, DIMC, 12);
  }
  let sy = by + 5 * 62 + 28;
  note('測った SNR = ' + (nOn ? fmtN(measured, 2) + ' dB' : '∞（雑音なし）') + '　　設定 = ' + snr03 + ' dB', bx, sy, GREEN, 18);
  note('信号の RMS = ' + fmtN(1000 * rmsOf(clean03), 0) + ' µV　　雑音の RMS（合計）= ' + fmtN(1000 * rmsOf(mixed03.map((v, i) => v - clean03[i])), 0) + ' µV', bx, sy + 28, INK, 14);
  note('SNR = 10·log10（信号のパワー ÷ 雑音のパワー）。パワー = RMS の 2 乗', bx, sy + 58, DIMC, 13);
  note('雑音どうしが無関係なら、パワーはそのまま足せる（RMS は足せない）。', bx, sy + 80, DIMC, 13);
  note('測った値が設定と少しずれるのは、長さが有限で雑音どうしが少し似るから', bx, sy + 100, DIMC, 13);
  note('きれいな信号がわかるのは合成だから。本物の計測では SNR は推定する', bx, sy + 130, DIMC, 13);
  // パワーの分け前
  let sw = 0; for (let k = 0; k < 5; k++) if (on03[k]) sw += WT03[k] * WT03[k];
  let x = bx; note('雑音のパワーの分け前', bx, sy + 166, INK, 13);
  for (let k = 0; k < 5; k++) if (on03[k]) { let w = (450 * WT03[k] * WT03[k]) / sw; noStroke(); fill(...COL03[k]); rect(x, sy + 176, w - 1, 14); if (w > 26) note(String(k + 1), x + w / 2 - 4, sy + 188, BGC, 12); x += w; }
  drawSelfTest();
}
function keyPressed() {
  let k = '12345'.indexOf(key);
  if (key.length === 1 && k >= 0) on03[k] = !on03[k];
  if (key === 'a' || key === 'A') on03 = [true, true, true, true, true];
  if (key === '0') on03 = [false, false, false, false, false];
  if (key === RIGHT_ARROW) snr03 = Math.min(30, snr03 + 2);
  if (key === LEFT_ARROW) snr03 = Math.max(-10, snr03 - 2);
  if (key === 'h' || key === 'H') { humF03 = humF03 === 50 ? 60 : 50; parts03 = makeParts(FS03 * DUR03, FS03, 31, humF03); }
  if (key === ' ') run03 = !run03;
  if (key === 's' || key === 'S') saveCanvas('noise_zoo', 'png');
  rebuild03();
  return false;
}

// やってみよう
// 1. 0 で全部はずしてから、1〜5 を 1 つずつ入れよう。同じ SNR でも、波形の「読みにくさ」は雑音の種類でちがう？
// 2. ← で SNR を 0 dB にしよう（信号と雑音のパワーが同じ）。R 波はまだ見える？ P 波や T 波は？
// 3. SNR を 20 dB から 0 dB に下げると、雑音の RMS は何倍になる？（20 dB = パワー 100 倍 = 大きさ 10 倍）
// 4. ★ WT03 を [0, 0, 1, 0, 0]（筋電だけ）にして、06 のローパスで取れるか予想しよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let dur = 60, n = dur * 1000, c = ecgWave(n, 1000, beatTimes(dur, 72, 0.03, 5)), p = makeParts(n, 1000, 31, 50), all = [true, true, true, true, true];
  check('5 種類の雑音はどれも RMS = 1（± 2 %）にそろえてある', p.length === 5 && p.every((a) => near(rmsOf(a), 1, 0.02)));
  let worst = 0; for (let s of [0, 10, 20]) worst = Math.max(worst, Math.abs(snrDb(c, mixNoise(c, p, all, WT03, s)) - s));
  check('60 秒の記録で全部入れると、測った SNR = 設定の SNR（0・10・20 dB、差は最大 ' + fmtN(worst, 2) + ' dB < 0.3 dB）', worst < 0.3 && worst > 0);
  let h = Math.abs(snrDb(c, mixNoise(c, p, [true, false, false, false, false], WT03, 12)) - 12);
  check('ハムだけなら、測った SNR は設定と 0.05 dB 以内（差 ' + fmtN(h, 3) + ' dB）', h < 0.05);
  let none = mixNoise(c, p, [false, false, false, false, false], WT03, 0), same = true; for (let i = 0; i < n; i += 97) if (none[i] !== c[i]) same = false;
  check('全部はずすと、測った信号はきれいな心電図そのもの', same && noiseScale(c, [false, false, false, false, false], WT03, 0) === 0);
  let r = noiseScale(c, all, WT03, 0) / noiseScale(c, all, WT03, 20);
  check('SNR を 20 dB 下げると雑音の大きさは 10 倍（1e-9 以内）', near(r, 10, 1e-9));
  let s50 = 0; for (let i = 0; i < 1000; i++) s50 += p[0][i] * Math.sin((2 * Math.PI * 50 * i) / 1000);
  let emgLow = rmsOf(bqRun(bqMake('lp', 1000, 5, 0.707), p[2]), 2000, n - 2000), baseHigh = rmsOf(bqRun(bqMake('hp', 1000, 5, 0.707), p[1]), 5000, n - 5000);
  check('すみか：ハムは 50 Hz の正弦波（振幅 √2）、筋電は 5 Hz より下に ' + fmtN(100 * emgLow, 1) + ' % しかなく、基線のゆれは 5 Hz より上に ' + fmtN(100 * baseHigh, 2) + ' % しかない', near((2 * s50) / 1000, Math.SQRT2, 1e-9) && emgLow < 0.1 && baseHigh < 0.05);
  let q1 = makeParts(4000, 1000, 31, 50), q2 = makeParts(4000, 1000, 31, 50), q3 = makeParts(4000, 1000, 32, 50);
  check('同じ種なら同じ雑音（整数のハッシュが一致）、種を変えるとちがう', intHash(q1) === intHash(q2) && intHash(q1) !== intHash(q3));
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
// ---- 値を 1e-6 に丸めた整数の列のハッシュ（FNV-1a 32 ビット）。同じ中身なら同じ数
function intHash(arrs) {
  let h = 0x811c9dc5;
  for (let a of arrs) for (let i = 0; i < a.length; i++) { let q = Math.round(a[i] * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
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
