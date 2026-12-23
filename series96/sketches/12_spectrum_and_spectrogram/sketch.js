// ============================================
// 12 スペクトルと時間 ─ 脳波の模型（fs = 250 Hz、約 33 秒）を FFT で周波数に分ける。全体を 1 回で変換したスペクトル（ピリオドグラム）はギザギザ。
// 長さ L の区間に分けて（半分ずつ重ねる、ハン窓）平均するとなめらかになる（ウェルチ法）。そのかわり周波数の細かさ Δf = fs / L があらくなる。
// 区間ごとのスペクトルを時間の順に並べたのがスペクトログラム。L が長いと周波数が細かく、短いと時間が細かい（Δf × Δt = 1）
// ← → 区間の長さ L　N 乱数の種を変える　S 画像を保存　　（FFT そのものはシリーズ 5）
// ============================================

const FS12 = 250, N12 = 8192;              // ★ サンプリング周波数（Hz）と点の数（2 のべき）
const LS12 = [32, 64, 128, 256, 512, 1024, 2048];   // ★ えらべる区間の長さ
const ALPHA12 = [[4, 10], [26, 31]];       // アルファ波（10 Hz のまわりのゆらぐリズム）が出ている時間（秒）。模型
const TWO12 = [16, 22];                    // 10 Hz と 12 Hz の 2 つのリズムが同時に出ている時間（秒）。模型
const CLICK12 = [12.0, 13.0];              // 20 Hz の短い（0.25 秒）リズムが 2 回出る時刻（秒）。模型
let li12 = 3, seed12 = 1, x12, sg12 = null, img12 = null, whole12, welch12, clicks12 = false, tones12 = false;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  rebuild12(true);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function gate12(t, a, b, r) { return clampv(Math.min(t - a, b - t) / r, 0, 1); }   // a〜b 秒のあいだ 1、はしは r 秒かけてなめらかに
function synth12(seed) {                   // 単位は µV
  let bg = eegNoise(N12, FS12, 10 * seed, 0), al = unitRms(bqRun(bqMake('bp', FS12, 10, 8), whiteNoise(N12, 10 * seed + 5))), o = new Float64Array(N12);
  for (let i = 0; i < N12; i++) {
    let t = i / FS12, v = 14 * bg[i];
    for (let [a, b] of ALPHA12) v += 26 * gate12(t, a, b, 0.5) * al[i];
    v += 16 * gate12(t, TWO12[0], TWO12[1], 0.5) * (Math.sin(2 * Math.PI * 10 * t) + Math.sin(2 * Math.PI * 12 * t));
    for (let c of CLICK12) v += 30 * gate12(t, c, c + 0.25, 0.05) * Math.sin(2 * Math.PI * 20 * t);
    o[i] = v;
  }
  return o;
}
function welch(x, i0, n, L, fs) {          // x[i0 .. i0+n) を長さ L の区間（半分重ね、ハン窓）に分けて、スペクトルを平均する
  let w = hannWin(L), acc = new Float64Array(L / 2 + 1), K = 0;
  for (let s = i0; s + L <= i0 + n; s += L / 2) { let p = periodogram(x, s, L, fs, w); for (let k = 0; k < acc.length; k++) acc[k] += p[k]; K++; }
  for (let k = 0; k < acc.length; k++) acc[k] /= Math.max(1, K);
  return { p: acc, K };
}
function spectrogram(x, L, fs, fMax) {     // 区間を L/4 ずつずらして、fMax までのスペクトルを並べる
  let hop = L / 4, w = hannWin(L), nb = Math.min(L / 2, Math.floor((fMax * L) / fs)) + 1, cols = [];
  for (let s = 0; s + L <= x.length; s += hop) cols.push(periodogram(x, s, L, fs, w).subarray(0, nb));
  return { cols, hop, nb, L };
}
function bandMean(col, L, fs, f1, f2) { let s = 0, c = 0; for (let k = 0; k < col.length; k++) { let f = (k * fs) / L; if (f >= f1 && f <= f2) { s += col[k]; c++; } } return c ? s / c : 0; }
function relScatter(p, k1, k2) { let m = 0, v = 0, c = k2 - k1 + 1; for (let k = k1; k <= k2; k++) m += p[k] / c; for (let k = k1; k <= k2; k++) v += (p[k] - m) ** 2 / c; return Math.sqrt(v) / m; }   // ばらつき（標準偏差 ÷ 平均）
function twoPeaks(p, L, fs) {              // 10 Hz と 12 Hz の山が分かれて見えるか：11 Hz の谷が、両方の山の半分より低い
  let at = (f) => p[Math.round((f * L) / fs)], k10 = Math.round((10 * L) / fs), k12 = Math.round((12 * L) / fs);
  return k12 - k10 >= 2 && at(11) < 0.5 * Math.min(at(10), at(12));
}
function twoClicks(x, L, fs) {            // 12 秒と 13 秒の 20 Hz のリズムが分かれて見えるか：あいだ（12.62 秒）が、両方の半分より低い
  let sg = spectrogram(x, L, fs, 40), at = (t) => { let j = clampv(Math.round((t * fs - L / 2) / sg.hop), 0, sg.cols.length - 1); return bandMean(sg.cols[j], L, fs, 20 - fs / L, 20 + fs / L); };
  return at(12.62) < 0.5 * Math.min(at(12.12), at(13.12));
}
function twoTones(x, L, fs) {             // 10 Hz と 12 Hz が同時に出ている区間（16.5 秒から 5 秒ぶん。L がそれより長ければ L 点ぶん）だけで調べる
  let i0 = Math.round(16.5 * fs), n = Math.min(x.length - i0, Math.max(5 * fs, L));
  return twoPeaks(welch(x, i0, n, L, fs).p, L, fs);
}
function rebuild12(newSig) {
  if (newSig) { x12 = synth12(seed12); whole12 = periodogram(x12, 0, N12, FS12, hannWin(N12)); }
  let L = LS12[li12]; welch12 = welch(x12, 0, N12, L, FS12); sg12 = spectrogram(x12, L, FS12, 40); clicks12 = twoClicks(x12, L, FS12); tones12 = twoTones(x12, L, FS12);
  let mx = 1e-30; for (let c of sg12.cols) for (let v of c) mx = Math.max(mx, v);
  img12 = createImage(sg12.cols.length, sg12.nb); img12.loadPixels();
  for (let j = 0; j < sg12.cols.length; j++) for (let k = 0; k < sg12.nb; k++) {
    let u = clampv(1 + (10 * Math.log10(Math.max(sg12.cols[j][k] / mx, 1e-12))) / 35, 0, 1), q = 4 * ((sg12.nb - 1 - k) * sg12.cols.length + j);   // −35〜0 dB を 0〜1 に
    let c = u < 0.6 ? [BGC[0] + (GREEN[0] - BGC[0]) * (u / 0.6), BGC[1] + (GREEN[1] - BGC[1]) * (u / 0.6), BGC[2] + (GREEN[2] - BGC[2]) * (u / 0.6)] : [GREEN[0] + (255 - GREEN[0]) * ((u - 0.6) / 0.4), GREEN[1] + (240 - GREEN[1]) * ((u - 0.6) / 0.4), GREEN[2] + (150 - GREEN[2]) * ((u - 0.6) / 0.4)];
    img12.pixels[q] = c[0]; img12.pixels[q + 1] = c[1]; img12.pixels[q + 2] = c[2]; img12.pixels[q + 3] = 255;
  }
  img12.updatePixels();
}

function draw() {
  screenBg();
  let L = LS12[li12], dur = N12 / FS12, tks = [0, 5, 10, 15, 20, 25, 30];
  hudTitle('スペクトルと時間：区間の長さ L で、周波数の細かさと時間の細かさを取りかえる', '← → 区間の長さ L = ' + L + ' 点（' + fmtN(L / FS12, 2) + ' 秒）　N 乱数の種 = ' + seed12 + '　S 画像を保存　（脳波の模型、fs = ' + FS12 + ' Hz。FFT そのものはシリーズ 5）');
  let gA = { x: 70, y: 125, w: 1150, h: 100, x0: 0, x1: dur, y0: -110, y1: 110 };
  plotAxes(gA, '時間（秒）', '信号（µV）：ゆらぐ雑音 + アルファ波（4〜10 秒、26〜31 秒）+ 10 Hz と 12 Hz（16〜22 秒）+ 20 Hz の短いリズム 2 回（12 秒、13 秒）', tks, [-100, 0, 100]);
  drawTrace(gA, x12, GREEN, 1, 0, N12, FS12, 0);
  // ---- スペクトログラム（上の波形と時間をそろえる）
  let gS = { x: 70, y: 285, w: 1150, h: 190, x0: 0, x1: dur, y0: 0, y1: 40 };
  plotAxes(gS, '時間（秒）', 'スペクトログラム：周波数（Hz）　明るいほど強い（−35〜0 dB）　1 マス = ' + fmtN(sg12.hop / FS12, 2) + ' 秒 × ' + fmtN(FS12 / L, 2) + ' Hz', tks, [0, 10, 20, 30, 40]);
  let df = FS12 / L, xa = gX(gS, (L / 2 - sg12.hop / 2) / FS12), xb = gX(gS, ((sg12.cols.length - 1) * sg12.hop + L / 2 + sg12.hop / 2) / FS12), fTop = (sg12.nb - 0.5) * df;
  drawingContext.save(); drawingContext.beginPath(); drawingContext.rect(gS.x, gS.y, gS.w, gS.h); drawingContext.clip();
  drawingContext.imageSmoothingEnabled = false; image(img12, xa, gY(gS, fTop), xb - xa, gY(gS, -0.5 * df) - gY(gS, fTop)); drawingContext.imageSmoothingEnabled = true;
  drawingContext.restore();
  // ---- 左下：全体のスペクトルとウェルチ法
  let gP = { x: 70, y: 545, w: 560, h: 165, x0: 0, x1: 40, y0: -15, y1: 30 }, dB = (v) => 10 * Math.log10(Math.max(v, 1e-12));
  plotAxes(gP, '周波数（Hz）', 'パワースペクトル密度（dB、0 dB = 1 µV² / Hz）', [0, 10, 12, 20, 30, 40], [-10, 0, 10, 20, 30]);
  let pa = []; for (let k = 1; k * FS12 / N12 <= 40; k++) pa.push([gX(gP, (k * FS12) / N12), gY(gP, dB(whole12[k]))]);
  stroke(DIMC[0], DIMC[1], DIMC[2], 150); strokeWeight(1); polyline(pa);
  let pb = []; for (let k = 0; k * df <= 40; k++) pb.push([gX(gP, k * df), gY(gP, dB(welch12.p[k]))]);
  stroke(...AMBER); strokeWeight(2.2); polyline(pb);
  if (L <= 256) { noStroke(); fill(...AMBER); for (let q of pb) circle(q[0], q[1], 5); }
  legend(660, 560, [[DIMC, '全体を 1 回で変換（' + N12 + ' 点、Δf = ' + fmtN(FS12 / N12, 3) + ' Hz）：細かいがギザギザ'], [AMBER, 'ウェルチ法：長さ L の区間 K = ' + welch12.K + ' 個の平均（半分ずつ重ねる、ハン窓）']]);
  let kLo = Math.ceil((25 * L) / FS12), kHi = Math.floor((40 * L) / FS12);
  note('周波数 Δf = fs / L = ' + fmtN(df, 2) + ' Hz　　時間 Δt = L / fs = ' + fmtN(L / FS12, 2) + ' 秒　　Δf × Δt = 1', 660, 624, INK, 14);
  note('ばらつき（25〜40 Hz の標準偏差 ÷ 平均）：全体 1 回 = ' + fmtN(relScatter(whole12, Math.ceil((25 * N12) / FS12), Math.floor((40 * N12) / FS12)), 2) + '　ウェルチ = ' + (kHi - kLo >= 2 ? fmtN(relScatter(welch12.p, kLo, kHi), 2) : '（点が少ない）'), 660, 650, DIMC, 13);
  note('16.5〜21.5 秒の 10 Hz と 12 Hz：' + (tones12 ? '2 つの山に分かれて見える' : '1 つにつながっている（この L では 2 Hz の差を分けられない）'), 660, 676, tones12 ? GREEN : ROSE, 13);
  note('12 秒と 13 秒の 20 Hz のリズム：' + (clicks12 ? '2 つに分かれて見える' : '1 つにつながっている（Δt があらい）'), 660, 702, clicks12 ? GREEN : ROSE, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) { li12 = Math.min(LS12.length - 1, li12 + 1); rebuild12(false); }
  if (key === LEFT_ARROW) { li12 = Math.max(0, li12 - 1); rebuild12(false); }
  if (key === 'n' || key === 'N') { seed12 = (seed12 % 99) + 1; rebuild12(true); }
  if (key === 's' || key === 'S') saveCanvas('spectrum_and_spectrogram', 'png');
  return false;
}

// やってみよう
// 1. L を 2048 にすると、10 Hz と 12 Hz の 2 本の線は見える？ そのとき 12 秒と 13 秒の 20 Hz のリズムは 2 つに見える？
// 2. L を 32 にすると逆になる。両方を同時に細かく見ることはできるだろうか（Δf × Δt = 1）
// 3. ウェルチ法の「ばらつき」は、区間の数 K が増えるとどう変わる？ 1 / √K とくらべよう
// 4. ★ ALPHA12 の時間を変えて、スペクトログラムのどこが光るかを予想してから確かめよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let n = 1024, re = whiteNoise(n, 12), im = new Float64Array(n), e1 = 0, e2 = 0; for (let v of re) e1 += v * v;
  fftInPlace(re, im); for (let i = 0; i < n; i++) e2 += re[i] * re[i] + im[i] * im[i];
  check('パーセバルの等式：Σ x² = (1/N) Σ |X|²（相対誤差 < 1e-9）', Math.abs(e1 - e2 / n) / e1 < 1e-9 && e1 > 100);
  let sn = new Float64Array(n); for (let i = 0; i < n; i++) sn[i] = 3 * Math.cos((2 * Math.PI * 40 * i) / n);
  let ps = periodogram(sn, 0, n, 250, null), tot = 0; for (let k = 0; k < ps.length; k++) tot += (ps[k] * 250) / n;
  check('40 周期ちょうどの余弦は 40 番目だけに山が立ち、スペクトルの合計 × Δf = 2 乗平均（4.5）', argMax(ps) === 40 && near(tot, 4.5, 1e-9) && ps[39] < 1e-12 * ps[40]);
  let wn = whiteNoise(8192, 77), pw = periodogram(wn, 0, 8192, 250, null), ww = welch(wn, 0, 8192, 256, 250);
  let r1 = relScatter(pw, 10, 4000), r2 = relScatter(ww.p, 2, 126);
  check('白色雑音：1 回のスペクトルのばらつき ≈ 1（' + fmtN(r1, 2) + '）、ウェルチ法（L = 256、K = ' + ww.K + '）は 0.25 より小さい（' + fmtN(r2, 2) + '）', r1 > 0.85 && r1 < 1.15 && r2 < 0.25 && r2 > 0.02 && ww.K === 63);
  let mw = 0; for (let k = 2; k <= 126; k++) mw += ww.p[k] / 125;
  check('ウェルチ法の平らな高さ = 分散 ÷ (fs/2)（白色雑音、± 10 %）', near(mw, 1 / 125, 0.1 / 125));
  let x = synth12(1), sg = spectrogram(x, 256, 250, 40), on = [], off = [];
  for (let j = 0; j < sg.cols.length; j++) { let t = (j * sg.hop + 128) / 250, b = bandMean(sg.cols[j], 256, 250, 8, 12); if (t > 5 && t < 9) on.push(b); if (t > 23 && t < 25) off.push(b); }
  check('スペクトログラム：アルファ波の出ている時間の 8〜12 Hz は、出ていない時間の 5 倍以上', on.length > 5 && off.length > 3 && meanOf(on) > 5 * meanOf(off));
  check('10 Hz と 12 Hz（16.5 秒からの 5 秒）：L = 512（Δf 0.49 Hz）では 2 つの山に分かれ、L = 64（Δf 3.9 Hz）では分かれない', twoTones(x, 512, 250) && !twoTones(x, 64, 250));
  check('20 Hz の 2 回のリズム：L = 64（0.26 秒）では 2 つに分かれ、L = 1024（4.1 秒）では分かれない。どちらも Δf × Δt = 1', twoClicks(x, 64, 250) && !twoClicks(x, 1024, 250) && near((250 / 64) * (64 / 250), 1, 1e-12));
  check('同じ種なら同じ信号、種を変えると変わる', intHash([x]) === intHash([synth12(1)]) && intHash([x]) !== intHash([synth12(2)]));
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
// ---- 高速フーリエ変換（基数 2。長さは 2 のべき）。re, im を書きかえる。X[k] = Σ x[n]·exp(−2πi·kn/N)
function fftInPlace(re, im) {
  let n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= n; len <<= 1) {
    let ang = (-2 * Math.PI) / len, wr = Math.cos(ang), wi = Math.sin(ang), half = len >> 1;
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < half; k++) {
        let ur = re[i + k], ui = im[i + k], vr = re[i + k + half] * cr - im[i + k + half] * ci, vi = re[i + k + half] * ci + im[i + k + half] * cr;
        re[i + k] = ur + vr; im[i + k] = ui + vi; re[i + k + half] = ur - vr; im[i + k + half] = ui - vi;
        let t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
}
function hannWin(n) { let w = new Float64Array(n); for (let i = 0; i < n; i++) w[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n); return w; }
function periodogram(x, i0, n, fs, win) {   // x[i0 .. i0+n) のパワースペクトル密度（片側、単位² / Hz）。長さ n/2 + 1、k 番目の周波数は k·fs/n
  let re = new Float64Array(n), im = new Float64Array(n), ws = 0;
  for (let i = 0; i < n; i++) { let w = win ? win[i] : 1; re[i] = x[i0 + i] * w; ws += w * w; }
  fftInPlace(re, im);
  let p = new Float64Array(n / 2 + 1);
  for (let k = 0; k <= n / 2; k++) p[k] = ((k === 0 || k === n / 2 ? 1 : 2) * (re[k] * re[k] + im[k] * im[k])) / (fs * ws);
  return p;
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
