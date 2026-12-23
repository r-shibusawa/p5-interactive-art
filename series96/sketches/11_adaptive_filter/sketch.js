// ============================================
// 11 適応フィルタ（LMS）─ 心電図（模型、fs = 1000 Hz）に混ざったハムを、電源から取った「参照信号」（同じ周波数の sin と cos）を使って打ち消す。
// 出力 e = 入力 − (w1·sin + w2·cos)。重みは 1 サンプルごとに w ← w + 2μ·e·x と少しずつ直す（LMS 法）。ハムの大きさや位相を知らなくても、
// 途中で変わっても（5 秒のところで変わる模型）、自動でついていく。μ が小さいと収束がおそく（時定数 ≈ 1/(μ·fs) 秒）、
// 大きいと心電図までけずり（幅 ≈ μ·fs/π Hz のノッチと同じ）、μ ≥ 1 では発散する
// ↑↓ ステップ幅 μ　スペース 止める／動かす　S 画像を保存
// ============================================

const FS11 = 1000, DUR11 = 10, F11 = 50;      // ★ サンプリング周波数（Hz）、長さ（秒）、ハムの周波数（Hz）
const HUMA11 = 0.3, HUMB11 = 0.5, TCH11 = 5;  // ★ ハムの大きさ（mV）：最初、変わったあと。変わる時刻（秒）。位相も 0.7 → 1.9 rad に変わる
const MUS11 = [0.0001, 0.0003, 0.001, 0.003, 0.01, 0.03, 0.1, 0.3, 0.9, 1.05];   // ★ えらべるステップ幅 μ
let mi11 = 3, run11 = true, tNow11 = 0, clean11, in11, res11, fit11, curve11, ideal11;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  let m = mix11(true, true); clean11 = m.c; in11 = m.d; ideal11 = m.ideal;
  rebuild11();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function mix11(withEcg, change) {        // 入力 = 心電図 + ハム。ハム = A·sin(2π·F·t + φ) = (A·cos φ)·sin + (A·sin φ)·cos → 正しい重みは (A·cos φ, A·sin φ)
  let n = FS11 * DUR11, c = withEcg ? ecgWave(n, FS11, beatTimes(DUR11, 72, 0.03, 11)) : new Float64Array(n), d = new Float64Array(n);
  for (let i = 0; i < n; i++) { let late = change && i >= TCH11 * FS11, A = late ? HUMB11 : HUMA11, ph = late ? 1.9 : 0.7; d[i] = c[i] + A * Math.sin((2 * Math.PI * F11 * i) / FS11 + ph); }
  return { c, d, ideal: [[HUMA11 * Math.cos(0.7), HUMA11 * Math.sin(0.7)], change ? [HUMB11 * Math.cos(1.9), HUMB11 * Math.sin(1.9)] : [HUMA11 * Math.cos(0.7), HUMA11 * Math.sin(0.7)]] };
}
function lmsRun(d, fs, f, mu) {          // LMS 法。参照 x = (sin, cos)、出力 e = d − w·x、更新 w ← w + 2μ·e·x。重みと出力は発散しても数におさまるように止める
  let n = d.length, e = new Float64Array(n), w1 = new Float64Array(n), w2 = new Float64Array(n), a = 0, b = 0, blown = false;
  for (let i = 0; i < n; i++) {
    let p = (2 * Math.PI * f * i) / fs, x1 = Math.sin(p), x2 = Math.cos(p), er = clampv(d[i] - a * x1 - b * x2, -1000, 1000);
    a = clampv(a + 2 * mu * er * x1, -100, 100); b = clampv(b + 2 * mu * er * x2, -100, 100);
    if (Math.abs(a) >= 100 || Math.abs(b) >= 100) blown = true;
    e[i] = er; w1[i] = a; w2[i] = b;
  }
  return { e, w1, w2, blown };
}
function residPower(e, c, i0, n) { let s = 0; for (let i = i0; i < i0 + n; i++) s += (e[i] - c[i]) * (e[i] - c[i]); return s / n; }   // 「出力 − きれいな心電図」のパワー（mV²）= 残ったハム + けずりすぎ
function rebuild11() {
  fit11 = lmsRun(in11, FS11, F11, MUS11[mi11]);
  let n = in11.length; res11 = new Float64Array(n); for (let i = 0; i < n; i++) res11[i] = clampv(fit11.e[i] - clean11[i], -1000, 1000);
  curve11 = []; let P0 = (HUMA11 * HUMA11) / 2;   // 学習曲線：100 ms ごとの残りのパワー（最初のハムのパワーを 0 dB として）
  for (let k = 0; k + 100 <= n; k += 100) curve11.push(10 * Math.log10(Math.max(1e-12, residPower(fit11.e, clean11, k, 100)) / P0));
}

function draw() {
  screenBg();
  let mu = MUS11[mi11];
  hudTitle('適応フィルタ（LMS）：参照信号を使って、ハムを自動で打ち消す', '↑↓ ステップ幅 μ = ' + mu + '　スペース 止める／動かす　S 画像を保存　fs = ' + FS11 + ' Hz、ハム ' + F11 + ' Hz（5 秒で大きさ ' + HUMA11 + ' → ' + HUMB11 + ' mV と位相が変わる模型）');
  if (run11) tNow11 = (tNow11 + deltaTime / 1000) % (DUR11 - 3);
  let i0 = Math.floor(tNow11 * FS11), nW = 3 * FS11, t0 = i0 / FS11, tk = [Math.ceil(t0), Math.ceil(t0) + 1, Math.ceil(t0) + 2];
  let gA = { x: 70, y: 125, w: 640, h: 125, x0: t0, x1: t0 + 3, y0: -0.9, y1: 1.6 };
  plotAxes(gA, '時間（秒）', '入力：心電図（模型）+ ハム（mV）', tk, [-0.5, 0, 0.5, 1]);
  drawTrace(gA, in11, AMBER, 1.2, i0, nW, FS11, t0);
  let gB = { x: 70, y: 315, w: 640, h: 125, x0: t0, x1: t0 + 3, y0: -0.9, y1: 1.6 };
  plotAxes(gB, '時間（秒）', '出力 e = 入力 − (w1·sin + w2·cos)（mV）　うすい線 = もとの心電図', tk, [-0.5, 0, 0.5, 1]);
  drawTrace(gB, clean11, DIMC, 1, i0, nW, FS11, t0); drawTrace(gB, fit11.e, GREEN, 1.5, i0, nW, FS11, t0);
  let gC = { x: 70, y: 505, w: 640, h: 125, x0: t0, x1: t0 + 3, y0: -0.4, y1: 0.4 };
  plotAxes(gC, '時間（秒）', '出力 − もとの心電図（mV）= 残ったハム + けずりすぎた分', tk, [-0.4, -0.2, 0, 0.2, 0.4]);
  drawTrace(gC, res11, ROSE, 1.2, i0, nW, FS11, t0);
  for (let g of [gA, gB, gC]) if (TCH11 > t0 && TCH11 < t0 + 3) { stroke(...CYAN); strokeWeight(1); line(gX(g, TCH11), g.y, gX(g, TCH11), g.y + g.h); }
  // ---- 右上：学習曲線
  let gL = { x: 800, y: 125, w: 420, h: 190, x0: 0, x1: DUR11, y0: -70, y1: 30 };
  plotAxes(gL, '時間（秒）', '学習曲線：残りのパワー（dB。最初のハムを 0 dB として）', [0, 2, 4, 6, 8, 10], [-60, -40, -20, 0, 20]);
  let xs = curve11.map((v, k) => (k + 0.5) * 0.1); drawCurve(gL, curve11, GREEN, 2, xs);
  stroke(...AMBER); strokeWeight(1); line(gL.x, gY(gL, -13), gL.x + gL.w, gY(gL, -13)); note('5 %（−13 dB）', gL.x + gL.w - 96, gY(gL, -13) - 5, AMBER, 12);
  stroke(...INK); line(gX(gL, t0), gL.y, gX(gL, t0), gL.y + gL.h); stroke(...CYAN); line(gX(gL, TCH11), gL.y, gX(gL, TCH11), gL.y + gL.h); note('ハムが変わる', gX(gL, TCH11) + 4, gL.y + 14, CYAN, 12);
  // ---- 右中：重み
  let gW = { x: 800, y: 395, w: 420, h: 170, x0: 0, x1: DUR11, y0: -0.6, y1: 0.6 };
  plotAxes(gW, '時間（秒）', '重み w1（緑）と w2（水色）（mV）　点線 = 正しい値', [0, 2, 4, 6, 8, 10], [-0.5, 0, 0.5]);
  drawingContext.setLineDash([5, 5]); strokeWeight(1);
  for (let s = 0; s < 2; s++) for (let j = 0; j < 2; j++) { stroke(...(j ? CYAN : GREEN)); line(gX(gW, s ? TCH11 : 0), gY(gW, ideal11[s][j]), gX(gW, s ? DUR11 : TCH11), gY(gW, ideal11[s][j])); }
  drawingContext.setLineDash([]);
  drawTrace(gW, fit11.w1, GREEN, 2, 0, fit11.w1.length, FS11, 0); drawTrace(gW, fit11.w2, CYAN, 2, 0, fit11.w2.length, FS11, 0);
  stroke(...INK); strokeWeight(1); line(gX(gW, t0), gW.y, gX(gW, t0), gW.y + gW.h);
  // ---- 数字
  let P0 = (HUMA11 * HUMA11) / 2, pA = residPower(fit11.e, clean11, 4000, 1000) / P0, pB = residPower(fit11.e, clean11, 9000, 1000) / ((HUMB11 * HUMB11) / 2), tx = 800, ty = 622;
  note('重みの時定数 ≈ 1 / (μ·fs) = ' + (1000 / (mu * FS11) >= 1000 ? fmtN(1 / (mu * FS11), 1) + ' 秒' : fmtN(1000 / (mu * FS11), 0) + ' ms'), tx, ty, INK, 13);
  note('同じはたらきのノッチの幅 ≈ μ·fs / π = ' + fmtN((mu * FS11) / Math.PI, 2) + ' Hz', tx, ty + 22, INK, 13);
  note('残り（ハムのパワーに対して）：4〜5 秒 ' + fmtPct11(pA) + '　9〜10 秒 ' + fmtPct11(pB), tx, ty + 46, pA < 0.05 && pB < 0.05 ? GREEN : ROSE, 14);
  note(fit11.blown ? '発散：μ ≥ 1 では、直すたびに誤差が大きくなる（重みは ± 100 で止める）' : mu <= 0.0003 ? 'μ が小さい：10 秒では収束しきらない' : mu >= 0.1 ? 'μ が大きい：すぐ追いつくが、心電図の 50 Hz 付近までけずる' : 'ほどよい μ：数秒以内に追いつき、心電図はほとんどけずらない', tx, ty + 70, fit11.blown || mu >= 0.1 ? ROSE : mu <= 0.0003 ? AMBER : GREEN, 13);
  note('安定の条件：参照が大きさ 1 の sin と cos のとき、1 回の更新で誤差の「参照の向きの成分」が (1 − 2μ) 倍になる → 0 < μ < 1', 70, 716, DIMC, 13);
  note('07 のノッチとちがい、ハムの大きさ・位相が変わってもついていき、ハムがなければ何もしない（重みが 0 に近づく）', 70, 740, DIMC, 13);
  drawSelfTest();
}
function fmtPct11(v) { return v >= 10 ? '1000 % 以上' : fmtN(100 * v, v < 0.001 ? 3 : 1) + ' %'; }
function keyPressed() {
  if (key === UP_ARROW) mi11 = Math.min(MUS11.length - 1, mi11 + 1);
  if (key === DOWN_ARROW) mi11 = Math.max(0, mi11 - 1);
  if (key === ' ') run11 = !run11;
  if (key === 's' || key === 'S') saveCanvas('adaptive_filter', 'png');
  rebuild11();
  return false;
}

// やってみよう
// 1. μ を 0.0001 から順に上げよう。学習曲線が −13 dB（5 %）の線を切るまでの時間はどう変わる？ 時定数の式と合う？
// 2. μ = 0.3 と 0.9 では、ハムは消えるのに「出力 − もとの心電図」が大きい。何が起きている？（ノッチの幅の数字を見よう）
// 3. μ = 1.05 にすると？ 重みのグラフはどうなる？
// 4. 5 秒でハムが変わったあと、重み w1、w2 は新しい正しい値（点線）に何秒で着く？ 07 の固定のノッチならどうなっただろう
// 5. ★ F11 を 60 にしても動く？（参照信号もいっしょに 60 Hz になる）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let m = mix11(true, false), P0 = (HUMA11 * HUMA11) / 2, r = lmsRun(m.d, FS11, F11, 0.01), p0 = residPower(m.d, m.c, 0, 1000) / P0, pEnd = residPower(r.e, m.c, 8000, 2000) / P0;
  check('μ = 0.01：最初のハムのパワー（' + fmtN(p0, 2) + ' 倍 = そのまま）に対し、収束後（8〜10 秒）の残りは 5 % 未満（' + (100 * pEnd).toExponential(1) + ' %）', near(p0, 1, 0.02) && pEnd < 0.05 && pEnd >= 0);
  let r3 = lmsRun(m.d, FS11, F11, 0.001), n = m.d.length;
  check('重みは正しい値 (A·cos φ, A·sin φ) = (' + fmtN(m.ideal[0][0], 3) + ', ' + fmtN(m.ideal[0][1], 3) + ') に収束する（μ = 0.001、差 < 0.01 mV）', near(r3.w1[n - 1], m.ideal[0][0], 0.01) && near(r3.w2[n - 1], m.ideal[0][1], 0.01));
  let pure = mix11(false, false), we = (mu) => { let q = lmsRun(pure.d, FS11, F11, mu), k = Math.round(1 / mu) - 1; return Math.hypot(q.w1[k] - pure.ideal[0][0], q.w2[k] - pure.ideal[0][1]) / HUMA11; };
  check('時定数 ≈ 1/μ サンプル：1/μ 回の更新で重みの誤差が 1/e = 0.37 倍（μ = 0.001 で ' + fmtN(we(0.001), 3) + '、μ = 0.01 で ' + fmtN(we(0.01), 3) + '、± 0.05）', near(we(0.001), Math.exp(-1), 0.05) && near(we(0.01), Math.exp(-1), 0.05));
  let q9 = lmsRun(pure.d, FS11, F11, 0.9), pPure = residPower(q9.e, pure.c, 8000, 2000) / P0;
  check('ハムだけの入力なら完全に打ち消す（μ = 0.9 でも安定、残り < 1e-12）', !q9.blown && pPure < 1e-12);
  let qb = lmsRun(pure.d, FS11, F11, 1.05), fin = true; for (let i = 0; i < n; i++) if (!isFinite(qb.e[i]) || !isFinite(qb.w1[i]) || !isFinite(qb.w2[i])) fin = false;
  check('μ = 1.05（> 1）では発散する。それでも数は有限のまま（NaN や ∞ にならない）', qb.blown && fin && rmsOf(qb.e, 8000, 2000) > 10 * HUMA11);
  let pBig = residPower(lmsRun(m.d, FS11, F11, 0.1).e, m.c, 8000, 2000), pSmall = residPower(r3.e, m.c, 8000, 2000);
  check('μ が大きいほど心電図をけずる：収束後の「出力 − もと」のパワーは μ = 0.1 のほうが μ = 0.001 の 100 倍以上', pBig > 100 * pSmall && pSmall > 0);
  let bw = (0.01 * FS11) / Math.PI, tone = new Float64Array(20000); for (let i = 0; i < tone.length; i++) tone[i] = Math.sin((2 * Math.PI * (F11 + bw / 2) * i) / FS11);
  let gEdge = rmsOf(lmsRun(tone, FS11, F11, 0.01).e, 10000, 10000) / rmsOf(tone, 10000, 10000);
  check('ノッチと同じはたらき：μ = 0.01 のとき、' + F11 + ' + μ·fs/(2π) Hz の正弦波は 0.707 倍になる（測った値 ' + fmtN(gEdge, 3) + '、± 0.03）', near(gEdge, Math.SQRT1_2, 0.03));
  let ch = mix11(true, true), rc = lmsRun(ch.d, FS11, F11, 0.01), pJump = residPower(rc.e, ch.c, 5000, 20) / P0, pAfter = residPower(rc.e, ch.c, 9000, 1000) / ((HUMB11 * HUMB11) / 2);
  check('5 秒でハムが変わると残りが一度大きくなり（' + fmtN(pJump, 2) + ' 倍）、また 5 % 未満にもどる', pJump > 0.5 && pAfter < 0.05 && near(rc.w1[n - 1], ch.ideal[1][0], 0.02) && near(rc.w2[n - 1], ch.ideal[1][1], 0.02));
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
