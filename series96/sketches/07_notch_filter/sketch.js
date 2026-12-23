// ============================================
// 07 ノッチフィルタ ─ 電源のハム（50 Hz か 60 Hz）だけをねらって取るフィルタ。心電図（模型、fs = 1000 Hz）にハム 0.3 mV を足し、
// 2 次の IIR ノッチ（RBJ の式）に 1 サンプルずつ通す。Q が大きいほど取る幅（f0 / Q）はせまく、まわりの周波数は残るが、
// 極が単位円に近づいて「鳴り（リンギング）」が長く続く。Q が小さいと、すぐ静まるかわりに心電図の成分までけずる
// 1 / 2 ノッチを 50 / 60 Hz に　H ハムを 50 / 60 Hz に　↑↓ Q　スペース 止める／動かす　S 画像を保存
// ============================================

const FS07 = 1000, DUR07 = 10, HUM07 = 0.3;   // ★ サンプリング周波数（Hz）、長さ（秒）、ハムの大きさ（mV）
const QS07 = [1, 2, 5, 10, 20, 35, 60];       // ★ えらべる Q
let f007 = 50, humF07 = 50, qi07 = 3, run07 = true, tNow07 = 0, clean07, in07, out07, res07, coef07, imp07;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  rebuild07();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function mix07(hf) {                     // 心電図 + ハム（位相は 0 から）
  let n = FS07 * DUR07, c = ecgWave(n, FS07, beatTimes(DUR07, 72, 0.03, 7)), x = new Float64Array(n);
  for (let i = 0; i < n; i++) x[i] = c[i] + HUM07 * Math.sin((2 * Math.PI * hf * i) / FS07);
  return { c, x };
}
function rebuild07() {
  let m = mix07(humF07); clean07 = m.c; in07 = m.x;
  coef07 = bqMake('notch', FS07, f007, QS07[qi07]);
  out07 = bqRun(coef07, in07);
  res07 = new Float64Array(out07.length); for (let i = 0; i < res07.length; i++) res07[i] = out07[i] - clean07[i];   // 取りきれなかった分 + けずりすぎた分
  let d = new Float64Array(400); d[0] = 1; imp07 = bqRun(coef07, d); imp07[0] -= coef07.b0;   // インパルス応答（最初の 1 点をのぞく = 鳴りの部分）
}
function poleRadius(c) { return Math.sqrt(c.a2); }                // 極の半径（2 つの極は複素共役で、積が a2）
function poleAngle(c) { return Math.acos(clampv(-c.a1 / (2 * Math.sqrt(c.a2)), -1, 1)); }
function ringTime(c, fs) { return -1 / (fs * Math.log(poleRadius(c))); }   // 鳴りが 1/e になるまでの時間（秒）

function draw() {
  screenBg();
  let Q = QS07[qi07];
  hudTitle('ノッチフィルタ：ハムだけを取る。Q で「取る幅」と「鳴り」が変わる', '1 / 2 ノッチ f0 = ' + f007 + ' Hz　H ハム = ' + humF07 + ' Hz　↑↓ Q = ' + Q + '　スペース 止める／動かす　S 画像を保存　（フィルタ全般はシリーズ 5）');
  if (run07) tNow07 = (tNow07 + deltaTime / 1000) % (DUR07 - 3);
  let i0 = Math.floor(tNow07 * FS07), nW = 3 * FS07, t0 = i0 / FS07, tk = [Math.ceil(t0), Math.ceil(t0) + 1, Math.ceil(t0) + 2];
  let gA = { x: 70, y: 125, w: 640, h: 150, x0: t0, x1: t0 + 3, y0: -0.7, y1: 1.4 };
  plotAxes(gA, '時間（秒）', '入力：心電図（模型）+ ハム ' + humF07 + ' Hz（mV）', tk, [-0.5, 0, 0.5, 1]);
  drawTrace(gA, in07, AMBER, 1.2, i0, nW, FS07, t0);
  let gB = { x: 70, y: 335, w: 640, h: 150, x0: t0, x1: t0 + 3, y0: -0.7, y1: 1.4 };
  plotAxes(gB, '時間（秒）', '出力：ノッチのあと（mV）　うすい線 = もとの心電図', tk, [-0.5, 0, 0.5, 1]);
  drawTrace(gB, clean07, DIMC, 1, i0, nW, FS07, t0); drawTrace(gB, out07, GREEN, 1.5, i0, nW, FS07, t0);
  let gC = { x: 70, y: 545, w: 640, h: 130, x0: t0, x1: t0 + 3, y0: -0.1, y1: 0.1 };
  plotAxes(gC, '時間（秒）', '出力 − もとの心電図（mV、たてに拡大）= 残ったハム + 鳴り', tk, [-0.1, -0.05, 0, 0.05, 0.1]);
  drawTrace(gC, res07, ROSE, 1.2, i0, nW, FS07, t0);
  // ---- 右上：周波数特性（同じ係数から）
  let gH = { x: 800, y: 125, w: 420, h: 170, x0: 0, x1: 150, y0: -40, y1: 5 };
  plotAxes(gH, '周波数（Hz）', '通しやすさ 20·log10|H(f)|（dB）', [0, 50, 100, 150], [-40, -30, -20, -10, 0]);
  let pts = []; for (let k = 0; k <= 600; k++) { let f = (150 * k) / 600; pts.push([gX(gH, f), gY(gH, 20 * Math.log10(Math.max(1e-6, bqMag(coef07, f, FS07))))]); }
  stroke(...GREEN); strokeWeight(2); polyline(pts);
  stroke(...AMBER); strokeWeight(1); line(gX(gH, humF07), gH.y, gX(gH, humF07), gH.y + gH.h); note('ハム', gX(gH, humF07) + 4, gH.y + 14, AMBER, 12);
  // ---- 右中：極と零点（単位円）
  let cx = 900, cy = 470, R = 105, pr = poleRadius(coef07), pa = poleAngle(coef07), za = (2 * Math.PI * f007) / FS07;
  note('極（×）と零点（○）', 800, 350, INK, 13);
  stroke(...LINEC); strokeWeight(1); noFill(); circle(cx, cy, 2 * R); line(cx - R - 14, cy, cx + R + 14, cy); line(cx, cy - R - 14, cx, cy + R + 14);
  for (let sg of [1, -1]) {
    stroke(...GREEN); strokeWeight(2); noFill(); circle(cx + R * Math.cos(za), cy - sg * R * Math.sin(za), 11);
    let px = cx + R * pr * Math.cos(pa), py = cy - sg * R * pr * Math.sin(pa); stroke(...AMBER); line(px - 5, py - 5, px + 5, py + 5); line(px - 5, py + 5, px + 5, py - 5);
  }
  // 拡大図：零点のまわり（半径 0.9〜1.02）
  let zx = 1040, zy = 380, zw = 180, zh = 180, zs = zw / 0.14;   // 0.14 の幅を拡大
  panelBox(zx, zy, zw, zh); note('零点のまわりを拡大', zx, zy - 8, DIMC, 12);
  let ox = zx + zw / 2, oy = zy + zh / 2, zc = [Math.cos(za), Math.sin(za)];
  let arc07 = []; for (let k = -40; k <= 40; k++) { let a = za + k * 0.002, X = ox + (Math.cos(a) - zc[0]) * zs, Y = oy - (Math.sin(a) - zc[1]) * zs; if (X > zx && X < zx + zw && Y > zy && Y < zy + zh) arc07.push([X, Y]); }
  stroke(...LINEC); strokeWeight(1.5); polyline(arc07);
  stroke(...GREEN); strokeWeight(2); noFill(); circle(ox, oy, 12);
  let qx = clampv(ox + (pr * Math.cos(pa) - zc[0]) * zs, zx + 6, zx + zw - 6), qy = clampv(oy - (pr * Math.sin(pa) - zc[1]) * zs, zy + 6, zy + zh - 6);
  stroke(...AMBER); line(qx - 6, qy - 6, qx + 6, qy + 6); line(qx - 6, qy + 6, qx + 6, qy - 6);
  // ---- 右下：鳴り（インパルス応答）と数字
  let gI = { x: 800, y: 610, w: 420, h: 80, x0: 0, x1: 0.4, y0: -0.1, y1: 0.1 };
  let pk = 1e-6; for (let v of imp07) pk = Math.max(pk, Math.abs(v)); gI.y0 = -pk * 1.1; gI.y1 = pk * 1.1;
  plotAxes(gI, '時間（秒）', '鳴り：1 点だけの入力（インパルス）のあとに続く出力', [0, 0.1, 0.2, 0.3, 0.4], [0]);
  drawTrace(gI, imp07, AMBER, 1.2, 0, 400, FS07, 0);
  let n2 = FS07 * 2, hr = 0; for (let i = out07.length - n2; i < out07.length; i++) hr += res07[i] * res07[i];
  note('取る幅（−3 dB）≈ f0 / Q = ' + fmtN(f007 / Q, 1) + ' Hz　　極の半径 r = ' + fmtN(pr, 4) + '　　鳴りが 1/e になる時間 ≈ ' + fmtN(1000 * ringTime(coef07, FS07), 0) + ' ms', 70, 738, INK, 14);
  note('最後の 2 秒の「出力 − もと」の RMS = ' + fmtN(1000 * Math.sqrt(hr / n2), 1) + ' µV（ハムだけなら ' + fmtN((1000 * HUM07) / Math.SQRT2, 0) + ' µV）' + (f007 !== humF07 ? '　← ノッチとハムの周波数がずれている' : ''), 70, 762, f007 !== humF07 ? ROSE : DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === '1') f007 = 50;
  if (key === '2') f007 = 60;
  if (key === 'h' || key === 'H') humF07 = humF07 === 50 ? 60 : 50;
  if (key === UP_ARROW) qi07 = Math.min(QS07.length - 1, qi07 + 1);
  if (key === DOWN_ARROW) qi07 = Math.max(0, qi07 - 1);
  if (key === ' ') run07 = !run07;
  if (key === 's' || key === 'S') saveCanvas('notch_filter', 'png');
  rebuild07();
  return false;
}

// やってみよう
// 1. Q を 1 にすると、R 波の高さや形はどうなる？ Q を 60 にすると、最初の何秒かに何が見える？
// 2. H でハムを 60 Hz に変えて、ノッチは 50 Hz のままにしよう。ハムは取れる？（東日本は 50 Hz、西日本は 60 Hz）
// 3. Q を上げると、極（×）は零点（○）にどう近づく？ 極が単位円の外に出たら何が起きるだろう
// 4. ★ HUM07 を 1.0（心電図と同じ大きさ）にしても取れる？ 取れる理由を周波数特性の図で説明しよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let c50 = bqMake('notch', 1000, 50, 10), c60 = bqMake('notch', 1000, 60, 10);
  check('ノッチの中心では |H(f0)| < 1e-9（50 Hz と 60 Hz）', bqMag(c50, 50, 1000) < 1e-9 && bqMag(c60, 60, 1000) < 1e-9);
  check('Q = 10 なら、2 オクターブはなれた 12.5 Hz と 200 Hz では |H| = 1 ± 0.01', near(bqMag(c50, 12.5, 1000), 1, 0.01) && near(bqMag(c50, 200, 1000), 1, 0.01) && near(bqMag(c50, 0, 1000), 1, 1e-9));
  let n = 6000, x = new Float64Array(n); for (let i = 0; i < n; i++) x[i] = Math.sin((2 * Math.PI * 45 * i) / 1000);
  let y = bqRun(c50, x), g = rmsOf(y, 3000, 3000) / rmsOf(x, 3000, 3000);
  check('45 Hz の正弦波を実際に通したときの大きさの比 = 係数から計算した |H(45)|（' + fmtN(g, 4) + '、差 < 1e-3）', near(g, bqMag(c50, 45, 1000), 1e-3) && g > 0.5 && g < 0.99);
  let lo = bqMag(c50, 50 - 2.5, 1000), hi = bqMag(c50, 50 + 2.5, 1000);
  check('取る幅：f0 ± f0/(2Q) で |H| ≈ 0.707（−3 dB、± 0.03）', near(lo, Math.SQRT1_2, 0.03) && near(hi, Math.SQRT1_2, 0.03));
  let rs = [2, 10, 35].map((q) => poleRadius(bqMake('notch', 1000, 50, q)));
  check('零点は単位円の上（b2 / b0 = 1）、極は内側で、Q が大きいほど円に近い', near(c50.b2 / c50.b0, 1, 1e-12) && rs[0] < rs[1] && rs[1] < rs[2] && rs[2] < 1);
  let h = new Float64Array(n); for (let i = 0; i < n; i++) h[i] = 0.3 * Math.sin((2 * Math.PI * 50 * i) / 1000);
  let yh = bqRun(c50, h), tail = rmsOf(yh, 5000, 1000), head = rmsOf(yh, 0, 50);
  check('ハムだけを入れると、最初は鳴りが出て（> 1 µV）、5 秒後には 1e-6 mV より小さい', tail < 1e-6 && head > 1e-3);
  let ringE = (q) => { let d = new Float64Array(600); d[0] = 1; let r = bqRun(bqMake('notch', 1000, 50, q), d); return rmsOf(r, 100, 500); };
  check('鳴り：インパルスの 0.1 秒あとに残る出力は、Q = 35 のほうが Q = 2 より大きい。1/e の時間 ≈ Q / (π·f0)', ringE(35) > 100 * ringE(2) && near(ringTime(c50, 1000), 10 / (Math.PI * 50), 0.003));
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
