// ============================================
// 10 ピークを数える ─ 心電図（模型、fs = 500 Hz、30 秒）の R 波を、「しきい値をこえたら 1 拍」と数える。
// 数えた直後の少しの間は次を探さない（不応期）ことで、同じ拍の 2 度数えや T 波の数えすぎを防ぐ。本当の拍の時刻（模型なので分かっている）と
// ± 50 ms で照らし合わせ、当たり TP・数えすぎ FP・見逃し FN から、感度 = TP / (TP + FN) と陽性的中率 = TP / (TP + FP) を計算する。
// 本物の検出器（パン–トンプキンス法 1985 など）は、バンドパス・微分・二乗・移動平均の前処理のあと、しきい値を自動で動かしている
// ↑↓ しきい値　← → 不応期　1 / 2 / 3 記録をえらぶ　F 前処理（5〜15 Hz のバンドパス）　N 新しい記録　スペース 止める／動かす　S 画像を保存
// ============================================

const FS10 = 500, DUR10 = 30, TOL10 = 0.05;   // ★ サンプリング周波数（Hz）、長さ（秒）、「当たり」とみなす時刻の差（秒）
const KIND10 = ['きれいな記録', '基線のゆれ + 筋電の混入（模型）', '高い T 波 + 体の動きのスパイク（模型）'];
let th10 = 0.6, refr10 = 0.2, kind10 = 1, seed10 = 10, pre10 = false, run10 = true, tNow10 = 0, raw10, x10, beats10, det10 = [], m10, curve10 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  rebuild10(true);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function record10(kind, seed) {          // 記録を作る。本当の R 波の時刻 beats も返す
  let n = FS10 * DUR10, beats = beatTimes(DUR10, 72, 0.05, seed), x = ecgWave(n, FS10, beats);
  if (kind >= 1) { let e = emgNoise(n, FS10, seed + 50); for (let i = 0; i < n; i++) x[i] += 0.15 * Math.sin((2 * Math.PI * 0.3 * i) / FS10) + 0.04 * e[i]; }
  if (kind >= 2) {
    for (let tb of beats) for (let i = Math.max(0, Math.round((tb + 0.05) * FS10)); i < Math.min(n, Math.round((tb + 0.45) * FS10)); i++) { let u = (i / FS10 - tb - 0.25) / 0.045; x[i] += 0.45 * Math.exp(-0.5 * u * u); }   // T 波を 0.75 mV に
    rngPush(seed + 99);
    for (let k = 0; k < 5; k++) { let tc = 2 + rnd() * (DUR10 - 4); for (let i = Math.round((tc - 0.05) * FS10); i < Math.round((tc + 0.05) * FS10); i++) { let u = (i / FS10 - tc) / 0.01; x[i] += 0.9 * Math.exp(-0.5 * u * u); } }   // スパイク 5 個
    rngPop();
  }
  return { x, beats };
}
function prefilter10(x) { return bqRun(bqMake('lp', FS10, 15, Math.SQRT1_2), bqRun(bqMake('hp', FS10, 5, Math.SQRT1_2), x, true), true); }   // 5〜15 Hz だけ通す（R 波のあたり）
function detectBeats(x, fs, th, refr) {  // しきい値 th を下から上にこえたら、その先 60 ms の中のいちばん高い点を 1 拍とする。そこから refr 秒は探さない
  let out = [], last = -1e9, n = x.length, hold = Math.round(0.06 * fs);
  for (let i = 1; i < n; i++) if (x[i] >= th && x[i - 1] < th && i - last >= refr * fs) {
    let b = i; for (let j = i; j < Math.min(n, i + hold); j++) if (x[j] > x[b]) b = j;
    out.push(b / fs); last = b;
  }
  return out;
}
function matchBeats(det, truth, tol) {   // 検出と本当の拍を 1 対 1 で組にする（差が tol 以内でいちばん近いもの）
  let used = truth.map(() => false), ok = [], tp = 0;
  for (let d of det) {
    let bi = -1, bd = tol;
    for (let k = 0; k < truth.length; k++) if (!used[k] && Math.abs(d - truth[k]) <= bd) { bd = Math.abs(d - truth[k]); bi = k; }
    if (bi >= 0) { used[bi] = true; tp++; ok.push(true); } else ok.push(false);
  }
  return { tp, fp: det.length - tp, fn: truth.length - tp, ok, used };
}
function sensOf(m) { return m.tp + m.fn > 0 ? m.tp / (m.tp + m.fn) : NaN; }   // 感度：本当の拍のうち、見つけた割合
function ppvOf(m) { return m.tp + m.fp > 0 ? m.tp / (m.tp + m.fp) : NaN; }     // 陽性的中率：数えたもののうち、本当の拍だった割合
function rebuild10(fresh) {
  if (fresh) { let r = record10(kind10, seed10); raw10 = r.x; beats10 = r.beats; }
  x10 = pre10 ? prefilter10(raw10) : raw10;
  det10 = detectBeats(x10, FS10, th10, refr10); m10 = matchBeats(det10, beats10, TOL10);
  curve10 = []; for (let k = 2; k <= 30; k++) { let th = k * 0.05, m = matchBeats(detectBeats(x10, FS10, th, refr10), beats10, TOL10); curve10.push({ th, se: sensOf(m), pp: ppvOf(m) }); }
}

function draw() {
  screenBg();
  hudTitle('ピークを数える：しきい値と不応期で、見逃しと数えすぎが変わる', '↑↓ しきい値 = ' + fmtN(th10, 2) + ' mV　← → 不応期 = ' + Math.round(refr10 * 1000) + ' ms　1 / 2 / 3 記録　F 前処理 = ' + (pre10 ? '5〜15 Hz' : 'なし') + '　N 新しい記録　スペース 止める／動かす　S 画像を保存　fs = ' + FS10 + ' Hz');
  if (run10) tNow10 = (tNow10 + deltaTime / 1000) % (DUR10 - 8);
  let i0 = Math.floor(tNow10 * FS10), nW = 8 * FS10, t0 = i0 / FS10, tk = []; for (let t = Math.ceil(t0); t < t0 + 8; t++) tk.push(t);
  let gA = { x: 70, y: 135, w: 1150, h: 210, x0: t0, x1: t0 + 8, y0: -0.6, y1: 1.7 };
  plotAxes(gA, '時間（秒）', '記録 ' + (kind10 + 1) + '：' + KIND10[kind10] + (pre10 ? '　→ 前処理のあと' : '') + '（mV）', tk, [-0.5, 0, 0.5, 1, 1.5]);
  drawTrace(gA, x10, GREEN, 1.4, i0, nW, FS10, t0);
  stroke(...AMBER); strokeWeight(1.5); line(gA.x, gY(gA, th10), gA.x + gA.w, gY(gA, th10)); note('しきい値', gA.x + 6, gY(gA, th10) - 5, AMBER, 12);
  for (let k = 0; k < det10.length; k++) if (det10[k] >= t0 && det10[k] <= t0 + 8) {   // 検出：▼（当たり = 緑、数えすぎ = 赤）と不応期の帯
    let X = gX(gA, det10[k]), c = m10.ok[k] ? GREEN : ROSE, X2 = gX(gA, Math.min(t0 + 8, det10[k] + refr10));
    noStroke(); fill(c[0], c[1], c[2], 36); rect(X, gA.y + gA.h - 12, X2 - X, 12);
    fill(...c); triangle(X - 6, gA.y + 6, X + 6, gA.y + 6, X, gA.y + 17); if (!m10.ok[k]) note('FP', X - 8, gA.y + 32, ROSE, 12);
  }
  for (let k = 0; k < beats10.length; k++) if (!m10.used[k] && beats10[k] >= t0 && beats10[k] <= t0 + 8) { let X = gX(gA, beats10[k]); noFill(); stroke(...AMBER); strokeWeight(2); circle(X, gA.y + 12, 13); note('FN', X - 8, gA.y + 36, AMBER, 12); }
  // ---- 30 秒ぜんたいの帯
  let bx = 70, by = 408, bw = 1150, bh = 34;
  panelBox(bx, by, bw, bh); note('30 秒ぜんたい：緑 = 当たり（TP）　赤 = 数えすぎ（FP）　こはく色の輪 = 見逃し（FN）　明るい枠 = 上に見えている 8 秒', bx, by - 8, INK, 13);
  noFill(); stroke(...INK); strokeWeight(1); rect(bx + (bw * t0) / DUR10, by, (bw * 8) / DUR10, bh);
  for (let k = 0; k < det10.length; k++) { let c = m10.ok[k] ? GREEN : ROSE; stroke(...c); strokeWeight(2); let X = bx + (bw * det10[k]) / DUR10; line(X, by + 5, X, by + bh - 5); }
  for (let k = 0; k < beats10.length; k++) if (!m10.used[k]) { noFill(); stroke(...AMBER); strokeWeight(2); circle(bx + (bw * beats10[k]) / DUR10, by + bh / 2, 10); }
  // ---- 左下：しきい値を動かしたときの感度と陽性的中率
  let gS = { x: 70, y: 520, w: 520, h: 170, x0: 0.1, x1: 1.5, y0: 0, y1: 1.05 };
  plotAxes(gS, 'しきい値（mV）', '感度と陽性的中率（今の不応期のまま、しきい値だけ変えたとき）', [0.2, 0.4, 0.6, 0.8, 1, 1.2, 1.4], [0, 0.5, 1]);
  let pa = [], pb = []; for (let c of curve10) { if (isFinite(c.se)) pa.push([gX(gS, c.th), gY(gS, c.se)]); if (isFinite(c.pp)) pb.push([gX(gS, c.th), gY(gS, c.pp)]); }
  stroke(...CYAN); strokeWeight(2); polyline(pa); stroke(...ROSE); polyline(pb);
  stroke(...AMBER); strokeWeight(1); line(gX(gS, th10), gS.y, gX(gS, th10), gS.y + gS.h);
  legend(gS.x + 380, gS.y + gS.h - 44, [[CYAN, '感度'], [ROSE, '陽性的中率']]);
  // ---- 右下：数字
  let tx = 680, ty = 520, se = sensOf(m10), pp = ppvOf(m10), pct = (v) => (isFinite(v) ? fmtN(100 * v, 1) + ' %' : '―（数えた拍が 0）');
  note('本当の拍 ' + beats10.length + '　数えた拍 ' + det10.length, tx, ty, INK, 15);
  note('当たり TP = ' + m10.tp + '　　数えすぎ FP = ' + m10.fp + '　　見逃し FN = ' + m10.fn, tx, ty + 30, m10.fp + m10.fn === 0 ? GREEN : AMBER, 15);
  note('感度 = TP / (TP + FN) = ' + m10.tp + ' / ' + (m10.tp + m10.fn) + ' = ' + pct(se), tx, ty + 62, CYAN, 14);
  note('陽性的中率 = TP / (TP + FP) = ' + m10.tp + ' / ' + (m10.tp + m10.fp) + ' = ' + pct(pp), tx, ty + 88, ROSE, 14);
  let hr = det10.length >= 2 ? (60 * (det10.length - 1)) / (det10[det10.length - 1] - det10[0]) : NaN, hr0 = (60 * (beats10.length - 1)) / (beats10[beats10.length - 1] - beats10[0]);
  note('数えた結果の拍の速さ ' + fmtN(hr, 1) + ' 拍/分（この模型の本当の値 ' + fmtN(hr0, 1) + ' 拍/分）', tx, ty + 120, INK, 14);
  note('しきい値が低い → 雑音や T 波まで数える（FP）。高い → 小さい R 波を見逃す（FN）', tx, ty + 152, DIMC, 13);
  note('不応期が短い → 同じ拍の T 波を数える。長すぎる → 次の拍まで見逃す', tx, ty + 174, DIMC, 13);
  note('不応期（帯）= 数えた直後に次を探さない時間。合成した記録なので正解が分かる。学習用の模型で、診断には使えません', 70, 752, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  let fresh = false;
  if (key === UP_ARROW) th10 = Math.min(1.5, +(th10 + 0.05).toFixed(2));
  if (key === DOWN_ARROW) th10 = Math.max(0.1, +(th10 - 0.05).toFixed(2));
  if (key === RIGHT_ARROW) refr10 = Math.min(1, +(refr10 + 0.05).toFixed(2));
  if (key === LEFT_ARROW) refr10 = Math.max(0, +(refr10 - 0.05).toFixed(2));
  if (key === '1' || key === '2' || key === '3') { kind10 = +key - 1; fresh = true; }
  if (key === 'f' || key === 'F') pre10 = !pre10;
  if (key === 'n' || key === 'N') { seed10++; fresh = true; }
  if (key === ' ') run10 = !run10;
  if (key === 's' || key === 'S') saveCanvas('peak_detection', 'png');
  rebuild10(fresh);
  return false;
}

// やってみよう
// 1. 記録 1（きれい）で、しきい値を 0.2 mV、不応期を 100 ms にしよう。何を数えすぎた？ 不応期を 350 ms にすると？
// 2. 記録 2 で、感度も陽性的中率も 100 % になるしきい値の範囲をさがそう。記録 3 ではどう？
// 3. 不応期を 1000 ms にすると何が起きる？ 拍の間かく（約 830 ms）とくらべて説明しよう
// 4. F で前処理を入れると、基線のゆれと T 波が小さくなる。しきい値はいくつにすればよい？ 体の動きのスパイクは消える？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let r0 = record10(0, 10), d0 = detectBeats(r0.x, FS10, 0.5, 0.2), m0 = matchBeats(d0, r0.beats, TOL10), worst = 0;
  for (let k = 0; k < d0.length; k++) worst = Math.max(worst, Math.abs(d0[k] - r0.beats[Math.min(k, r0.beats.length - 1)]));
  check('きれいな記録（しきい値 0.5 mV、不応期 200 ms）：数えた拍 = 作った拍 = ' + r0.beats.length + '、FP = FN = 0', r0.beats.length >= 30 && d0.length === r0.beats.length && m0.tp === r0.beats.length && m0.fp === 0 && m0.fn === 0);
  check('そのとき、見つけた時刻は本当の R 波の時刻から 1 サンプル（2 ms）以内、感度も陽性的中率も 1', worst <= 1 / FS10 + 1e-9 && sensOf(m0) === 1 && ppvOf(m0) === 1);
  let r2 = record10(2, 10), d2 = detectBeats(r2.x, FS10, 0.6, 0.2), m2 = matchBeats(d2, r2.beats, TOL10);
  check('数え方のつじつま：TP + FN = 本当の拍、TP + FP = 数えた拍、感度と陽性的中率は式どおり（記録 3）', m2.tp + m2.fn === r2.beats.length && m2.tp + m2.fp === d2.length && m2.fp > 0 && near(sensOf(m2), m2.tp / r2.beats.length, 1e-12) && near(ppvOf(m2), m2.tp / d2.length, 1e-12));
  let mLo = matchBeats(detectBeats(r0.x, FS10, 0.2, 0.1), r0.beats, TOL10), mLo2 = matchBeats(detectBeats(r0.x, FS10, 0.2, 0.35), r0.beats, TOL10);
  check('しきい値が低すぎる（0.2 mV、不応期 100 ms）と T 波を数えて FP = ' + mLo.fp + '。不応期を 350 ms にすると FP = 0', mLo.fp >= r0.beats.length - 1 && ppvOf(mLo) < 0.6 && mLo.fn === 0 && mLo2.fp === 0 && mLo2.fn === 0);
  let mHi = matchBeats(detectBeats(r0.x, FS10, 1.3, 0.2), r0.beats, TOL10);
  check('しきい値が高すぎる（1.3 mV）と全部見逃す：FN = 本当の拍の数、感度 0、陽性的中率は計算できない', mHi.fn === r0.beats.length && sensOf(mHi) === 0 && ppvOf(mHi) !== ppvOf(mHi));
  let mLong = matchBeats(detectBeats(r0.x, FS10, 0.5, 1.0), r0.beats, TOL10);
  check('不応期が拍の間かくより長い（1000 ms）と、1 つおきに見逃す（FN = ' + mLong.fn + '、FP = 0）', mLong.fn >= 10 && mLong.fp === 0);
  let r1 = record10(1, 10), mRaw = matchBeats(detectBeats(r1.x, FS10, 0.3, 0.2), r1.beats, TOL10), mPre = matchBeats(detectBeats(prefilter10(r1.x), FS10, 0.3, 0.2), r1.beats, TOL10);
  check('記録 2（しきい値 0.3 mV）：そのままでは数えすぎ（FP = ' + mRaw.fp + '）、5〜15 Hz の前処理のあとは FP = FN = 0', mRaw.fp > 5 && mPre.fp === 0 && mPre.fn === 0);
  let ra = record10(2, 10), rb = record10(2, 11);
  check('同じ種なら同じ記録（1e-6 に丸めたハッシュが一致）、ちがう種ならちがう記録', intHash([r2.x]) === intHash([ra.x]) && intHash([r2.x]) !== intHash([rb.x]));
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
